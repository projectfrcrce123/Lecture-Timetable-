import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, generateId } from '@/db/database';
import type { Lab, LabTool, LabFormData } from '@/types';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toaster';
import { Plus, Edit2, Trash2, FlaskConical, Monitor, X, Wrench } from 'lucide-react';

const initialFormData: LabFormData = {
    name: '',
    floorNumber: 1,
    departmentId: '',
    pcCount: 30,
    seatingCapacity: 30,
    tools: [],
};

export default function Labs() {
    const labs = useLiveQuery(() => db.labs.toArray());
    const labTools = useLiveQuery(() => db.labTools.toArray());
    const departments = useLiveQuery(() => db.departments.toArray());
    const { showToast } = useToast();

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [editingLab, setEditingLab] = useState<Lab | null>(null);
    const [deletingLab, setDeletingLab] = useState<Lab | null>(null);
    const [formData, setFormData] = useState<LabFormData>(initialFormData);
    const [newToolName, setNewToolName] = useState('');
    const [newToolVersion, setNewToolVersion] = useState('');

    const openCreateModal = () => {
        setEditingLab(null);
        setFormData(initialFormData);
        setIsModalOpen(true);
    };

    const openEditModal = async (lab: Lab) => {
        setEditingLab(lab);
        const tools = await db.labTools.where('labId').equals(lab.id).toArray();
        setFormData({
            name: lab.name,
            floorNumber: lab.floorNumber,
            departmentId: lab.departmentId,
            pcCount: lab.pcCount,
            seatingCapacity: lab.seatingCapacity,
            tools: tools.map(t => ({ name: t.toolName, version: t.version || '' })),
        });
        setIsModalOpen(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.departmentId) {
            showToast('Please select a department', 'warning');
            return;
        }

        try {
            if (editingLab) {
                await db.labs.update(editingLab.id, {
                    name: formData.name,
                    floorNumber: formData.floorNumber,
                    departmentId: formData.departmentId,
                    pcCount: formData.pcCount,
                    seatingCapacity: formData.seatingCapacity,
                    updatedAt: new Date(),
                });

                // Update tools
                await db.labTools.where('labId').equals(editingLab.id).delete();
                for (const tool of formData.tools) {
                    await db.labTools.add({
                        id: generateId(),
                        labId: editingLab.id,
                        toolName: tool.name,
                        version: tool.version || null,
                        createdAt: new Date(),
                    });
                }

                showToast('Lab updated successfully', 'success');
            } else {
                const labId = generateId();
                await db.labs.add({
                    id: labId,
                    name: formData.name,
                    floorNumber: formData.floorNumber,
                    departmentId: formData.departmentId,
                    pcCount: formData.pcCount,
                    seatingCapacity: formData.seatingCapacity,
                    createdAt: new Date(),
                    updatedAt: new Date(),
                });

                // Add tools
                for (const tool of formData.tools) {
                    await db.labTools.add({
                        id: generateId(),
                        labId: labId,
                        toolName: tool.name,
                        version: tool.version || null,
                        createdAt: new Date(),
                    });
                }

                showToast('Lab created successfully', 'success');
            }

            setIsModalOpen(false);
            setFormData(initialFormData);
        } catch (error) {
            showToast('Error saving lab', 'error');
            console.error(error);
        }
    };

    const handleDelete = async () => {
        if (!deletingLab) return;

        try {
            // Check for timetable slots using this lab
            const slotsCount = await db.timetableSlots.where('labId').equals(deletingLab.id).count();
            if (slotsCount > 0) {
                showToast('Cannot delete lab with scheduled practicals', 'error');
                return;
            }

            await db.labTools.where('labId').equals(deletingLab.id).delete();
            await db.labs.delete(deletingLab.id);
            showToast('Lab deleted successfully', 'success');
        } catch (error) {
            showToast('Error deleting lab', 'error');
        }
    };

    const addTool = () => {
        if (newToolName.trim()) {
            setFormData({
                ...formData,
                tools: [...formData.tools, { name: newToolName.trim(), version: newToolVersion.trim() }],
            });
            setNewToolName('');
            setNewToolVersion('');
        }
    };

    const removeTool = (index: number) => {
        setFormData({
            ...formData,
            tools: formData.tools.filter((_, i) => i !== index),
        });
    };

    const getDepartmentName = (deptId: string) => {
        return departments?.find(d => d.id === deptId)?.code || 'Unknown';
    };

    const getLabTools = (labId: string) => {
        return labTools?.filter(t => t.labId === labId) || [];
    };

    const totalPCs = labs?.reduce((sum, l) => sum + l.pcCount, 0) || 0;

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Labs</h1>
                    <p className="text-gray-600">
                        {labs?.length || 0} labs • Total PCs: {totalPCs}
                    </p>
                </div>
                <button onClick={openCreateModal} className="btn-primary">
                    <Plus className="w-4 h-4" />
                    Add Lab
                </button>
            </div>

            {/* Labs Grid */}
            {labs?.length === 0 ? (
                <div className="card text-center py-12">
                    <FlaskConical className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No labs yet</h3>
                    <p className="text-gray-500 mb-4">Add labs to schedule practical sessions</p>
                    <button onClick={openCreateModal} className="btn-primary">
                        <Plus className="w-4 h-4" />
                        Add Lab
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {labs?.map(lab => {
                        const tools = getLabTools(lab.id);
                        return (
                            <div key={lab.id} className="card hover:shadow-md transition-shadow">
                                <div className="flex items-start justify-between mb-4">
                                    <div className="w-12 h-12 rounded-xl bg-pink-100 flex items-center justify-center">
                                        <FlaskConical className="w-6 h-6 text-pink-600" />
                                    </div>
                                    <div className="flex gap-1">
                                        <button
                                            onClick={() => openEditModal(lab)}
                                            className="p-2 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                                        >
                                            <Edit2 className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={() => {
                                                setDeletingLab(lab);
                                                setIsDeleteDialogOpen(true);
                                            }}
                                            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>

                                <h3 className="text-lg font-semibold text-gray-900 mb-2">{lab.name}</h3>
                                <span className="badge-blue mb-3">{getDepartmentName(lab.departmentId)}</span>

                                <div className="space-y-2 text-sm mt-3">
                                    <div className="flex items-center justify-between">
                                        <span className="text-gray-500">Floor</span>
                                        <span className="font-medium">Floor {lab.floorNumber}</span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-gray-500 flex items-center gap-1">
                                            <Monitor className="w-4 h-4" /> PCs
                                        </span>
                                        <span className="font-medium">{lab.pcCount}</span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-gray-500">Capacity</span>
                                        <span className="font-medium">{lab.seatingCapacity} seats</span>
                                    </div>
                                </div>

                                {tools.length > 0 && (
                                    <div className="mt-4 pt-4 border-t border-gray-100">
                                        <p className="text-xs text-gray-500 mb-2 flex items-center gap-1">
                                            <Wrench className="w-3 h-3" /> Installed Tools
                                        </p>
                                        <div className="flex flex-wrap gap-1">
                                            {tools.slice(0, 4).map(tool => (
                                                <span key={tool.id} className="badge-gray text-xs">
                                                    {tool.toolName}
                                                    {tool.version && <span className="text-gray-400 ml-1">v{tool.version}</span>}
                                                </span>
                                            ))}
                                            {tools.length > 4 && (
                                                <span className="badge-gray text-xs">+{tools.length - 4}</span>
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
                title={editingLab ? 'Edit Lab' : 'Add Lab'}
                size="lg"
            >
                <form onSubmit={handleSubmit}>
                    <div className="px-6 py-4 space-y-4 max-h-[60vh] overflow-y-auto">
                        <div className="form-group">
                            <label className="form-label">Lab Name *</label>
                            <input
                                type="text"
                                className="form-input"
                                value={formData.name}
                                onChange={e => setFormData({ ...formData, name: e.target.value })}
                                placeholder="e.g., Computer Lab 1, Network Lab"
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

                        <div className="grid grid-cols-3 gap-4">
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
                                <label className="form-label">Number of PCs *</label>
                                <input
                                    type="number"
                                    className="form-input"
                                    value={formData.pcCount}
                                    onChange={e => setFormData({ ...formData, pcCount: parseInt(e.target.value) || 1 })}
                                    min={1}
                                    max={100}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-label">Seating Capacity *</label>
                                <input
                                    type="number"
                                    className="form-input"
                                    value={formData.seatingCapacity}
                                    onChange={e => setFormData({ ...formData, seatingCapacity: parseInt(e.target.value) || 1 })}
                                    min={1}
                                    max={100}
                                    required
                                />
                            </div>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Installed Tools/Software</label>
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    className="form-input flex-1"
                                    value={newToolName}
                                    onChange={e => setNewToolName(e.target.value)}
                                    placeholder="Tool name (e.g., Visual Studio)"
                                />
                                <input
                                    type="text"
                                    className="form-input w-24"
                                    value={newToolVersion}
                                    onChange={e => setNewToolVersion(e.target.value)}
                                    placeholder="Version"
                                />
                                <button type="button" onClick={addTool} className="btn-secondary">
                                    Add
                                </button>
                            </div>

                            {formData.tools.length > 0 && (
                                <div className="mt-3 space-y-2">
                                    {formData.tools.map((tool, index) => (
                                        <div key={index} className="flex items-center justify-between bg-gray-50 rounded-lg px-3 py-2">
                                            <span className="text-sm">
                                                {tool.name}
                                                {tool.version && <span className="text-gray-400 ml-2">v{tool.version}</span>}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => removeTool(index)}
                                                className="text-gray-400 hover:text-red-500"
                                            >
                                                <X className="w-4 h-4" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
                        <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary">
                            Cancel
                        </button>
                        <button type="submit" className="btn-primary">
                            {editingLab ? 'Update' : 'Create'} Lab
                        </button>
                    </div>
                </form>
            </Modal>

            {/* Delete Confirmation Dialog */}
            <ConfirmDialog
                isOpen={isDeleteDialogOpen}
                onClose={() => setIsDeleteDialogOpen(false)}
                onConfirm={handleDelete}
                title="Delete Lab"
                message={`Are you sure you want to delete "${deletingLab?.name}"? All associated tools will also be removed.`}
                confirmText="Delete"
                variant="danger"
            />
        </div>
    );
}
