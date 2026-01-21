import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, generateId } from '@/db/database';
import type { Classroom, ClassroomFormData } from '@/types';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toaster';
import { Plus, Edit2, Trash2, DoorOpen, Users, Monitor } from 'lucide-react';

const initialFormData: ClassroomFormData = {
    name: '',
    floorNumber: 1,
    departmentId: null,
    seatingCapacity: 60,
    hasProjector: true,
};

export default function Classrooms() {
    const classrooms = useLiveQuery(() => db.classrooms.toArray());
    const departments = useLiveQuery(() => db.departments.toArray());
    const { showToast } = useToast();

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [editingClassroom, setEditingClassroom] = useState<Classroom | null>(null);
    const [deletingClassroom, setDeletingClassroom] = useState<Classroom | null>(null);
    const [formData, setFormData] = useState<ClassroomFormData>(initialFormData);

    const openCreateModal = () => {
        setEditingClassroom(null);
        setFormData(initialFormData);
        setIsModalOpen(true);
    };

    const openEditModal = (classroom: Classroom) => {
        setEditingClassroom(classroom);
        setFormData({
            name: classroom.name,
            floorNumber: classroom.floorNumber,
            departmentId: classroom.departmentId,
            seatingCapacity: classroom.seatingCapacity,
            hasProjector: classroom.hasProjector,
        });
        setIsModalOpen(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        try {
            if (editingClassroom) {
                await db.classrooms.update(editingClassroom.id, {
                    ...formData,
                    updatedAt: new Date(),
                });
                showToast('Classroom updated successfully', 'success');
            } else {
                await db.classrooms.add({
                    id: generateId(),
                    ...formData,
                    createdAt: new Date(),
                    updatedAt: new Date(),
                });
                showToast('Classroom created successfully', 'success');
            }

            setIsModalOpen(false);
            setFormData(initialFormData);
        } catch (error) {
            showToast('Error saving classroom', 'error');
            console.error(error);
        }
    };

    const handleDelete = async () => {
        if (!deletingClassroom) return;

        try {
            // Check for timetable slots using this classroom
            const slotsCount = await db.timetableSlots.where('classroomId').equals(deletingClassroom.id).count();
            if (slotsCount > 0) {
                showToast('Cannot delete classroom with scheduled classes', 'error');
                return;
            }

            await db.classrooms.delete(deletingClassroom.id);
            showToast('Classroom deleted successfully', 'success');
        } catch (error) {
            showToast('Error deleting classroom', 'error');
        }
    };

    const getDepartmentName = (deptId: string | null) => {
        if (!deptId) return 'Shared';
        return departments?.find(d => d.id === deptId)?.code || 'Unknown';
    };

    const totalCapacity = classrooms?.reduce((sum, c) => sum + c.seatingCapacity, 0) || 0;

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Classrooms</h1>
                    <p className="text-gray-600">
                        {classrooms?.length || 0} classrooms • Total capacity: {totalCapacity} seats
                    </p>
                </div>
                <button onClick={openCreateModal} className="btn-primary">
                    <Plus className="w-4 h-4" />
                    Add Classroom
                </button>
            </div>

            {/* Classrooms Grid */}
            {classrooms?.length === 0 ? (
                <div className="card text-center py-12">
                    <DoorOpen className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No classrooms yet</h3>
                    <p className="text-gray-500 mb-4">Add classrooms to schedule theory lectures</p>
                    <button onClick={openCreateModal} className="btn-primary">
                        <Plus className="w-4 h-4" />
                        Add Classroom
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {classrooms?.map(classroom => (
                        <div key={classroom.id} className="card hover:shadow-md transition-shadow">
                            <div className="flex items-start justify-between mb-4">
                                <div className="w-12 h-12 rounded-xl bg-orange-100 flex items-center justify-center">
                                    <DoorOpen className="w-6 h-6 text-orange-600" />
                                </div>
                                <div className="flex gap-1">
                                    <button
                                        onClick={() => openEditModal(classroom)}
                                        className="p-2 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                                    >
                                        <Edit2 className="w-4 h-4" />
                                    </button>
                                    <button
                                        onClick={() => {
                                            setDeletingClassroom(classroom);
                                            setIsDeleteDialogOpen(true);
                                        }}
                                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>

                            <h3 className="text-lg font-semibold text-gray-900 mb-2">{classroom.name}</h3>

                            <div className="space-y-2 text-sm">
                                <div className="flex items-center justify-between">
                                    <span className="text-gray-500">Floor</span>
                                    <span className="badge-blue">Floor {classroom.floorNumber}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-gray-500">Department</span>
                                    <span className="font-medium">{getDepartmentName(classroom.departmentId)}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-gray-500 flex items-center gap-1">
                                        <Users className="w-4 h-4" /> Capacity
                                    </span>
                                    <span className="font-medium">{classroom.seatingCapacity} seats</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-gray-500 flex items-center gap-1">
                                        <Monitor className="w-4 h-4" /> Projector
                                    </span>
                                    <span className={classroom.hasProjector ? 'text-green-600' : 'text-gray-400'}>
                                        {classroom.hasProjector ? '✓ Available' : '✗ None'}
                                    </span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Create/Edit Modal */}
            <Modal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title={editingClassroom ? 'Edit Classroom' : 'Add Classroom'}
            >
                <form onSubmit={handleSubmit}>
                    <div className="px-6 py-4 space-y-4">
                        <div className="form-group">
                            <label className="form-label">Classroom Name/Number *</label>
                            <input
                                type="text"
                                className="form-input"
                                value={formData.name}
                                onChange={e => setFormData({ ...formData, name: e.target.value })}
                                placeholder="e.g., Room 101, Lecture Hall A"
                                required
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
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

                            <div className="form-group">
                                <label className="form-label">Seating Capacity *</label>
                                <input
                                    type="number"
                                    className="form-input"
                                    value={formData.seatingCapacity}
                                    onChange={e => setFormData({ ...formData, seatingCapacity: parseInt(e.target.value) || 30 })}
                                    min={10}
                                    max={500}
                                    required
                                />
                            </div>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Department (optional)</label>
                            <select
                                className="form-select"
                                value={formData.departmentId || ''}
                                onChange={e => setFormData({ ...formData, departmentId: e.target.value || null })}
                            >
                                <option value="">Shared (All Departments)</option>
                                {departments?.map(dept => (
                                    <option key={dept.id} value={dept.id}>{dept.name}</option>
                                ))}
                            </select>
                            <p className="text-xs text-gray-500 mt-1">Leave empty if classroom can be used by any department</p>
                        </div>

                        <div className="flex items-center gap-3">
                            <input
                                type="checkbox"
                                id="hasProjector"
                                className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                                checked={formData.hasProjector}
                                onChange={e => setFormData({ ...formData, hasProjector: e.target.checked })}
                            />
                            <label htmlFor="hasProjector" className="text-sm text-gray-700">
                                Has Projector
                            </label>
                        </div>
                    </div>

                    <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
                        <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary">
                            Cancel
                        </button>
                        <button type="submit" className="btn-primary">
                            {editingClassroom ? 'Update' : 'Create'} Classroom
                        </button>
                    </div>
                </form>
            </Modal>

            {/* Delete Confirmation Dialog */}
            <ConfirmDialog
                isOpen={isDeleteDialogOpen}
                onClose={() => setIsDeleteDialogOpen(false)}
                onConfirm={handleDelete}
                title="Delete Classroom"
                message={`Are you sure you want to delete "${deletingClassroom?.name}"?`}
                confirmText="Delete"
                variant="danger"
            />
        </div>
    );
}
