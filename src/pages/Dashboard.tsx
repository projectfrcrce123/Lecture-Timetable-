import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/database';
import {
    Building2,
    Users,
    BookOpen,
    DoorOpen,
    FlaskConical,
    GraduationCap,
    Calendar,
    TrendingUp,
} from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Dashboard() {
    const departments = useLiveQuery(() => db.departments.count());
    const students = useLiveQuery(() => db.students.count());
    const subjects = useLiveQuery(() => db.subjects.count());
    const classrooms = useLiveQuery(() => db.classrooms.count());
    const labs = useLiveQuery(() => db.labs.count());
    const professors = useLiveQuery(() => db.professors.count());
    const timetableSlots = useLiveQuery(() => db.timetableSlots.count());
    const activeSemester = useLiveQuery(() => db.semesters.filter(s => s.isActive).first());

    const stats = [
        { label: 'Departments', value: departments ?? 0, icon: Building2, color: 'bg-blue-500', link: '/departments' },
        { label: 'Students', value: students ?? 0, icon: Users, color: 'bg-green-500', link: '/students' },
        { label: 'Subjects', value: subjects ?? 0, icon: BookOpen, color: 'bg-purple-500', link: '/subjects' },
        { label: 'Classrooms', value: classrooms ?? 0, icon: DoorOpen, color: 'bg-orange-500', link: '/classrooms' },
        { label: 'Labs', value: labs ?? 0, icon: FlaskConical, color: 'bg-pink-500', link: '/labs' },
        { label: 'Professors', value: professors ?? 0, icon: GraduationCap, color: 'bg-indigo-500', link: '/professors' },
    ];

    const quickActions = [
        { label: 'Add Department', path: '/departments', icon: Building2 },
        { label: 'Upload Students', path: '/students', icon: Users },
        { label: 'Add Subject', path: '/subjects', icon: BookOpen },
        { label: 'Generate Timetable', path: '/timetable/generate', icon: Calendar },
    ];

    return (
        <div className="space-y-8">
            {/* Welcome Section */}
            <div className="bg-gradient-to-r from-primary-600 to-primary-800 rounded-2xl p-8 text-white">
                <h1 className="text-3xl font-bold mb-2">Welcome to Timetable Scheduler</h1>
                <p className="text-primary-100 text-lg mb-4">
                    Manage your institution's lecture and practical schedules efficiently
                </p>
                {activeSemester && (
                    <div className="inline-flex items-center gap-2 bg-white/20 rounded-lg px-4 py-2">
                        <Calendar className="w-5 h-5" />
                        <span className="font-medium">Active Semester: {activeSemester.name}</span>
                    </div>
                )}
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {stats.map(stat => {
                    const Icon = stat.icon;
                    return (
                        <Link
                            key={stat.label}
                            to={stat.link}
                            className="stat-card hover:shadow-md transition-shadow group"
                        >
                            <div className="flex items-start justify-between">
                                <div>
                                    <p className="stat-value">{stat.value}</p>
                                    <p className="stat-label">{stat.label}</p>
                                </div>
                                <div
                                    className={`w-12 h-12 rounded-xl ${stat.color} flex items-center justify-center group-hover:scale-110 transition-transform`}
                                >
                                    <Icon className="w-6 h-6 text-white" />
                                </div>
                            </div>
                        </Link>
                    );
                })}
            </div>

            {/* Timetable Status */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="card">
                    <div className="card-header">
                        <h2 className="card-title">Timetable Status</h2>
                    </div>
                    <div className="space-y-4">
                        <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                            <div className="flex items-center gap-3">
                                <Calendar className="w-5 h-5 text-primary-600" />
                                <span className="font-medium">Scheduled Slots</span>
                            </div>
                            <span className="text-2xl font-bold text-primary-600">{timetableSlots ?? 0}</span>
                        </div>

                        {(timetableSlots ?? 0) === 0 ? (
                            <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                                <p className="text-yellow-800 text-sm">
                                    No timetable generated yet. Add your data and generate a timetable to get started.
                                </p>
                            </div>
                        ) : (
                            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                                <p className="text-green-800 text-sm flex items-center gap-2">
                                    <TrendingUp className="w-4 h-4" />
                                    Timetable is active and ready to view
                                </p>
                            </div>
                        )}

                        <Link to="/timetable/view" className="btn-primary w-full justify-center">
                            View Timetable
                        </Link>
                    </div>
                </div>

                {/* Quick Actions */}
                <div className="card">
                    <div className="card-header">
                        <h2 className="card-title">Quick Actions</h2>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        {quickActions.map(action => {
                            const Icon = action.icon;
                            return (
                                <Link
                                    key={action.path}
                                    to={action.path}
                                    className="flex flex-col items-center gap-3 p-6 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors group"
                                >
                                    <div className="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center group-hover:bg-primary-200 transition-colors">
                                        <Icon className="w-6 h-6 text-primary-600" />
                                    </div>
                                    <span className="text-sm font-medium text-gray-700 text-center">{action.label}</span>
                                </Link>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Getting Started Guide */}
            <div className="card">
                <div className="card-header">
                    <h2 className="card-title">Getting Started</h2>
                </div>
                <div className="space-y-4">
                    <p className="text-gray-600">Follow these steps to set up your timetable:</p>
                    <ol className="space-y-3">
                        {[
                            { step: 1, text: 'Create departments and assign floors', done: (departments ?? 0) > 0 },
                            { step: 2, text: 'Upload student data', done: (students ?? 0) > 0 },
                            { step: 3, text: 'Add subjects with credits and hours', done: (subjects ?? 0) > 0 },
                            { step: 4, text: 'Set up classrooms and labs', done: ((classrooms ?? 0) + (labs ?? 0)) > 0 },
                            { step: 5, text: 'Add professors and assign courses', done: (professors ?? 0) > 0 },
                            { step: 6, text: 'Generate the timetable', done: (timetableSlots ?? 0) > 0 },
                        ].map(item => (
                            <li key={item.step} className="flex items-center gap-3">
                                <span
                                    className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${item.done
                                            ? 'bg-green-100 text-green-700'
                                            : 'bg-gray-100 text-gray-500'
                                        }`}
                                >
                                    {item.done ? '✓' : item.step}
                                </span>
                                <span className={item.done ? 'text-gray-500 line-through' : 'text-gray-700'}>
                                    {item.text}
                                </span>
                            </li>
                        ))}
                    </ol>
                </div>
            </div>
        </div>
    );
}
