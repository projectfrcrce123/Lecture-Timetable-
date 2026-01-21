import Dexie, { Table } from 'dexie';
import type {
    Department,
    Student,
    Subject,
    SubjectEnrollment,
    Classroom,
    Lab,
    LabTool,
    Professor,
    CourseAssignment,
    Semester,
    TimetableSlot,
} from '@/types';

export class TimetableDatabase extends Dexie {
    departments!: Table<Department, string>;
    students!: Table<Student, string>;
    subjects!: Table<Subject, string>;
    subjectEnrollments!: Table<SubjectEnrollment, string>;
    classrooms!: Table<Classroom, string>;
    labs!: Table<Lab, string>;
    labTools!: Table<LabTool, string>;
    professors!: Table<Professor, string>;
    courseAssignments!: Table<CourseAssignment, string>;
    semesters!: Table<Semester, string>;
    timetableSlots!: Table<TimetableSlot, string>;

    constructor() {
        super('LectureTimetableDB');

        this.version(1).stores({
            departments: 'id, code, floorNumber',
            students: 'id, rollNumber, departmentId, year, semester',
            subjects: 'id, code, departmentId, year, semester, type, isCore',
            subjectEnrollments: 'id, subjectId, studentId',
            classrooms: 'id, floorNumber, departmentId, seatingCapacity',
            labs: 'id, floorNumber, departmentId, pcCount',
            labTools: 'id, labId, toolName',
            professors: 'id, departmentId, email',
            courseAssignments: 'id, professorId, subjectId, section',
            semesters: 'id, isActive',
            timetableSlots: 'id, subjectId, professorId, classroomId, labId, dayOfWeek, slotNumber, semesterId, departmentId, year',
        });
    }
}

export const db = new TimetableDatabase();

// Helper function to generate UUID
export function generateId(): string {
    return crypto.randomUUID();
}

// Initialize with default semester if none exists
export async function initializeDatabase() {
    const semesterCount = await db.semesters.count();
    if (semesterCount === 0) {
        const now = new Date();
        const startOfYear = new Date(now.getFullYear(), 0, 1);
        const endOfSemester = new Date(now.getFullYear(), 5, 30);

        await db.semesters.add({
            id: generateId(),
            name: `Spring ${now.getFullYear()}`,
            startDate: startOfYear,
            endDate: endOfSemester,
            isActive: true,
            createdAt: now,
        });
    }
}

// Clear all data (for testing/reset)
export async function clearAllData() {
    await db.transaction('rw', db.tables, async () => {
        for (const table of db.tables) {
            await table.clear();
        }
    });
}

// Export/Import database for backup
export async function exportDatabase(): Promise<string> {
    const data: Record<string, unknown[]> = {};

    for (const table of db.tables) {
        data[table.name] = await table.toArray();
    }

    return JSON.stringify(data, null, 2);
}

export async function importDatabase(jsonData: string): Promise<void> {
    const data = JSON.parse(jsonData) as Record<string, unknown[]>;

    await db.transaction('rw', db.tables, async () => {
        for (const table of db.tables) {
            if (data[table.name]) {
                await table.clear();
                await table.bulkAdd(data[table.name] as never[]);
            }
        }
    });
}
