import * as XLSX from 'xlsx';
import { db } from '@/db/database';
import type { TimetableSlot, TimetableFilter } from '@/types';
import { DAYS_OF_WEEK, TEACHING_SLOTS, TIME_SLOTS, formatTime } from './timeSlots';

interface ExportData {
    slots: TimetableSlot[];
    filter: TimetableFilter;
    filterLabel: string;
}

export async function exportToExcel(semesterId: string, filters?: TimetableFilter): Promise<void> {
    const workbook = XLSX.utils.book_new();

    // Load all necessary data
    const subjects = await db.subjects.toArray();
    const professors = await db.professors.toArray();
    const classrooms = await db.classrooms.toArray();
    const labs = await db.labs.toArray();
    const departments = await db.departments.toArray();

    // Create lookup maps
    const subjectMap = new Map(subjects.map(s => [s.id, s]));
    const professorMap = new Map(professors.map(p => [p.id, p]));
    const classroomMap = new Map(classrooms.map(c => [c.id, c]));
    const labMap = new Map(labs.map(l => [l.id, l]));
    const departmentMap = new Map(departments.map(d => [d.id, d]));

    // Get all timetable slots for the semester
    let allSlots = await db.timetableSlots.where('semesterId').equals(semesterId).toArray();

    // Apply filters if provided
    if (filters) {
        if (filters.departmentId) {
            allSlots = allSlots.filter(s => s.departmentId === filters.departmentId);
        }
        if (filters.professorId) {
            allSlots = allSlots.filter(s => s.professorId === filters.professorId);
        }
        if (filters.classroomId) {
            allSlots = allSlots.filter(s => s.classroomId === filters.classroomId);
        }
        if (filters.labId) {
            allSlots = allSlots.filter(s => s.labId === filters.labId);
        }
        if (filters.year) {
            allSlots = allSlots.filter(s => s.year === filters.year);
        }
        if (filters.section) {
            allSlots = allSlots.filter(s => s.section === filters.section);
        }
    }

    // Helper to format slot content
    const formatSlotContent = (slot: TimetableSlot): string => {
        const subject = subjectMap.get(slot.subjectId);
        const professor = professorMap.get(slot.professorId);
        const room = slot.classroomId
            ? classroomMap.get(slot.classroomId)?.name
            : labMap.get(slot.labId || '')?.name;

        const type = slot.slotType === 'practical' ? '[P]' : '[T]';
        return `${type} ${subject?.code || 'Unknown'}\n${professor?.name || 'TBA'}\n${room || 'TBA'}`;
    };

    // Create master timetable sheet
    const masterData: string[][] = [];

    // Header row with days
    masterData.push(['Time', ...DAYS_OF_WEEK.map(d => d.label)]);

    // Add rows for each time slot
    for (const timeSlot of TIME_SLOTS) {
        if (timeSlot.isBreak) {
            const breakLabel = timeSlot.breakType === 'lunch' ? 'LUNCH BREAK' : 'BREAK';
            masterData.push([
                `${formatTime(timeSlot.startTime)} - ${formatTime(timeSlot.endTime)}`,
                breakLabel, '', '', '', ''
            ]);
        } else {
            const row = [`${formatTime(timeSlot.startTime)} - ${formatTime(timeSlot.endTime)}`];

            for (const day of DAYS_OF_WEEK) {
                const slotsForCell = allSlots.filter(
                    s => s.dayOfWeek === day.value && s.slotNumber === timeSlot.slotNumber
                );

                if (slotsForCell.length > 0) {
                    row.push(slotsForCell.map(formatSlotContent).join('\n---\n'));
                } else {
                    row.push('');
                }
            }

            masterData.push(row);
        }
    }

    const masterSheet = XLSX.utils.aoa_to_sheet(masterData);

    // Set column widths
    masterSheet['!cols'] = [
        { wch: 20 }, // Time column
        { wch: 25 }, { wch: 25 }, { wch: 25 }, { wch: 25 }, { wch: 25 } // Day columns
    ];

    XLSX.utils.book_append_sheet(workbook, masterSheet, 'Master Timetable');

    // Create department-wise sheets
    for (const dept of departments) {
        const deptSlots = allSlots.filter(s => s.departmentId === dept.id);
        if (deptSlots.length === 0) continue;

        const deptData: string[][] = [];
        deptData.push(['Time', ...DAYS_OF_WEEK.map(d => d.label)]);

        for (const timeSlot of TIME_SLOTS) {
            if (timeSlot.isBreak) {
                const breakLabel = timeSlot.breakType === 'lunch' ? 'LUNCH BREAK' : 'BREAK';
                deptData.push([
                    `${formatTime(timeSlot.startTime)} - ${formatTime(timeSlot.endTime)}`,
                    breakLabel, '', '', '', ''
                ]);
            } else {
                const row = [`${formatTime(timeSlot.startTime)} - ${formatTime(timeSlot.endTime)}`];

                for (const day of DAYS_OF_WEEK) {
                    const slotsForCell = deptSlots.filter(
                        s => s.dayOfWeek === day.value && s.slotNumber === timeSlot.slotNumber
                    );

                    row.push(slotsForCell.map(formatSlotContent).join('\n---\n') || '');
                }

                deptData.push(row);
            }
        }

        const deptSheet = XLSX.utils.aoa_to_sheet(deptData);
        deptSheet['!cols'] = [{ wch: 20 }, { wch: 25 }, { wch: 25 }, { wch: 25 }, { wch: 25 }, { wch: 25 }];
        XLSX.utils.book_append_sheet(workbook, deptSheet, `Dept - ${dept.code}`);
    }

    // Create professor-wise sheets
    for (const prof of professors) {
        const profSlots = allSlots.filter(s => s.professorId === prof.id);
        if (profSlots.length === 0) continue;

        const profData: string[][] = [];
        profData.push(['Time', ...DAYS_OF_WEEK.map(d => d.label)]);

        for (const timeSlot of TIME_SLOTS) {
            if (timeSlot.isBreak) {
                profData.push([
                    `${formatTime(timeSlot.startTime)} - ${formatTime(timeSlot.endTime)}`,
                    timeSlot.breakType === 'lunch' ? 'LUNCH' : 'BREAK', '', '', '', ''
                ]);
            } else {
                const row = [`${formatTime(timeSlot.startTime)} - ${formatTime(timeSlot.endTime)}`];

                for (const day of DAYS_OF_WEEK) {
                    const slot = profSlots.find(
                        s => s.dayOfWeek === day.value && s.slotNumber === timeSlot.slotNumber
                    );

                    if (slot) {
                        const subject = subjectMap.get(slot.subjectId);
                        const dept = departmentMap.get(slot.departmentId);
                        const room = slot.classroomId
                            ? classroomMap.get(slot.classroomId)?.name
                            : labMap.get(slot.labId || '')?.name;
                        const type = slot.slotType === 'practical' ? '[P]' : '[T]';
                        row.push(`${type} ${subject?.code}\n${dept?.code}-${slot.year}${slot.section}\n${room}`);
                    } else {
                        row.push('');
                    }
                }

                profData.push(row);
            }
        }

        const profSheet = XLSX.utils.aoa_to_sheet(profData);
        profSheet['!cols'] = [{ wch: 20 }, { wch: 20 }, { wch: 20 }, { wch: 20 }, { wch: 20 }, { wch: 20 }];

        // Truncate sheet name if needed (Excel limit is 31 chars)
        const sheetName = `Prof - ${prof.name}`.substring(0, 31);
        XLSX.utils.book_append_sheet(workbook, profSheet, sheetName);
    }

    // Create room utilization sheets
    for (const classroom of classrooms) {
        const roomSlots = allSlots.filter(s => s.classroomId === classroom.id);
        if (roomSlots.length === 0) continue;

        const roomData: string[][] = [];
        roomData.push(['Time', ...DAYS_OF_WEEK.map(d => d.label)]);

        for (const timeSlot of TIME_SLOTS) {
            if (timeSlot.isBreak) continue;

            const row = [`${formatTime(timeSlot.startTime)} - ${formatTime(timeSlot.endTime)}`];

            for (const day of DAYS_OF_WEEK) {
                const slot = roomSlots.find(
                    s => s.dayOfWeek === day.value && s.slotNumber === timeSlot.slotNumber
                );

                if (slot) {
                    const subject = subjectMap.get(slot.subjectId);
                    const professor = professorMap.get(slot.professorId);
                    row.push(`${subject?.code}\n${professor?.name}`);
                } else {
                    row.push('FREE');
                }
            }

            roomData.push(row);
        }

        const roomSheet = XLSX.utils.aoa_to_sheet(roomData);
        roomSheet['!cols'] = [{ wch: 20 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 18 }];
        XLSX.utils.book_append_sheet(workbook, roomSheet, `Room - ${classroom.name}`.substring(0, 31));
    }

    // Create lab utilization sheets
    for (const lab of labs) {
        const labSlots = allSlots.filter(s => s.labId === lab.id);
        if (labSlots.length === 0) continue;

        const labData: string[][] = [];
        labData.push(['Time', ...DAYS_OF_WEEK.map(d => d.label)]);

        for (const timeSlot of TIME_SLOTS) {
            if (timeSlot.isBreak) continue;

            const row = [`${formatTime(timeSlot.startTime)} - ${formatTime(timeSlot.endTime)}`];

            for (const day of DAYS_OF_WEEK) {
                const slot = labSlots.find(
                    s => s.dayOfWeek === day.value && s.slotNumber === timeSlot.slotNumber
                );

                if (slot) {
                    const subject = subjectMap.get(slot.subjectId);
                    const professor = professorMap.get(slot.professorId);
                    const dept = departmentMap.get(slot.departmentId);
                    row.push(`${subject?.code}\n${dept?.code}-${slot.year}${slot.section}\n${professor?.name}`);
                } else {
                    row.push('FREE');
                }
            }

            labData.push(row);
        }

        const labSheet = XLSX.utils.aoa_to_sheet(labData);
        labSheet['!cols'] = [{ wch: 20 }, { wch: 20 }, { wch: 20 }, { wch: 20 }, { wch: 20 }, { wch: 20 }];
        XLSX.utils.book_append_sheet(workbook, labSheet, `Lab - ${lab.name}`.substring(0, 31));
    }

    // Generate filename with date
    const now = new Date();
    const dateStr = `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}-${now.getDate().toString().padStart(2, '0')}`;
    const filename = `Timetable_${dateStr}.xlsx`;

    // Trigger download
    XLSX.writeFile(workbook, filename);
}
