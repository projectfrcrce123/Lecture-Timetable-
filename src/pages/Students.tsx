import { useState, useCallback } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, generateId } from '@/db/database';
import type { Student, StudentUploadRow } from '@/types';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toaster';
import { Plus, Upload, Trash2, Users, Download, Search, Filter } from 'lucide-react';
import Papa from 'papaparse';

export default function Students() {
    const students = useLiveQuery(() => db.students.toArray());
    const departments = useLiveQuery(() => db.departments.toArray());
    const { showToast } = useToast();

    const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [deletingStudent, setDeletingStudent] = useState<Student | null>(null);
    const [uploadData, setUploadData] = useState<StudentUploadRow[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterDepartment, setFilterDepartment] = useState('');
    const [filterYear, setFilterYear] = useState('');

    const handleFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            complete: (results) => {
                const rows: StudentUploadRow[] = results.data.map((row: Record<string, string>) => ({
                    rollNumber: row['Roll Number'] || row['rollNumber'] || row['roll_number'] || '',
                    name: row['Name'] || row['name'] || row['Student Name'] || '',
                    email: row['Email'] || row['email'] || '',
                    department: row['Department'] || row['department'] || row['Dept'] || '',
                    year: parseInt(row['Year'] || row['year'] || '2') || 2,
                    semester: parseInt(row['Semester'] || row['semester'] || '1') || 1,
                }));
                setUploadData(rows.filter(r => r.rollNumber && r.name));
                showToast(`Parsed ${rows.length} rows from file`, 'info');
            },
            error: (error) => {
                showToast('Error parsing file: ' + error.message, 'error');
            },
        });
    }, [showToast]);

    const handleBulkUpload = async () => {
        if (uploadData.length === 0) return;

        try {
            const deptMap = new Map(departments?.map(d => [d.code.toLowerCase(), d.id]));
            let successCount = 0;
            let errorCount = 0;

            for (const row of uploadData) {
                const deptId = deptMap.get(row.department.toLowerCase());
                if (!deptId) {
                    errorCount++;
                    continue;
                }

                await db.students.add({
                    id: generateId(),
                    rollNumber: row.rollNumber,
                    name: row.name,
                    email: row.email,
                    departmentId: deptId,
                    year: row.year,
                    semester: row.semester,
                    createdAt: new Date(),
                });
                successCount++;
            }

            showToast(`Uploaded ${successCount} students. ${errorCount} failed.`, successCount > 0 ? 'success' : 'error');
            setIsUploadModalOpen(false);
            setUploadData([]);
        } catch (error) {
            showToast('Error uploading students', 'error');
            console.error(error);
        }
    };

    const handleDelete = async () => {
        if (!deletingStudent) return;

        try {
            await db.students.delete(deletingStudent.id);
            showToast('Student deleted successfully', 'success');
        } catch (error) {
            showToast('Error deleting student', 'error');
        }
    };

    const handleDeleteAll = async () => {
        if (!window.confirm('Are you sure you want to delete ALL students? This cannot be undone.')) return;

        try {
            await db.students.clear();
            showToast('All students deleted', 'success');
        } catch (error) {
            showToast('Error deleting students', 'error');
        }
    };

    const filteredStudents = students?.filter(student => {
        const matchesSearch =
            student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            student.rollNumber.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesDepartment = !filterDepartment || student.departmentId === filterDepartment;
        const matchesYear = !filterYear || student.year === parseInt(filterYear);
        return matchesSearch && matchesDepartment && matchesYear;
    });

    const getDepartmentName = (deptId: string) => {
        return departments?.find(d => d.id === deptId)?.code || 'Unknown';
    };

    const downloadTemplate = () => {
        const template = 'Roll Number,Name,Email,Department,Year,Semester\n21CS001,John Doe,john@example.com,CSE,2,3\n21CS002,Jane Smith,jane@example.com,CSE,2,3';
        const blob = new Blob([template], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'students_template.csv';
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Students</h1>
                    <p className="text-gray-600">
                        {students?.length || 0} students registered
                    </p>
                </div>
                <div className="flex gap-3">
                    <button onClick={downloadTemplate} className="btn-outline">
                        <Download className="w-4 h-4" />
                        Download Template
                    </button>
                    <button onClick={() => setIsUploadModalOpen(true)} className="btn-primary">
                        <Upload className="w-4 h-4" />
                        Upload Students
                    </button>
                </div>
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
                                placeholder="Search by name or roll number..."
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
                    {(students?.length ?? 0) > 0 && (
                        <button onClick={handleDeleteAll} className="btn-danger">
                            <Trash2 className="w-4 h-4" />
                            Delete All
                        </button>
                    )}
                </div>
            </div>

            {/* Students Table */}
            {filteredStudents?.length === 0 ? (
                <div className="card text-center py-12">
                    <Users className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                        {students?.length === 0 ? 'No students yet' : 'No students match your filters'}
                    </h3>
                    <p className="text-gray-500 mb-4">
                        {students?.length === 0
                            ? 'Upload a CSV file to add students'
                            : 'Try adjusting your search or filters'}
                    </p>
                </div>
            ) : (
                <div className="table-container">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Roll Number</th>
                                <th>Name</th>
                                <th>Email</th>
                                <th>Department</th>
                                <th>Year</th>
                                <th>Semester</th>
                                <th className="text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredStudents?.map(student => (
                                <tr key={student.id}>
                                    <td className="font-medium">{student.rollNumber}</td>
                                    <td>{student.name}</td>
                                    <td className="text-gray-500">{student.email}</td>
                                    <td>
                                        <span className="badge-blue">{getDepartmentName(student.departmentId)}</span>
                                    </td>
                                    <td>{student.year === 4 ? 'Final' : `${student.year}nd`} Year</td>
                                    <td>Sem {student.semester}</td>
                                    <td className="text-right">
                                        <button
                                            onClick={() => {
                                                setDeletingStudent(student);
                                                setIsDeleteDialogOpen(true);
                                            }}
                                            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Upload Modal */}
            <Modal
                isOpen={isUploadModalOpen}
                onClose={() => {
                    setIsUploadModalOpen(false);
                    setUploadData([]);
                }}
                title="Upload Students"
                size="lg"
            >
                <div className="px-6 py-4 space-y-4">
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                        <Upload className="w-10 h-10 text-gray-400 mx-auto mb-4" />
                        <p className="text-gray-600 mb-2">Upload a CSV file with student data</p>
                        <input
                            type="file"
                            accept=".csv"
                            onChange={handleFileUpload}
                            className="hidden"
                            id="studentFileUpload"
                        />
                        <label htmlFor="studentFileUpload" className="btn-primary cursor-pointer inline-flex">
                            Select File
                        </label>
                    </div>

                    <div className="bg-gray-50 rounded-lg p-4">
                        <h4 className="font-medium text-gray-700 mb-2">Required Columns:</h4>
                        <p className="text-sm text-gray-500">
                            Roll Number, Name, Email, Department (code), Year, Semester
                        </p>
                    </div>

                    {uploadData.length > 0 && (
                        <div className="space-y-4">
                            <h4 className="font-medium text-gray-700">Preview ({uploadData.length} rows):</h4>
                            <div className="max-h-64 overflow-y-auto border rounded-lg">
                                <table className="data-table">
                                    <thead className="sticky top-0">
                                        <tr>
                                            <th>Roll No.</th>
                                            <th>Name</th>
                                            <th>Dept</th>
                                            <th>Year</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {uploadData.slice(0, 20).map((row, idx) => (
                                            <tr key={idx}>
                                                <td>{row.rollNumber}</td>
                                                <td>{row.name}</td>
                                                <td>{row.department}</td>
                                                <td>{row.year}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            {uploadData.length > 20 && (
                                <p className="text-sm text-gray-500">
                                    Showing first 20 of {uploadData.length} rows
                                </p>
                            )}
                        </div>
                    )}
                </div>

                <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
                    <button
                        onClick={() => {
                            setIsUploadModalOpen(false);
                            setUploadData([]);
                        }}
                        className="btn-secondary"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleBulkUpload}
                        disabled={uploadData.length === 0}
                        className="btn-primary"
                    >
                        Upload {uploadData.length} Students
                    </button>
                </div>
            </Modal>

            {/* Delete Confirmation Dialog */}
            <ConfirmDialog
                isOpen={isDeleteDialogOpen}
                onClose={() => setIsDeleteDialogOpen(false)}
                onConfirm={handleDelete}
                title="Delete Student"
                message={`Are you sure you want to delete "${deletingStudent?.name}"?`}
                confirmText="Delete"
                variant="danger"
            />
        </div>
    );
}
