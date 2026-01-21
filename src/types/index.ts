// Type definitions for Lecture Timetable Scheduler

export type SubjectType = 'theory_only' | 'practical_only' | 'theory_and_practical';
export type SlotType = 'theory' | 'practical';
export type DayOfWeek = 1 | 2 | 3 | 4 | 5; // Monday = 1, Friday = 5

// Department entity
export interface Department {
    id: string;
    name: string;
    code: string;
    floorNumber: number;
    isHumanitarian: boolean;
    createdAt: Date;
    updatedAt: Date;
}

// Student entity
export interface Student {
    id: string;
    rollNumber: string;
    name: string;
    email: string;
    departmentId: string;
    year: number; // 2, 3, or 4 (final year)
    semester: number;
    createdAt: Date;
}

// Subject entity
export interface Subject {
    id: string;
    name: string;
    code: string;
    departmentId: string | null; // null for core subjects
    year: number;
    semester: number;
    type: SubjectType;
    isCore: boolean;
    credits: number;
    theoryHoursPerWeek: number; // Admin enters this manually
    practicalHoursPerWeek: number; // Admin enters this manually
    requiresLab: boolean;
    requiredPcCount: number | null;
    requiredTools: string[];
    enrolledCount: number | null; // For optional subjects
    createdAt: Date;
    updatedAt: Date;
}

// Subject Enrollment (for optional subjects)
export interface SubjectEnrollment {
    id: string;
    subjectId: string;
    studentId: string;
    createdAt: Date;
}

// Classroom entity
export interface Classroom {
    id: string;
    name: string;
    floorNumber: number;
    departmentId: string | null;
    seatingCapacity: number;
    hasProjector: boolean;
    createdAt: Date;
    updatedAt: Date;
}

// Lab entity
export interface Lab {
    id: string;
    name: string;
    floorNumber: number;
    departmentId: string;
    pcCount: number;
    seatingCapacity: number;
    createdAt: Date;
    updatedAt: Date;
}

// Lab Tool/Software
export interface LabTool {
    id: string;
    labId: string;
    toolName: string;
    version: string | null;
    createdAt: Date;
}

// Professor entity
export interface Professor {
    id: string;
    name: string;
    email: string;
    phone: string;
    departmentId: string;
    createdAt: Date;
    updatedAt: Date;
}

// Course Assignment (Professor to Subject)
export interface CourseAssignment {
    id: string;
    professorId: string;
    subjectId: string;
    section: string; // A, B, C, etc.
    createdAt: Date;
}

// Semester entity
export interface Semester {
    id: string;
    name: string;
    startDate: Date;
    endDate: Date;
    isActive: boolean;
    createdAt: Date;
}

// Timetable Slot
export interface TimetableSlot {
    id: string;
    subjectId: string;
    professorId: string;
    classroomId: string | null;
    labId: string | null;
    dayOfWeek: DayOfWeek;
    slotNumber: number; // 1-6
    slotType: SlotType;
    section: string;
    departmentId: string;
    year: number;
    semesterId: string;
    createdAt: Date;
}

// Time slot configuration
export interface TimeSlotConfig {
    slotNumber: number;
    startTime: string;
    endTime: string;
    isBreak: boolean;
    breakType?: 'short' | 'lunch';
}

// For display purposes
export interface TimetableEntry {
    slot: TimetableSlot;
    subject: Subject;
    professor: Professor;
    room: Classroom | Lab | null;
}

// Filter options for timetable view
export interface TimetableFilter {
    departmentId?: string;
    professorId?: string;
    classroomId?: string;
    labId?: string;
    year?: number;
    section?: string;
}

// Form data types
export interface DepartmentFormData {
    name: string;
    code: string;
    floorNumber: number;
    isHumanitarian: boolean;
}

export interface SubjectFormData {
    name: string;
    code: string;
    departmentId: string | null;
    year: number;
    semester: number;
    type: SubjectType;
    isCore: boolean;
    credits: number;
    theoryHoursPerWeek: number;
    practicalHoursPerWeek: number;
    requiresLab: boolean;
    requiredPcCount: number | null;
    requiredTools: string[];
    enrolledCount: number | null;
}

export interface ClassroomFormData {
    name: string;
    floorNumber: number;
    departmentId: string | null;
    seatingCapacity: number;
    hasProjector: boolean;
}

export interface LabFormData {
    name: string;
    floorNumber: number;
    departmentId: string;
    pcCount: number;
    seatingCapacity: number;
    tools: { name: string; version: string }[];
}

export interface ProfessorFormData {
    name: string;
    email: string;
    phone: string;
    departmentId: string;
}

export interface StudentUploadRow {
    rollNumber: string;
    name: string;
    email: string;
    department: string;
    year: number;
    semester: number;
}

// Scheduling types
export interface SchedulingConstraint {
    professorAvailable: boolean;
    roomAvailable: boolean;
    capacitySufficient: boolean;
    labRequirementsMet: boolean;
    noTimeConflict: boolean;
}

export interface SchedulingResult {
    success: boolean;
    timetable: TimetableSlot[];
    conflicts: SchedulingConflict[];
    unscheduledSubjects: Subject[];
}

export interface SchedulingConflict {
    subjectId: string;
    reason: string;
    suggestions: string[];
}
