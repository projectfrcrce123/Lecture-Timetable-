import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, generateId } from '@/db/database';
import type { Department, DepartmentFormData } from '@/types';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toaster';
import { Plus, Edit2, Trash2, Building2 } from 'lucide-react';

const initialFormData: DepartmentFormData = {
    name: '',
    code: '',
    floorNumber: 1,
    isHumanitarian: false,
};

export default function Departments() {
    const departments = useLiveQuery(() => db.departments.toArray());
    const { showToast } = useToast();

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [editingDepartment, setEditingDepartment] = useState<Department | null>(null);
    const [deletingDepartment, setDeletingDepartment] = useState<Department | null>(null);
    const [formData, setFormData] = useState<DepartmentFormData>(initialFormData);

    const openCreateModal = () => {
        setEditingDepartment(null);
        setFormData(initialFormData);
        setIsModalOpen(true);
    };

    const openEditModal = (dept: Department) => {
        setEditingDepartment(dept);
        setFormData({
            name: dept.name,
            code: dept.code,
            floorNumber: dept.floorNumber,
            isHumanitarian: dept.isHumanitarian,
        });
        setIsModalOpen(true);
    };

    const openDeleteDialog = (dept: Department) => {
        setDeletingDepartment(dept);
        setIsDeleteDialogOpen(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        try {
            if (editingDepartment) {
                await db.departments.update(editingDepartment.id, {
                    ...formData,
                    updatedAt: new Date(),
                });
                showToast('Department updated successfully', 'success');
            } else {
                await db.departments.add({
                    id: generateId(),
                    ...formData,
                    createdAt: new Date(),
                    updatedAt: new Date(),
                });
                showToast('Department created successfully', 'success');
            }

            setIsModalOpen(false);
            setFormData(initialFormData);
        } catch (error) {
            showToast('Error saving department', 'error');
            console.error(error);
        }
    };

    const handleDelete = async () => {
        if (!deletingDepartment) return;

        try {
            // Check for related data
            const studentCount = await db.students.where('departmentId').equals(deletingDepartment.id).count();
            const subjectCount = await db.subjects.where('departmentId').equals(deletingDepartment.id).count();

            if (studentCount > 0 || subjectCount > 0) {
                showToast('Cannot delete department with associated students or subjects', 'error');
                return;
            }

            await db.departments.delete(deletingDepartment.id);
            showToast('Department deleted successfully', 'success');
        } catch (error) {
            showToast('Error deleting department', 'error');
            console.error(error);
        }
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Departments</h1>
                    <p className="text-gray-600">Manage departments and their floor assignments</p>
                </div>
                <button onClick={openCreateModal} className="btn-primary">
                    <Plus className="w-4 h-4" />
                    Add Department
                </button>
            </div>

            {/* Departments Grid */}
            {departments?.length === 0 ? (
                <div className="card text-center py-12">
                    <Building2 className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No departments yet</h3>
                    <p className="text-gray-500 mb-4">Create your first department to get started</p>
                    <button onClick={openCreateModal} className="btn-primary">
                        <Plus className="w-4 h-4" />
                        Add Department
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {departments?.map(dept => (
                        <div key={dept.id} className="card hover:shadow-md transition-shadow">
                            <div className="flex items-start justify-between mb-4">
                                <div className="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center">
                                    <Building2 className="w-6 h-6 text-primary-600" />
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => openEditModal(dept)}
                                        className="p-2 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                                    >
                                        <Edit2 className="w-4 h-4" />
                                    </button>
                                    <button
                                        onClick={() => openDeleteDialog(dept)}
                                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>

                            <h3 className="text-lg font-semibold text-gray-900 mb-1">{dept.name}</h3>
                            <p className="text-sm text-gray-500 mb-4">Code: {dept.code}</p>

                            <div className="flex items-center gap-4 text-sm">
                                <span className="badge-blue">Floor {dept.floorNumber}</span>
                                {dept.isHumanitarian && <span className="badge-purple">Humanitarian</span>}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Create/Edit Modal */}
            <Modal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title={editingDepartment ? 'Edit Department' : 'Add Department'}
            >
                <form onSubmit={handleSubmit}>
                    <div className="px-6 py-4 space-y-4">
                        <div className="form-group">
                            <label className="form-label">Department Name *</label>
                            <input
                                type="text"
                                className="form-input"
                                value={formData.name}
                                onChange={e => setFormData({ ...formData, name: e.target.value })}
                                placeholder="e.g., Computer Science & Engineering"
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label">Department Code *</label>
                            <input
                                type="text"
                                className="form-input"
                                value={formData.code}
                                onChange={e => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                                placeholder="e.g., CSE"
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label">Floor Number *</label>
                            <input
                                type="number"
                                className="form-input"
                                value={formData.floorNumber}
                                onChange={e => setFormData({ ...formData, floorNumber: parseInt(e.target.value) || 1 })}
                                min={1}
                                max={10}
                                required
                            />
                        </div>

                        <div className="flex items-center gap-3">
                            <input
                                type="checkbox"
                                id="isHumanitarian"
                                className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                                checked={formData.isHumanitarian}
                                onChange={e => setFormData({ ...formData, isHumanitarian: e.target.checked })}
                            />
                            <label htmlFor="isHumanitarian" className="text-sm text-gray-700">
                                Humanitarian Science (no year divisions)
                            </label>
                        </div>
                    </div>

                    <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
                        <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary">
                            Cancel
                        </button>
                        <button type="submit" className="btn-primary">
                            {editingDepartment ? 'Update' : 'Create'} Department
                        </button>
                    </div>
                </form>
            </Modal>

            {/* Delete Confirmation Dialog */}
            <ConfirmDialog
                isOpen={isDeleteDialogOpen}
                onClose={() => setIsDeleteDialogOpen(false)}
                onConfirm={handleDelete}
                title="Delete Department"
                message={`Are you sure you want to delete "${deletingDepartment?.name}"? This action cannot be undone.`}
                confirmText="Delete"
                variant="danger"
            />
        </div>
    );
}
