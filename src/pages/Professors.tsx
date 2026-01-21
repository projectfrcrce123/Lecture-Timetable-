import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, generateId } from '@/db/database';
import type { Professor, ProfessorFormData, CourseAssignment } from '@/types';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toaster';
import { Plus, Edit2, Trash2, GraduationCap, Search, BookOpen, Link2 } from 'lucide-react';

const initialFormData: ProfessorFormData = {
    name: '',
    email: '',
    phone: '',
    departmentId: '',
};

export default function Professors() {
    const professors = useLiveQuery(() => db.professors.toArray());
    const departments = useLiveQuery(() => db.departments.toArray());
    const subjects = useLiveQuery(() => db.subjects.toArray());
    const courseAssignments = useLiveQuery(() => db.courseAssignments.toArray());
    const { showToast } = useToast();

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [editingProfessor, setEditingProfessor] = useState<Professor | null>(null);
    const [deletingProfessor, setDeletingProfessor] = useState<Professor | null>(null);
    const [assigningProfessor, setAssigningProfessor] = useState<Professor | null>(null);
    const [formData, setFormData] = useState<ProfessorFormData>(initialFormData);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterDepartment, setFilterDepartment] = useState('');

    // Course assignment form state
    const [selectedSubjectId, setSelectedSubjectId] = useState('');
    const [selectedSection, setSelectedSection] = useState('A');

    const openCreateModal = () => {
        setEditingProfessor(null);
        setFormData(initialFormData);
        setIsModalOpen(true);
    };

    const openEditModal = (professor: Professor) => {
        setEditingProfessor(professor);
        setFormData({
            name: professor.name,
            email: professor.email,
            phone: professor.phone,
            departmentId: professor.departmentId,
        });
        setIsModalOpen(true);
    };

    const openAssignModal = (professor: Professor) => {
        setAssigningProfessor(professor);
        setSelectedSubjectId('');
        setSelectedSection('A');
        setIsAssignModalOpen(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.departmentId) {
            showToast('Please select a department', 'warning');
            return;
        }

        try {
            if (editingProfessor) {
                await db.professors.update(editingProfessor.id, {
                    ...formData,
                    updatedAt: new Date(),
                });
                showToast('Professor updated successfully', 'success');
            } else {
                await db.professors.add({
                    id: generateId(),
                    ...formData,
                    createdAt: new Date(),
                    updatedAt: new Date(),
                });
                showToast('Professor added successfully', 'success');
            }

            setIsModalOpen(false);
            setFormData(initialFormData);
        } catch (error) {
            showToast('Error saving professor', 'error');
            console.error(error);
        }
    };

    const handleAssignCourse = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!assigningProfessor || !selectedSubjectId) return;

        // Check if already assigned
        const existing = courseAssignments?.find(
            ca => ca.professorId === assigningProfessor.id &&
                ca.subjectId === selectedSubjectId &&
                ca.section === selectedSection
        );

        if (existing) {
            showToast('This professor is already assigned to this subject and section', 'warning');
            return;
        }

        try {
            await db.courseAssignments.add({
                id: generateId(),
                professorId: assigningProfessor.id,
                subjectId: selectedSubjectId,
                section: selectedSection,
                createdAt: new Date(),
            });
            showToast('Course assigned successfully', 'success');
            setIsAssignModalOpen(false);
        } catch (error) {
            showToast('Error assigning course', 'error');
        }
    };

    const handleRemoveAssignment = async (assignmentId: string) => {
        try {
            await db.courseAssignments.delete(assignmentId);
            showToast('Assignment removed', 'success');
        } catch (error) {
            showToast('Error removing assignment', 'error');
        }
    };

    const handleDelete = async () => {
        if (!deletingProfessor) return;

        try {
            // Delete course assignments first
            await db.courseAssignments.where('professorId').equals(deletingProfessor.id).delete();
            await db.professors.delete(deletingProfessor.id);
            showToast('Professor deleted successfully', 'success');
        } catch (error) {
            showToast('Error deleting professor', 'error');
        }
    };

    const filteredProfessors = professors?.filter(prof => {
        const matchesSearch =
            prof.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            prof.email.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesDepartment = !filterDepartment || prof.departmentId === filterDepartment;
        return matchesSearch && matchesDepartment;
    });

    const getDepartmentName = (deptId: string) => {
        return departments?.find(d => d.id === deptId)?.code || 'Unknown';
    };

    const getSubjectName = (subjectId: string) => {
        return subjects?.find(s => s.id === subjectId)?.name || 'Unknown';
    };

    const getSubjectCode = (subjectId: string) => {
        return subjects?.find(s => s.id === subjectId)?.code || '';
    };

    const getProfessorAssignments = (professorId: string) => {
        return courseAssignments?.filter(ca => ca.professorId === professorId) || [];
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Professors</h1>
                    <p className="text-gray-600">{professors?.length || 0} professors registered</p>
                </div>
                <button onClick={openCreateModal} className="btn-primary">
                    <Plus className="w-4 h-4" />
                    Add Professor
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
                                placeholder="Search by name or email..."
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>
                    <select
                        className="form-select w-auto"
                        value={filterDepartment}
                        onChange={e => setFilterDepartment(e.target.value)}
                    >
                        <option value="">All Departments</option>
                        {departments?.map(dept => (
                            <option key={dept.id} value={dept.id}>{dept.code}</option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Professors Grid */}
            {filteredProfessors?.length === 0 ? (
                <div className="card text-center py-12">
                    <GraduationCap className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                        {professors?.length === 0 ? 'No professors yet' : 'No professors match your search'}
                    </h3>
                    <p className="text-gray-500 mb-4">Add professors to assign courses</p>
                    {professors?.length === 0 && (
                        <button onClick={openCreateModal} className="btn-primary">
                            <Plus className="w-4 h-4" />
                            Add Professor
                        </button>
                    )}
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredProfessors?.map(professor => {
                        const assignments = getProfessorAssignments(professor.id);
                        return (
                            <div key={professor.id} className="card hover:shadow-md transition-shadow">
                                <div className="flex items-start justify-between mb-4">
                                    <div className="w-12 h-12 rounded-full bg-indigo-100 flex items-center justify-center">
                                        <span className="text-indigo-600 font-bold text-lg">
                                            {professor.name.charAt(0).toUpperCase()}
                                        </span>
                                    </div>
                                    <div className="flex gap-1">
                                        <button
                                            onClick={() => openAssignModal(professor)}
                                            className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                                            title="Assign Course"
                                        >
                                            <Link2 className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={() => openEditModal(professor)}
                                            className="p-2 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                                        >
                                            <Edit2 className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={() => {
                                                setDeletingProfessor(professor);
                                                setIsDeleteDialogOpen(true);
                                            }}
                                            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>

                                <h3 className="text-lg font-semibold text-gray-900">{professor.name}</h3>
                                <p className="text-sm text-gray-500 mb-1">{professor.email}</p>
                                <p className="text-sm text-gray-500 mb-3">{professor.phone}</p>
                                <span className="badge-blue">{getDepartmentName(professor.departmentId)}</span>

                                {assignments.length > 0 && (
                                    <div className="mt-4 pt-4 border-t border-gray-100">
                                        <p className="text-xs text-gray-500 mb-2 flex items-center gap-1">
                                            <BookOpen className="w-3 h-3" /> Assigned Courses ({assignments.length})
                                        </p>
                                        <div className="space-y-1">
                                            {assignments.slice(0, 3).map(assignment => (
                                                <div key={assignment.id} className="flex items-center justify-between text-xs bg-gray-50 rounded px-2 py-1">
                                                    <span>
                                                        {getSubjectCode(assignment.subjectId)} - Sec {assignment.section}
                                                    </span>
                                                    <button
                                                        onClick={() => handleRemoveAssignment(assignment.id)}
                                                        className="text-gray-400 hover:text-red-500"
                                                    >
                                                        <Trash2 className="w-3 h-3" />
                                                    </button>
                                                </div>
                                            ))}
                                            {assignments.length > 3 && (
                                                <p className="text-xs text-gray-400">+{assignments.length - 3} more</p>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Create/Edit Modal */}
            <Modal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title={editingProfessor ? 'Edit Professor' : 'Add Professor'}
            >
                <form onSubmit={handleSubmit}>
                    <div className="px-6 py-4 space-y-4">
                        <div className="form-group">
                            <label className="form-label">Full Name *</label>
                            <input
                                type="text"
                                className="form-input"
                                value={formData.name}
                                onChange={e => setFormData({ ...formData, name: e.target.value })}
                                placeholder="e.g., Dr. John Smith"
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label">Email *</label>
                            <input
                                type="email"
                                className="form-input"
                                value={formData.email}
                                onChange={e => setFormData({ ...formData, email: e.target.value })}
                                placeholder="e.g., john.smith@college.edu"
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label">Phone *</label>
                            <input
                                type="tel"
                                className="form-input"
                                value={formData.phone}
                                onChange={e => setFormData({ ...formData, phone: e.target.value })}
                                placeholder="e.g., +91 9876543210"
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label">Department *</label>
                            <select
                                className="form-select"
                                value={formData.departmentId}
                                onChange={e => setFormData({ ...formData, departmentId: e.target.value })}
                                required
                            >
                                <option value="">Select Department</option>
                                {departments?.map(dept => (
                                    <option key={dept.id} value={dept.id}>{dept.name}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
                        <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary">
                            Cancel
                        </button>
                        <button type="submit" className="btn-primary">
                            {editingProfessor ? 'Update' : 'Add'} Professor
                        </button>
                    </div>
                </form>
            </Modal>

            {/* Assign Course Modal */}
            <Modal
                isOpen={isAssignModalOpen}
                onClose={() => setIsAssignModalOpen(false)}
                title={`Assign Course to ${assigningProfessor?.name}`}
            >
                <form onSubmit={handleAssignCourse}>
                    <div className="px-6 py-4 space-y-4">
                        <div className="form-group">
                            <label className="form-label">Subject *</label>
                            <select
                                className="form-select"
                                value={selectedSubjectId}
                                onChange={e => setSelectedSubjectId(e.target.value)}
                                required
                            >
                                <option value="">Select Subject</option>
                                {subjects?.map(subject => (
                                    <option key={subject.id} value={subject.id}>
                                        {subject.code} - {subject.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Section *</label>
                            <select
                                className="form-select"
                                value={selectedSection}
                                onChange={e => setSelectedSection(e.target.value)}
                                required
                            >
                                {['A', 'B', 'C', 'D', 'E'].map(sec => (
                                    <option key={sec} value={sec}>Section {sec}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
                        <button type="button" onClick={() => setIsAssignModalOpen(false)} className="btn-secondary">
                            Cancel
                        </button>
                        <button type="submit" className="btn-primary">
                            Assign Course
                        </button>
                    </div>
                </form>
            </Modal>

            {/* Delete Confirmation Dialog */}
            <ConfirmDialog
                isOpen={isDeleteDialogOpen}
                onClose={() => setIsDeleteDialogOpen(false)}
                onConfirm={handleDelete}
                title="Delete Professor"
                message={`Are you sure you want to delete "${deletingProfessor?.name}"? All course assignments will also be removed.`}
                confirmText="Delete"
                variant="danger"
            />
        </div>
    );
}
