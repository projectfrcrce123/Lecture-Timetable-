import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, generateId } from '@/db/database';
import type { Subject, SubjectFormData, SubjectType } from '@/types';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toaster';
import { Plus, Edit2, Trash2, BookOpen, Search, X } from 'lucide-react';

const initialFormData: SubjectFormData = {
    name: '',
    code: '',
    departmentId: null,
    year: 2,
    semester: 3,
    type: 'theory_and_practical',
    isCore: false,
    credits: 4,
    theoryHoursPerWeek: 3,
    practicalHoursPerWeek: 2,
    requiresLab: false,
    requiredPcCount: null,
    requiredTools: [],
    enrolledCount: null,
};

export default function Subjects() {
    const subjects = useLiveQuery(() => db.subjects.toArray());
    const departments = useLiveQuery(() => db.departments.toArray());
    const { showToast } = useToast();

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
    const [deletingSubject, setDeletingSubject] = useState<Subject | null>(null);
    const [formData, setFormData] = useState<SubjectFormData>(initialFormData);
    const [newTool, setNewTool] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [filterType, setFilterType] = useState('');
    const [filterYear, setFilterYear] = useState('');

    const openCreateModal = () => {
        setEditingSubject(null);
        setFormData(initialFormData);
        setIsModalOpen(true);
    };

    const openEditModal = (subject: Subject) => {
        setEditingSubject(subject);
        setFormData({
            name: subject.name,
            code: subject.code,
            departmentId: subject.departmentId,
            year: subject.year,
            semester: subject.semester,
            type: subject.type,
            isCore: subject.isCore,
            credits: subject.credits,
            theoryHoursPerWeek: subject.theoryHoursPerWeek,
            practicalHoursPerWeek: subject.practicalHoursPerWeek,
            requiresLab: subject.requiresLab,
            requiredPcCount: subject.requiredPcCount,
            requiredTools: subject.requiredTools,
            enrolledCount: subject.enrolledCount,
        });
        setIsModalOpen(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Validation
        if (formData.type === 'theory_only' && formData.practicalHoursPerWeek > 0) {
            showToast('Theory-only subjects should not have practical hours', 'warning');
        }
        if (formData.type === 'practical_only' && formData.theoryHoursPerWeek > 0) {
            showToast('Practical-only subjects should not have theory hours', 'warning');
        }

        try {
            const subjectData = {
                ...formData,
                // Auto-set hours based on type
                theoryHoursPerWeek: formData.type === 'practical_only' ? 0 : formData.theoryHoursPerWeek,
                practicalHoursPerWeek: formData.type === 'theory_only' ? 0 : formData.practicalHoursPerWeek,
                requiresLab: formData.type !== 'theory_only' ? formData.requiresLab : false,
            };

            if (editingSubject) {
                await db.subjects.update(editingSubject.id, {
                    ...subjectData,
                    updatedAt: new Date(),
                });
                showToast('Subject updated successfully', 'success');
            } else {
                await db.subjects.add({
                    id: generateId(),
                    ...subjectData,
                    createdAt: new Date(),
                    updatedAt: new Date(),
                });
                showToast('Subject created successfully', 'success');
            }

            setIsModalOpen(false);
            setFormData(initialFormData);
        } catch (error) {
            showToast('Error saving subject', 'error');
            console.error(error);
        }
    };

    const handleDelete = async () => {
        if (!deletingSubject) return;

        try {
            await db.subjects.delete(deletingSubject.id);
            showToast('Subject deleted successfully', 'success');
        } catch (error) {
            showToast('Error deleting subject', 'error');
        }
    };

    const addTool = () => {
        if (newTool.trim() && !formData.requiredTools.includes(newTool.trim())) {
            setFormData({
                ...formData,
                requiredTools: [...formData.requiredTools, newTool.trim()],
            });
            setNewTool('');
        }
    };

    const removeTool = (tool: string) => {
        setFormData({
            ...formData,
            requiredTools: formData.requiredTools.filter(t => t !== tool),
        });
    };

    const filteredSubjects = subjects?.filter(subject => {
        const matchesSearch =
            subject.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            subject.code.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesType = !filterType || subject.type === filterType;
        const matchesYear = !filterYear || subject.year === parseInt(filterYear);
        return matchesSearch && matchesType && matchesYear;
    });

    const getDepartmentName = (deptId: string | null) => {
        if (!deptId) return 'Core (All Depts)';
        return departments?.find(d => d.id === deptId)?.code || 'Unknown';
    };

    const getTypeBadge = (type: SubjectType) => {
        switch (type) {
            case 'theory_only':
                return <span className="badge-blue">Theory Only</span>;
            case 'practical_only':
                return <span className="badge-green">Practical Only</span>;
            case 'theory_and_practical':
                return <span className="badge-purple">Theory + Practical</span>;
        }
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Subjects</h1>
                    <p className="text-gray-600">{subjects?.length || 0} subjects configured</p>
                </div>
                <button onClick={openCreateModal} className="btn-primary">
                    <Plus className="w-4 h-4" />
                    Add Subject
                </button>
            </div>

            {/* Filters */}
            <div className="card">
                <div className="flex flex-wrap gap-4">
                    <div className="flex-1 min-w-[200px]">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <input
                                type="text"
                                className="form-input pl-10"
                                placeholder="Search by name or code..."
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>
                    <select
                        className="form-select w-auto"
                        value={filterType}
                        onChange={e => setFilterType(e.target.value)}
                    >
                        <option value="">All Types</option>
                        <option value="theory_only">Theory Only</option>
                        <option value="practical_only">Practical Only</option>
                        <option value="theory_and_practical">Theory + Practical</option>
                    </select>
                    <select
                        className="form-select w-auto"
                        value={filterYear}
                        onChange={e => setFilterYear(e.target.value)}
                    >
                        <option value="">All Years</option>
                        <option value="2">2nd Year</option>
                        <option value="3">3rd Year</option>
                        <option value="4">Final Year</option>
                    </select>
                </div>
            </div>

            {/* Subjects Grid */}
            {filteredSubjects?.length === 0 ? (
                <div className="card text-center py-12">
                    <BookOpen className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                        {subjects?.length === 0 ? 'No subjects yet' : 'No subjects match your filters'}
                    </h3>
                    <p className="text-gray-500 mb-4">Add subjects to configure your timetable</p>
                    {subjects?.length === 0 && (
                        <button onClick={openCreateModal} className="btn-primary">
                            <Plus className="w-4 h-4" />
                            Add Subject
                        </button>
                    )}
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredSubjects?.map(subject => (
                        <div key={subject.id} className="card hover:shadow-md transition-shadow">
                            <div className="flex items-start justify-between mb-3">
                                <div className="flex items-center gap-2">
                                    {getTypeBadge(subject.type)}
                                    {subject.isCore && <span className="badge-yellow">Core</span>}
                                </div>
                                <div className="flex gap-1">
                                    <button
                                        onClick={() => openEditModal(subject)}
                                        className="p-2 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                                    >
                                        <Edit2 className="w-4 h-4" />
                                    </button>
                                    <button
                                        onClick={() => {
                                            setDeletingSubject(subject);
                                            setIsDeleteDialogOpen(true);
                                        }}
                                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>

                            <h3 className="text-lg font-semibold text-gray-900 mb-1">{subject.name}</h3>
                            <p className="text-sm text-gray-500 mb-3">
                                {subject.code} • {getDepartmentName(subject.departmentId)}
                            </p>

                            <div className="grid grid-cols-2 gap-2 text-sm">
                                <div className="bg-gray-50 rounded-lg p-2">
                                    <span className="text-gray-500">Credits:</span>
                                    <span className="font-medium ml-1">{subject.credits}</span>
                                </div>
                                <div className="bg-gray-50 rounded-lg p-2">
                                    <span className="text-gray-500">Year:</span>
                                    <span className="font-medium ml-1">{subject.year === 4 ? 'Final' : `${subject.year}nd`}</span>
                                </div>
                                {subject.theoryHoursPerWeek > 0 && (
                                    <div className="bg-blue-50 rounded-lg p-2">
                                        <span className="text-blue-600">Theory:</span>
                                        <span className="font-medium ml-1">{subject.theoryHoursPerWeek}h/week</span>
                                    </div>
                                )}
                                {subject.practicalHoursPerWeek > 0 && (
                                    <div className="bg-green-50 rounded-lg p-2">
                                        <span className="text-green-600">Practical:</span>
                                        <span className="font-medium ml-1">{subject.practicalHoursPerWeek}h/week</span>
                                    </div>
                                )}
                            </div>

                            {subject.requiredTools.length > 0 && (
                                <div className="mt-3 flex flex-wrap gap-1">
                                    {subject.requiredTools.slice(0, 3).map(tool => (
                                        <span key={tool} className="badge-gray text-xs">{tool}</span>
                                    ))}
                                    {subject.requiredTools.length > 3 && (
                                        <span className="badge-gray text-xs">+{subject.requiredTools.length - 3}</span>
                                    )}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}

            {/* Create/Edit Modal */}
            <Modal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title={editingSubject ? 'Edit Subject' : 'Add Subject'}
                size="lg"
            >
                <form onSubmit={handleSubmit}>
                    <div className="px-6 py-4 space-y-4 max-h-[60vh] overflow-y-auto">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="form-group">
                                <label className="form-label">Subject Name *</label>
                                <input
                                    type="text"
                                    className="form-input"
                                    value={formData.name}
                                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                                    placeholder="e.g., Data Structures"
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-label">Subject Code *</label>
                                <input
                                    type="text"
                                    className="form-input"
                                    value={formData.code}
                                    onChange={e => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                                    placeholder="e.g., CS301"
                                    required
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="form-group">
                                <label className="form-label">Department</label>
                                <select
                                    className="form-select"
                                    value={formData.departmentId || ''}
                                    onChange={e => setFormData({ ...formData, departmentId: e.target.value || null })}
                                >
                                    <option value="">Core (All Departments)</option>
                                    {departments?.map(dept => (
                                        <option key={dept.id} value={dept.id}>{dept.name}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="form-group">
                                <label className="form-label">Subject Type *</label>
                                <select
                                    className="form-select"
                                    value={formData.type}
                                    onChange={e => setFormData({ ...formData, type: e.target.value as SubjectType })}
                                    required
                                >
                                    <option value="theory_and_practical">Theory + Practical</option>
                                    <option value="theory_only">Theory Only</option>
                                    <option value="practical_only">Practical Only</option>
                                </select>
                            </div>
                        </div>

                        <div className="grid grid-cols-3 gap-4">
                            <div className="form-group">
                                <label className="form-label">Year *</label>
                                <select
                                    className="form-select"
                                    value={formData.year}
                                    onChange={e => setFormData({ ...formData, year: parseInt(e.target.value) })}
                                    required
                                >
                                    <option value={2}>2nd Year</option>
                                    <option value={3}>3rd Year</option>
                                    <option value={4}>Final Year</option>
                                </select>
                            </div>

                            <div className="form-group">
                                <label className="form-label">Semester *</label>
                                <input
                                    type="number"
                                    className="form-input"
                                    value={formData.semester}
                                    onChange={e => setFormData({ ...formData, semester: parseInt(e.target.value) || 1 })}
                                    min={1}
                                    max={8}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-label">Credits *</label>
                                <input
                                    type="number"
                                    className="form-input"
                                    value={formData.credits}
                                    onChange={e => setFormData({ ...formData, credits: parseInt(e.target.value) || 1 })}
                                    min={1}
                                    max={6}
                                    required
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            {formData.type !== 'practical_only' && (
                                <div className="form-group">
                                    <label className="form-label">Theory Hours/Week *</label>
                                    <input
                                        type="number"
                                        className="form-input"
                                        value={formData.theoryHoursPerWeek}
                                        onChange={e => setFormData({ ...formData, theoryHoursPerWeek: parseInt(e.target.value) || 0 })}
                                        min={0}
                                        max={10}
                                        required
                                    />
                                </div>
                            )}

                            {formData.type !== 'theory_only' && (
                                <div className="form-group">
                                    <label className="form-label">Practical Hours/Week *</label>
                                    <input
                                        type="number"
                                        className="form-input"
                                        value={formData.practicalHoursPerWeek}
                                        onChange={e => setFormData({ ...formData, practicalHoursPerWeek: parseInt(e.target.value) || 0 })}
                                        min={0}
                                        max={10}
                                        step={2}
                                        required
                                    />
                                    <p className="text-xs text-gray-500 mt-1">Should be in multiples of 2 (practical sessions are 2 hours)</p>
                                </div>
                            )}
                        </div>

                        <div className="flex items-center gap-6">
                            <div className="flex items-center gap-3">
                                <input
                                    type="checkbox"
                                    id="isCore"
                                    className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                                    checked={formData.isCore}
                                    onChange={e => setFormData({ ...formData, isCore: e.target.checked })}
                                />
                                <label htmlFor="isCore" className="text-sm text-gray-700">
                                    Core Subject (same for all departments)
                                </label>
                            </div>
                        </div>

                        {!formData.isCore && (
                            <div className="form-group">
                                <label className="form-label">Enrolled Students (for optional subjects)</label>
                                <input
                                    type="number"
                                    className="form-input"
                                    value={formData.enrolledCount || ''}
                                    onChange={e => setFormData({ ...formData, enrolledCount: parseInt(e.target.value) || null })}
                                    placeholder="Leave empty if all students take this subject"
                                    min={1}
                                />
                            </div>
                        )}

                        {formData.type !== 'theory_only' && (
                            <>
                                <div className="flex items-center gap-3">
                                    <input
                                        type="checkbox"
                                        id="requiresLab"
                                        className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                                        checked={formData.requiresLab}
                                        onChange={e => setFormData({ ...formData, requiresLab: e.target.checked })}
                                    />
                                    <label htmlFor="requiresLab" className="text-sm text-gray-700">
                                        Requires Computer Lab
                                    </label>
                                </div>

                                {formData.requiresLab && (
                                    <>
                                        <div className="form-group">
                                            <label className="form-label">Required PCs</label>
                                            <input
                                                type="number"
                                                className="form-input"
                                                value={formData.requiredPcCount || ''}
                                                onChange={e => setFormData({ ...formData, requiredPcCount: parseInt(e.target.value) || null })}
                                                placeholder="Number of PCs needed"
                                                min={1}
                                            />
                                        </div>

                                        <div className="form-group">
                                            <label className="form-label">Required Tools/Software</label>
                                            <div className="flex gap-2">
                                                <input
                                                    type="text"
                                                    className="form-input flex-1"
                                                    value={newTool}
                                                    onChange={e => setNewTool(e.target.value)}
                                                    placeholder="e.g., Visual Studio, MATLAB"
                                                    onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addTool())}
                                                />
                                                <button type="button" onClick={addTool} className="btn-secondary">
                                                    Add
                                                </button>
                                            </div>
                                            {formData.requiredTools.length > 0 && (
                                                <div className="flex flex-wrap gap-2 mt-2">
                                                    {formData.requiredTools.map(tool => (
                                                        <span key={tool} className="badge-blue flex items-center gap-1">
                                                            {tool}
                                                            <button type="button" onClick={() => removeTool(tool)}>
                                                                <X className="w-3 h-3" />
                                                            </button>
                                                        </span>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </>
                                )}
                            </>
                        )}
                    </div>

                    <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
                        <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary">
                            Cancel
                        </button>
                        <button type="submit" className="btn-primary">
                            {editingSubject ? 'Update' : 'Create'} Subject
                        </button>
                    </div>
                </form>
            </Modal>

            {/* Delete Confirmation Dialog */}
            <ConfirmDialog
                isOpen={isDeleteDialogOpen}
                onClose={() => setIsDeleteDialogOpen(false)}
                onConfirm={handleDelete}
                title="Delete Subject"
                message={`Are you sure you want to delete "${deletingSubject?.name}"?`}
                confirmText="Delete"
                variant="danger"
            />
        </div>
    );
}
