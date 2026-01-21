import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/database';
import { exportToExcel } from '@/utils/excelExport';
import { DAYS_OF_WEEK, TIME_SLOTS, formatTime } from '@/utils/timeSlots';
import { useToast } from '@/components/ui/Toaster';
import type { TimetableSlot, TimetableFilter } from '@/types';
import {
    Download,
    Filter,
    Calendar,
    Building2,
    GraduationCap,
    DoorOpen,
    FlaskConical
} from 'lucide-react';
import { Link } from 'react-router-dom';

export default function TimetableView() {
    const activeSemester = useLiveQuery(() => db.semesters.filter(s => s.isActive).first());
    const departments = useLiveQuery(() => db.departments.toArray());
    const professors = useLiveQuery(() => db.professors.toArray());
    const classrooms = useLiveQuery(() => db.classrooms.toArray());
    const labs = useLiveQuery(() => db.labs.toArray());
    const subjects = useLiveQuery(() => db.subjects.toArray());

    const { showToast } = useToast();

    const [filters, setFilters] = useState<TimetableFilter>({});
    const [showFilters, setShowFilters] = useState(false);

    // Get timetable slots for active semester
    const timetableSlots = useLiveQuery(
        () => activeSemester
            ? db.timetableSlots.where('semesterId').equals(activeSemester.id).toArray()
            : [],
        [activeSemester]
    );

    // Apply filters
    const filteredSlots = timetableSlots?.filter(slot => {
        if (filters.departmentId && slot.departmentId !== filters.departmentId) return false;
        if (filters.professorId && slot.professorId !== filters.professorId) return false;
        if (filters.classroomId && slot.classroomId !== filters.classroomId) return false;
        if (filters.labId && slot.labId !== filters.labId) return false;
        if (filters.year && slot.year !== filters.year) return false;
        if (filters.section && slot.section !== filters.section) return false;
        return true;
    }) || [];

    // Create lookup maps
    const subjectMap = new Map(subjects?.map(s => [s.id, s]) || []);
    const professorMap = new Map(professors?.map(p => [p.id, p]) || []);
    const classroomMap = new Map(classrooms?.map(c => [c.id, c]) || []);
    const labMap = new Map(labs?.map(l => [l.id, l]) || []);
    const departmentMap = new Map(departments?.map(d => [d.id, d]) || []);

    const handleExport = async () => {
        if (!activeSemester) {
            showToast('No active semester', 'error');
            return;
        }

        try {
            await exportToExcel(activeSemester.id, filters);
            showToast('Timetable exported successfully', 'success');
        } catch (error) {
            showToast('Error exporting timetable', 'error');
            console.error(error);
        }
    };

    const clearFilters = () => {
        setFilters({});
    };

    const activeFilterCount = Object.values(filters).filter(Boolean).length;

    const getSlotContent = (dayOfWeek: number, slotNumber: number): TimetableSlot[] => {
        return filteredSlots.filter(
            s => s.dayOfWeek === dayOfWeek && s.slotNumber === slotNumber
        );
    };

    const renderSlotCell = (slots: TimetableSlot[]) => {
        if (slots.length === 0) {
            return <div className="timetable-cell-empty" />;
        }

        return (
            <div className={`${slots[0].slotType === 'practical' ? 'timetable-cell-practical' : 'timetable-cell-theory'}`}>
                {slots.map((slot, idx) => {
                    const subject = subjectMap.get(slot.subjectId);
                    const professor = professorMap.get(slot.professorId);
                    const room = slot.classroomId
                        ? classroomMap.get(slot.classroomId)
                        : labMap.get(slot.labId || '');
                    const dept = departmentMap.get(slot.departmentId);

                    return (
                        <div key={slot.id} className={idx > 0 ? 'mt-2 pt-2 border-t border-gray-200' : ''}>
                            <div className="font-semibold text-gray-900">
                                {subject?.code}
                                <span className={`ml-1 text-xs ${slot.slotType === 'practical' ? 'text-green-600' : 'text-blue-600'}`}>
                                    [{slot.slotType === 'practical' ? 'P' : 'T'}]
                                </span>
                            </div>
                            <div className="text-gray-600 truncate" title={professor?.name}>
                                {professor?.name}
                            </div>
                            <div className="text-gray-500">
                                {room?.name}
                            </div>
                            <div className="text-gray-400">
                                {dept?.code}-{slot.year}{slot.section}
                            </div>
                        </div>
                    );
                })}
            </div>
        );
    };

    if (!activeSemester) {
        return (
            <div className="text-center py-12">
                <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Active Semester</h3>
                <p className="text-gray-500">Please set an active semester first</p>
            </div>
        );
    }

    if (timetableSlots?.length === 0) {
        return (
            <div className="text-center py-12">
                <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Timetable Generated</h3>
                <p className="text-gray-500 mb-4">Generate a timetable first to view it here</p>
                <Link to="/timetable/generate" className="btn-primary">
                    Generate Timetable
                </Link>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Timetable View</h1>
                    <p className="text-gray-600">
                        {activeSemester.name} • {filteredSlots.length} slots
                        {activeFilterCount > 0 && ` (filtered from ${timetableSlots?.length})`}
                    </p>
                </div>
                <div className="flex gap-3">
                    <button
                        onClick={() => setShowFilters(!showFilters)}
                        className={`btn-outline ${activeFilterCount > 0 ? 'border-primary-500 text-primary-600' : ''}`}
                    >
                        <Filter className="w-4 h-4" />
                        Filters
                        {activeFilterCount > 0 && (
                            <span className="ml-1 px-1.5 py-0.5 bg-primary-100 text-primary-700 rounded-full text-xs">
                                {activeFilterCount}
                            </span>
                        )}
                    </button>
                    <button onClick={handleExport} className="btn-primary">
                        <Download className="w-4 h-4" />
                        Export to Excel
                    </button>
                </div>
            </div>

            {/* Filters Panel */}
            {showFilters && (
                <div className="card animate-in">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="font-semibold text-gray-900">Filter Timetable</h3>
                        {activeFilterCount > 0 && (
                            <button onClick={clearFilters} className="text-sm text-primary-600 hover:text-primary-700">
                                Clear all filters
                            </button>
                        )}
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                        <div className="form-group">
                            <label className="form-label flex items-center gap-1">
                                <Building2 className="w-4 h-4" /> Department
                            </label>
                            <select
                                className="form-select"
                                value={filters.departmentId || ''}
                                onChange={e => setFilters({ ...filters, departmentId: e.target.value || undefined })}
                            >
                                <option value="">All</option>
                                {departments?.map(d => (
                                    <option key={d.id} value={d.id}>{d.code}</option>
                                ))}
                            </select>
                        </div>

                        <div className="form-group">
                            <label className="form-label flex items-center gap-1">
                                <GraduationCap className="w-4 h-4" /> Professor
                            </label>
                            <select
                                className="form-select"
                                value={filters.professorId || ''}
                                onChange={e => setFilters({ ...filters, professorId: e.target.value || undefined })}
                            >
                                <option value="">All</option>
                                {professors?.map(p => (
                                    <option key={p.id} value={p.id}>{p.name}</option>
                                ))}
                            </select>
                        </div>

                        <div className="form-group">
                            <label className="form-label flex items-center gap-1">
                                <DoorOpen className="w-4 h-4" /> Classroom
                            </label>
                            <select
                                className="form-select"
                                value={filters.classroomId || ''}
                                onChange={e => setFilters({ ...filters, classroomId: e.target.value || undefined })}
                            >
                                <option value="">All</option>
                                {classrooms?.map(c => (
                                    <option key={c.id} value={c.id}>{c.name}</option>
                                ))}
                            </select>
                        </div>

                        <div className="form-group">
                            <label className="form-label flex items-center gap-1">
                                <FlaskConical className="w-4 h-4" /> Lab
                            </label>
                            <select
                                className="form-select"
                                value={filters.labId || ''}
                                onChange={e => setFilters({ ...filters, labId: e.target.value || undefined })}
                            >
                                <option value="">All</option>
                                {labs?.map(l => (
                                    <option key={l.id} value={l.id}>{l.name}</option>
                                ))}
                            </select>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Year</label>
                            <select
                                className="form-select"
                                value={filters.year || ''}
                                onChange={e => setFilters({ ...filters, year: e.target.value ? parseInt(e.target.value) : undefined })}
                            >
                                <option value="">All</option>
                                <option value="2">2nd Year</option>
                                <option value="3">3rd Year</option>
                                <option value="4">Final Year</option>
                            </select>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Section</label>
                            <select
                                className="form-select"
                                value={filters.section || ''}
                                onChange={e => setFilters({ ...filters, section: e.target.value || undefined })}
                            >
                                <option value="">All</option>
                                {['A', 'B', 'C', 'D', 'E'].map(s => (
                                    <option key={s} value={s}>Section {s}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>
            )}

            {/* Legend */}
            <div className="flex items-center gap-6 text-sm">
                <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded bg-blue-100 border border-blue-200" />
                    <span className="text-gray-600">[T] Theory</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded bg-green-100 border border-green-200" />
                    <span className="text-gray-600">[P] Practical</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded bg-gray-100 border border-gray-200" />
                    <span className="text-gray-600">Break</span>
                </div>
            </div>

            {/* Timetable Grid */}
            <div className="card p-0 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full border-collapse">
                        <thead>
                            <tr className="bg-gray-50">
                                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600 border-b border-r border-gray-200 w-32">
                                    Time
                                </th>
                                {DAYS_OF_WEEK.map(day => (
                                    <th
                                        key={day.value}
                                        className="px-4 py-3 text-center text-sm font-semibold text-gray-600 border-b border-gray-200"
                                        style={{ minWidth: '180px' }}
                                    >
                                        {day.label}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {TIME_SLOTS.map((timeSlot, idx) => {
                                if (timeSlot.isBreak) {
                                    return (
                                        <tr key={idx} className="bg-gray-100">
                                            <td className="px-4 py-2 text-sm text-gray-600 border-r border-gray-200">
                                                {formatTime(timeSlot.startTime)} - {formatTime(timeSlot.endTime)}
                                            </td>
                                            <td colSpan={5} className="px-4 py-2 text-center text-sm text-gray-500 italic">
                                                {timeSlot.breakType === 'lunch' ? 'LUNCH BREAK' : 'BREAK'}
                                            </td>
                                        </tr>
                                    );
                                }

                                return (
                                    <tr key={idx}>
                                        <td className="px-4 py-2 text-sm font-medium text-gray-900 border-r border-b border-gray-200 bg-gray-50">
                                            {formatTime(timeSlot.startTime)}
                                            <br />
                                            <span className="text-gray-500">to {formatTime(timeSlot.endTime)}</span>
                                        </td>
                                        {DAYS_OF_WEEK.map(day => (
                                            <td key={day.value} className="p-0 border-b border-gray-200">
                                                {renderSlotCell(getSlotContent(day.value, timeSlot.slotNumber))}
                                            </td>
                                        ))}
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="stat-card">
                    <div className="stat-value text-blue-600">
                        {filteredSlots.filter(s => s.slotType === 'theory').length}
                    </div>
                    <div className="stat-label">Theory Slots</div>
                </div>
                <div className="stat-card">
                    <div className="stat-value text-green-600">
                        {filteredSlots.filter(s => s.slotType === 'practical').length}
                    </div>
                    <div className="stat-label">Practical Slots</div>
                </div>
                <div className="stat-card">
                    <div className="stat-value text-purple-600">
                        {new Set(filteredSlots.map(s => s.subjectId)).size}
                    </div>
                    <div className="stat-label">Subjects Scheduled</div>
                </div>
                <div className="stat-card">
                    <div className="stat-value text-orange-600">
                        {new Set(filteredSlots.map(s => s.professorId)).size}
                    </div>
                    <div className="stat-label">Professors Involved</div>
                </div>
            </div>
        </div>
    );
}
