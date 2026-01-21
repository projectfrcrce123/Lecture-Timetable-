import { db, generateId } from '@/db/database';
import type {
    Subject,
    Professor,
    Classroom,
    Lab,
    CourseAssignment,
    TimetableSlot,
    SchedulingResult,
    SchedulingConflict,
    DayOfWeek
} from '@/types';
import { PRACTICAL_BLOCKS, TEACHING_SLOTS } from './timeSlots';

interface SchedulingContext {
    subjects: Subject[];
    professors: Professor[];
    classrooms: Classroom[];
    labs: Lab[];
    labTools: Map<string, string[]>;
    courseAssignments: CourseAssignment[];
    departments: { id: string; code: string }[];
    semesterId: string;
}

interface SlotAvailability {
    professorBusy: Map<string, Set<string>>; // professorId -> Set of "day-slot" keys
    classroomBusy: Map<string, Set<string>>; // classroomId -> Set of "day-slot" keys
    labBusy: Map<string, Set<string>>; // labId -> Set of "day-slot" keys
    departmentYearBusy: Map<string, Set<string>>; // "deptId-year-section" -> Set of "day-slot" keys
}

function createSlotKey(day: DayOfWeek, slot: number): string {
    return `${day}-${slot}`;
}

function createDeptYearKey(deptId: string, year: number, section: string): string {
    return `${deptId}-${year}-${section}`;
}

export async function generateTimetable(semesterId: string): Promise<SchedulingResult> {
    const conflicts: SchedulingConflict[] = [];
    const scheduledSlots: TimetableSlot[] = [];
    const unscheduledSubjects: Subject[] = [];

    // Load all required data
    const context: SchedulingContext = {
        subjects: await db.subjects.toArray(),
        professors: await db.professors.toArray(),
        classrooms: await db.classrooms.toArray(),
        labs: await db.labs.toArray(),
        labTools: new Map(),
        courseAssignments: await db.courseAssignments.toArray(),
        departments: (await db.departments.toArray()).map(d => ({ id: d.id, code: d.code })),
        semesterId,
    };

    // Load lab tools
    const allLabTools = await db.labTools.toArray();
    for (const tool of allLabTools) {
        if (!context.labTools.has(tool.labId)) {
            context.labTools.set(tool.labId, []);
        }
        context.labTools.get(tool.labId)!.push(tool.toolName);
    }

    // Initialize availability tracking
    const availability: SlotAvailability = {
        professorBusy: new Map(),
        classroomBusy: new Map(),
        labBusy: new Map(),
        departmentYearBusy: new Map(),
    };

    // Clear existing timetable slots for this semester
    await db.timetableSlots.where('semesterId').equals(semesterId).delete();

    // Sort subjects by priority:
    // 1. Core subjects first (affect all departments)
    // 2. Subjects with practicals (limited lab resources)
    // 3. By enrollment count (larger classes first - limited room options)
    const sortedSubjects = [...context.subjects].sort((a, b) => {
        // Core subjects first
        if (a.isCore && !b.isCore) return -1;
        if (!a.isCore && b.isCore) return 1;

        // Practical subjects next
        const aHasPractical = a.type !== 'theory_only';
        const bHasPractical = b.type !== 'theory_only';
        if (aHasPractical && !bHasPractical) return -1;
        if (!aHasPractical && bHasPractical) return 1;

        // Larger classes first
        const aEnrollment = a.enrolledCount || 100;
        const bEnrollment = b.enrolledCount || 100;
        return bEnrollment - aEnrollment;
    });

    // Schedule each subject
    for (const subject of sortedSubjects) {
        const assignments = context.courseAssignments.filter(ca => ca.subjectId === subject.id);

        if (assignments.length === 0) {
            conflicts.push({
                subjectId: subject.id,
                reason: 'No professor assigned to this subject',
                suggestions: ['Assign a professor to this subject before generating timetable'],
            });
            unscheduledSubjects.push(subject);
            continue;
        }

        // Schedule for each assignment (professor-section combination)
        for (const assignment of assignments) {
            const professor = context.professors.find(p => p.id === assignment.professorId);
            if (!professor) continue;

            // Determine which departments this subject applies to
            const targetDepartments = subject.isCore
                ? context.departments
                : context.departments.filter(d => d.id === subject.departmentId);

            for (const dept of targetDepartments) {
                // Schedule theory hours
                if (subject.type !== 'practical_only' && subject.theoryHoursPerWeek > 0) {
                    const theoryResult = scheduleTheorySlots(
                        subject,
                        professor,
                        dept.id,
                        assignment.section,
                        context,
                        availability,
                        scheduledSlots,
                        semesterId
                    );

                    if (!theoryResult.success) {
                        conflicts.push({
                            subjectId: subject.id,
                            reason: `Could not schedule all theory hours for ${dept.code}: ${theoryResult.reason}`,
                            suggestions: theoryResult.suggestions,
                        });
                    }
                }

                // Schedule practical hours
                if (subject.type !== 'theory_only' && subject.practicalHoursPerWeek > 0) {
                    const practicalResult = schedulePracticalSlots(
                        subject,
                        professor,
                        dept.id,
                        assignment.section,
                        context,
                        availability,
                        scheduledSlots,
                        semesterId
                    );

                    if (!practicalResult.success) {
                        conflicts.push({
                            subjectId: subject.id,
                            reason: `Could not schedule all practical hours for ${dept.code}: ${practicalResult.reason}`,
                            suggestions: practicalResult.suggestions,
                        });
                    }
                }
            }
        }
    }

    // Save all scheduled slots to database
    for (const slot of scheduledSlots) {
        await db.timetableSlots.add(slot);
    }

    return {
        success: conflicts.length === 0,
        timetable: scheduledSlots,
        conflicts,
        unscheduledSubjects,
    };
}

interface ScheduleResult {
    success: boolean;
    reason?: string;
    suggestions: string[];
}

function scheduleTheorySlots(
    subject: Subject,
    professor: Professor,
    departmentId: string,
    section: string,
    context: SchedulingContext,
    availability: SlotAvailability,
    scheduledSlots: TimetableSlot[],
    semesterId: string
): ScheduleResult {
    const hoursToSchedule = subject.theoryHoursPerWeek;
    let scheduledHours = 0;
    const deptYearKey = createDeptYearKey(departmentId, subject.year, section);

    // Find suitable classrooms
    const suitableClassrooms = context.classrooms.filter(c => {
        const enrollment = subject.enrolledCount || 60; // Default class size
        return c.seatingCapacity >= enrollment &&
            (c.departmentId === null || c.departmentId === departmentId);
    });

    if (suitableClassrooms.length === 0) {
        return {
            success: false,
            reason: 'No suitable classroom found with enough capacity',
            suggestions: ['Add more classrooms or increase existing classroom capacity'],
        };
    }

    // Try to schedule across different days
    const days: DayOfWeek[] = [1, 2, 3, 4, 5]; // Monday to Friday
    const slots = TEACHING_SLOTS.map(s => s.slotNumber);

    for (const day of days) {
        if (scheduledHours >= hoursToSchedule) break;

        for (const slotNum of slots) {
            if (scheduledHours >= hoursToSchedule) break;

            const slotKey = createSlotKey(day, slotNum);

            // Check professor availability
            if (availability.professorBusy.get(professor.id)?.has(slotKey)) continue;

            // Check department-year-section availability
            if (availability.departmentYearBusy.get(deptYearKey)?.has(slotKey)) continue;

            // Find available classroom
            let selectedClassroom: Classroom | null = null;
            for (const classroom of suitableClassrooms) {
                if (!availability.classroomBusy.get(classroom.id)?.has(slotKey)) {
                    selectedClassroom = classroom;
                    break;
                }
            }

            if (!selectedClassroom) continue;

            // Schedule this slot
            const slot: TimetableSlot = {
                id: generateId(),
                subjectId: subject.id,
                professorId: professor.id,
                classroomId: selectedClassroom.id,
                labId: null,
                dayOfWeek: day,
                slotNumber: slotNum,
                slotType: 'theory',
                section,
                departmentId,
                year: subject.year,
                semesterId,
                createdAt: new Date(),
            };

            scheduledSlots.push(slot);

            // Mark as busy
            markSlotBusy(availability.professorBusy, professor.id, slotKey);
            markSlotBusy(availability.classroomBusy, selectedClassroom.id, slotKey);
            markSlotBusy(availability.departmentYearBusy, deptYearKey, slotKey);

            scheduledHours++;
        }
    }

    if (scheduledHours < hoursToSchedule) {
        return {
            success: false,
            reason: `Only scheduled ${scheduledHours} of ${hoursToSchedule} theory hours`,
            suggestions: [
                'Add more classrooms',
                'Reduce number of subjects',
                'Check professor availability',
            ],
        };
    }

    return { success: true, suggestions: [] };
}

function schedulePracticalSlots(
    subject: Subject,
    professor: Professor,
    departmentId: string,
    section: string,
    context: SchedulingContext,
    availability: SlotAvailability,
    scheduledSlots: TimetableSlot[],
    semesterId: string
): ScheduleResult {
    const practicalSessions = Math.floor(subject.practicalHoursPerWeek / 2); // Each practical is 2 hours
    let scheduledSessions = 0;
    const deptYearKey = createDeptYearKey(departmentId, subject.year, section);

    // Find suitable labs
    const suitableLabs = context.labs.filter(lab => {
        const enrollment = subject.enrolledCount || 30; // Default practical batch size

        // Check capacity
        if (lab.seatingCapacity < enrollment) return false;

        // Check PC count if required
        if (subject.requiredPcCount && lab.pcCount < subject.requiredPcCount) return false;

        // Check required tools
        if (subject.requiredTools.length > 0) {
            const labToolList = context.labTools.get(lab.id) || [];
            const hasAllTools = subject.requiredTools.every(tool =>
                labToolList.some(lt => lt.toLowerCase().includes(tool.toLowerCase()))
            );
            if (!hasAllTools) return false;
        }

        return true;
    });

    if (suitableLabs.length === 0 && subject.requiresLab) {
        return {
            success: false,
            reason: 'No suitable lab found matching requirements',
            suggestions: [
                'Add labs with required tools',
                'Check lab PC count',
                'Verify required tools are installed',
            ],
        };
    }

    // Use classrooms if lab not required
    const facilitiesForPractical = subject.requiresLab
        ? suitableLabs
        : [...suitableLabs, ...context.classrooms.filter(c => c.seatingCapacity >= (subject.enrolledCount || 30))];

    const days: DayOfWeek[] = [1, 2, 3, 4, 5];

    for (const day of days) {
        if (scheduledSessions >= practicalSessions) break;

        for (const block of PRACTICAL_BLOCKS) {
            if (scheduledSessions >= practicalSessions) break;

            const slotKey1 = createSlotKey(day, block.slots[0]);
            const slotKey2 = createSlotKey(day, block.slots[1]);

            // Check professor availability for both slots
            if (availability.professorBusy.get(professor.id)?.has(slotKey1)) continue;
            if (availability.professorBusy.get(professor.id)?.has(slotKey2)) continue;

            // Check department-year-section availability for both slots
            if (availability.departmentYearBusy.get(deptYearKey)?.has(slotKey1)) continue;
            if (availability.departmentYearBusy.get(deptYearKey)?.has(slotKey2)) continue;

            // Find available facility
            let selectedFacility: (Lab | Classroom) | null = null;
            let isLab = false;

            for (const facility of facilitiesForPractical) {
                const busyMap = 'pcCount' in facility ? availability.labBusy : availability.classroomBusy;
                if (!busyMap.get(facility.id)?.has(slotKey1) && !busyMap.get(facility.id)?.has(slotKey2)) {
                    selectedFacility = facility;
                    isLab = 'pcCount' in facility;
                    break;
                }
            }

            if (!selectedFacility) continue;

            // Schedule both slots of the practical block
            for (const slotNum of block.slots) {
                const slot: TimetableSlot = {
                    id: generateId(),
                    subjectId: subject.id,
                    professorId: professor.id,
                    classroomId: isLab ? null : selectedFacility.id,
                    labId: isLab ? selectedFacility.id : null,
                    dayOfWeek: day,
                    slotNumber: slotNum,
                    slotType: 'practical',
                    section,
                    departmentId,
                    year: subject.year,
                    semesterId,
                    createdAt: new Date(),
                };

                scheduledSlots.push(slot);
            }

            // Mark both slots as busy
            markSlotBusy(availability.professorBusy, professor.id, slotKey1);
            markSlotBusy(availability.professorBusy, professor.id, slotKey2);

            const facilityBusyMap = isLab ? availability.labBusy : availability.classroomBusy;
            markSlotBusy(facilityBusyMap, selectedFacility.id, slotKey1);
            markSlotBusy(facilityBusyMap, selectedFacility.id, slotKey2);

            markSlotBusy(availability.departmentYearBusy, deptYearKey, slotKey1);
            markSlotBusy(availability.departmentYearBusy, deptYearKey, slotKey2);

            scheduledSessions++;
        }
    }

    if (scheduledSessions < practicalSessions) {
        return {
            success: false,
            reason: `Only scheduled ${scheduledSessions} of ${practicalSessions} practical sessions`,
            suggestions: [
                'Add more labs',
                'Check lab availability',
                'Reduce number of practical subjects',
            ],
        };
    }

    return { success: true, suggestions: [] };
}

function markSlotBusy(busyMap: Map<string, Set<string>>, id: string, slotKey: string) {
    if (!busyMap.has(id)) {
        busyMap.set(id, new Set());
    }
    busyMap.get(id)!.add(slotKey);
}

export async function clearTimetable(semesterId: string): Promise<void> {
    await db.timetableSlots.where('semesterId').equals(semesterId).delete();
}
