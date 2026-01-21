import type { TimeSlotConfig } from '@/types';

// Time slot configuration for the institution
// Monday to Friday, 6 slots per day

export const TIME_SLOTS: TimeSlotConfig[] = [
    { slotNumber: 1, startTime: '08:45', endTime: '09:45', isBreak: false },
    { slotNumber: 2, startTime: '09:45', endTime: '10:45', isBreak: false },
    { slotNumber: 0, startTime: '10:45', endTime: '11:00', isBreak: true, breakType: 'short' },
    { slotNumber: 3, startTime: '11:00', endTime: '12:00', isBreak: false },
    { slotNumber: 4, startTime: '12:00', endTime: '13:00', isBreak: false },
    { slotNumber: 0, startTime: '13:00', endTime: '13:30', isBreak: true, breakType: 'lunch' },
    { slotNumber: 5, startTime: '13:30', endTime: '14:30', isBreak: false },
    { slotNumber: 6, startTime: '14:30', endTime: '15:30', isBreak: false },
];

// Get only teaching slots (exclude breaks)
export const TEACHING_SLOTS = TIME_SLOTS.filter(slot => !slot.isBreak);

// Valid practical blocks (2 contiguous hours)
export const PRACTICAL_BLOCKS: { slots: [number, number]; startTime: string; endTime: string }[] = [
    { slots: [1, 2], startTime: '08:45', endTime: '10:45' }, // Morning 1
    { slots: [3, 4], startTime: '11:00', endTime: '13:00' }, // Morning 2
    { slots: [5, 6], startTime: '13:30', endTime: '15:30' }, // Afternoon
];

// Days of the week (Monday to Friday)
export const DAYS_OF_WEEK = [
    { value: 1, label: 'Monday', short: 'Mon' },
    { value: 2, label: 'Tuesday', short: 'Tue' },
    { value: 3, label: 'Wednesday', short: 'Wed' },
    { value: 4, label: 'Thursday', short: 'Thu' },
    { value: 5, label: 'Friday', short: 'Fri' },
];

// Helper functions
export function getSlotTime(slotNumber: number): TimeSlotConfig | undefined {
    return TEACHING_SLOTS.find(slot => slot.slotNumber === slotNumber);
}

export function formatTime(time: string): string {
    const [hours, minutes] = time.split(':').map(Number);
    const period = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours > 12 ? hours - 12 : hours === 0 ? 12 : hours;
    return `${displayHours}:${minutes.toString().padStart(2, '0')} ${period}`;
}

export function getSlotLabel(slotNumber: number): string {
    const slot = getSlotTime(slotNumber);
    if (!slot) return '';
    return `${formatTime(slot.startTime)} - ${formatTime(slot.endTime)}`;
}

export function getDayLabel(dayOfWeek: number): string {
    const day = DAYS_OF_WEEK.find(d => d.value === dayOfWeek);
    return day?.label || '';
}

export function isPracticalSlot(slot1: number, slot2: number): boolean {
    return PRACTICAL_BLOCKS.some(
        block => block.slots[0] === slot1 && block.slots[1] === slot2
    );
}

export function getPracticalBlockForSlot(slotNumber: number): { slots: [number, number]; startTime: string; endTime: string } | null {
    return PRACTICAL_BLOCKS.find(
        block => block.slots[0] === slotNumber || block.slots[1] === slotNumber
    ) || null;
}
