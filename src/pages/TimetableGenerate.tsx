import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/database';
import { generateTimetable, clearTimetable } from '@/utils/scheduler';
import { useToast } from '@/components/ui/Toaster';
import { ConfirmDialog } from '@/components/ui/Modal';
import {
    Calendar,
    Play,
    RefreshCw,
    AlertCircle,
    CheckCircle,
    XCircle,
    Loader2,
    Trash2,
    ArrowRight
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type { SchedulingResult, SchedulingConflict } from '@/types';

export default function TimetableGenerate() {
    const activeSemester = useLiveQuery(() => db.semesters.filter(s => s.isActive).first());
    const departments = useLiveQuery(() => db.departments.count());
    const subjects = useLiveQuery(() => db.subjects.count());
    const professors = useLiveQuery(() => db.professors.count());
    const classrooms = useLiveQuery(() => db.classrooms.count());
    const labs = useLiveQuery(() => db.labs.count());
    const courseAssignments = useLiveQuery(() => db.courseAssignments.count());
    const existingSlots = useLiveQuery(() =>
        activeSemester ? db.timetableSlots.where('semesterId').equals(activeSemester.id).count() : 0
    );

    const { showToast } = useToast();

    const [isGenerating, setIsGenerating] = useState(false);
    const [result, setResult] = useState<SchedulingResult | null>(null);
    const [isClearDialogOpen, setIsClearDialogOpen] = useState(false);

    const prerequisites = [
        { label: 'Departments created', value: departments ?? 0, required: 1, icon: departments && departments >= 1 ? CheckCircle : XCircle },
        { label: 'Subjects added', value: subjects ?? 0, required: 1, icon: subjects && subjects >= 1 ? CheckCircle : XCircle },
        { label: 'Professors registered', value: professors ?? 0, required: 1, icon: professors && professors >= 1 ? CheckCircle : XCircle },
        { label: 'Course assignments', value: courseAssignments ?? 0, required: 1, icon: courseAssignments && courseAssignments >= 1 ? CheckCircle : XCircle },
        { label: 'Classrooms available', value: classrooms ?? 0, required: 1, icon: classrooms && classrooms >= 1 ? CheckCircle : XCircle },
        { label: 'Labs available', value: labs ?? 0, required: 0, icon: CheckCircle },
    ];

    const canGenerate = prerequisites.every(p => p.value >= p.required);

    const handleGenerate = async () => {
        if (!activeSemester) {
            showToast('No active semester found', 'error');
            return;
        }

        setIsGenerating(true);
        setResult(null);

        try {
            const schedulingResult = await generateTimetable(activeSemester.id);
            setResult(schedulingResult);

            if (schedulingResult.success) {
                showToast(`Timetable generated successfully! ${schedulingResult.timetable.length} slots scheduled.`, 'success');
            } else {
                showToast(`Timetable generated with ${schedulingResult.conflicts.length} conflicts`, 'warning');
            }
        } catch (error) {
            showToast('Error generating timetable: ' + (error as Error).message, 'error');
            console.error(error);
        } finally {
            setIsGenerating(false);
        }
    };

    const handleClear = async () => {
        if (!activeSemester) return;

        try {
            await clearTimetable(activeSemester.id);
            setResult(null);
            showToast('Timetable cleared successfully', 'success');
        } catch (error) {
            showToast('Error clearing timetable', 'error');
        }
    };

    return (
        <div className="space-y-6 max-w-4xl mx-auto">
            {/* Header */}
            <div className="text-center">
                <h1 className="text-3xl font-bold text-gray-900 mb-2">Generate Timetable</h1>
                <p className="text-gray-600">
                    Automatically create a conflict-free schedule for all subjects
                </p>
                {activeSemester && (
                    <p className="text-sm text-primary-600 mt-2">
                        Active Semester: <span className="font-medium">{activeSemester.name}</span>
                    </p>
                )}
            </div>

            {/* Prerequisites Check */}
            <div className="card">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Prerequisites Check</h2>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {prerequisites.map(prereq => {
                        const Icon = prereq.icon;
                        const isMet = prereq.value >= prereq.required;
                        return (
                            <div
                                key={prereq.label}
                                className={`p-4 rounded-lg border ${isMet ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'
                                    }`}
                            >
                                <div className="flex items-center gap-2 mb-1">
                                    <Icon className={`w-5 h-5 ${isMet ? 'text-green-600' : 'text-red-600'}`} />
                                    <span className="font-medium text-gray-900">{prereq.value}</span>
                                </div>
                                <p className="text-sm text-gray-600">{prereq.label}</p>
                            </div>
                        );
                    })}
                </div>

                {!canGenerate && (
                    <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg flex items-start gap-3">
                        <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                        <div>
                            <p className="text-yellow-800 font-medium">Prerequisites not met</p>
                            <p className="text-yellow-700 text-sm">
                                Please ensure you have departments, subjects, professors, classrooms, and course assignments before generating the timetable.
                            </p>
                        </div>
                    </div>
                )}
            </div>

            {/* Existing Timetable Status */}
            {(existingSlots ?? 0) > 0 && (
                <div className="card bg-blue-50 border-blue-200">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <Calendar className="w-6 h-6 text-blue-600" />
                            <div>
                                <p className="font-medium text-blue-900">Existing Timetable Found</p>
                                <p className="text-sm text-blue-700">{existingSlots} slots currently scheduled</p>
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <Link to="/timetable/view" className="btn-primary">
                                View Timetable
                                <ArrowRight className="w-4 h-4" />
                            </Link>
                            <button
                                onClick={() => setIsClearDialogOpen(true)}
                                className="btn-danger"
                            >
                                <Trash2 className="w-4 h-4" />
                                Clear
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Generate Button */}
            <div className="card text-center py-8">
                <div className="w-20 h-20 rounded-full bg-primary-100 flex items-center justify-center mx-auto mb-6">
                    {isGenerating ? (
                        <Loader2 className="w-10 h-10 text-primary-600 animate-spin" />
                    ) : (
                        <Calendar className="w-10 h-10 text-primary-600" />
                    )}
                </div>

                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    {isGenerating ? 'Generating Timetable...' : 'Ready to Generate'}
                </h3>
                <p className="text-gray-600 mb-6 max-w-md mx-auto">
                    {isGenerating
                        ? 'Please wait while we schedule all subjects optimally'
                        : 'Click the button below to automatically generate a conflict-free timetable'}
                </p>

                <button
                    onClick={handleGenerate}
                    disabled={!canGenerate || isGenerating}
                    className="btn-primary text-lg px-8 py-3"
                >
                    {isGenerating ? (
                        <>
                            <Loader2 className="w-5 h-5 animate-spin" />
                            Generating...
                        </>
                    ) : (
                        <>
                            <Play className="w-5 h-5" />
                            Generate Timetable
                        </>
                    )}
                </button>

                {(existingSlots ?? 0) > 0 && !isGenerating && (
                    <p className="text-sm text-gray-500 mt-3">
                        This will replace the existing timetable
                    </p>
                )}
            </div>

            {/* Results */}
            {result && (
                <div className="space-y-4">
                    {/* Summary */}
                    <div className={`card ${result.success ? 'bg-green-50 border-green-200' : 'bg-yellow-50 border-yellow-200'}`}>
                        <div className="flex items-start gap-4">
                            {result.success ? (
                                <CheckCircle className="w-8 h-8 text-green-600 flex-shrink-0" />
                            ) : (
                                <AlertCircle className="w-8 h-8 text-yellow-600 flex-shrink-0" />
                            )}
                            <div className="flex-1">
                                <h3 className={`text-lg font-semibold ${result.success ? 'text-green-900' : 'text-yellow-900'}`}>
                                    {result.success ? 'Timetable Generated Successfully!' : 'Timetable Generated with Conflicts'}
                                </h3>
                                <p className={`mt-1 ${result.success ? 'text-green-700' : 'text-yellow-700'}`}>
                                    {result.timetable.length} slots scheduled
                                    {result.conflicts.length > 0 && ` • ${result.conflicts.length} conflicts`}
                                </p>
                            </div>
                            <Link to="/timetable/view" className="btn-primary">
                                View Timetable
                                <ArrowRight className="w-4 h-4" />
                            </Link>
                        </div>
                    </div>

                    {/* Conflicts List */}
                    {result.conflicts.length > 0 && (
                        <div className="card">
                            <h3 className="text-lg font-semibold text-gray-900 mb-4">Scheduling Conflicts</h3>
                            <div className="space-y-3">
                                {result.conflicts.map((conflict, index) => (
                                    <ConflictItem key={index} conflict={conflict} />
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Clear Confirmation Dialog */}
            <ConfirmDialog
                isOpen={isClearDialogOpen}
                onClose={() => setIsClearDialogOpen(false)}
                onConfirm={handleClear}
                title="Clear Timetable"
                message="Are you sure you want to clear the existing timetable? This action cannot be undone."
                confirmText="Clear Timetable"
                variant="danger"
            />
        </div>
    );
}

function ConflictItem({ conflict }: { conflict: SchedulingConflict }) {
    const subject = useLiveQuery(() => db.subjects.get(conflict.subjectId));

    return (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-start gap-3">
                <XCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <div>
                    <p className="font-medium text-red-900">
                        {subject?.name || 'Unknown Subject'} ({subject?.code})
                    </p>
                    <p className="text-sm text-red-700 mt-1">{conflict.reason}</p>
                    {conflict.suggestions.length > 0 && (
                        <ul className="mt-2 text-sm text-red-600 list-disc list-inside">
                            {conflict.suggestions.map((suggestion, idx) => (
                                <li key={idx}>{suggestion}</li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </div>
    );
}
