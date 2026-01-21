import { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
    LayoutDashboard,
    Building2,
    Users,
    BookOpen,
    DoorOpen,
    FlaskConical,
    GraduationCap,
    Calendar,
    CalendarCheck,
    Download,
    Settings,
    Menu,
    X,
} from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import { ToastProvider } from '../ui/Toaster';

interface MainLayoutProps {
    children: ReactNode;
}

const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/departments', label: 'Departments', icon: Building2 },
    { path: '/students', label: 'Students', icon: Users },
    { path: '/subjects', label: 'Subjects', icon: BookOpen },
    { path: '/classrooms', label: 'Classrooms', icon: DoorOpen },
    { path: '/labs', label: 'Labs', icon: FlaskConical },
    { path: '/professors', label: 'Professors', icon: GraduationCap },
    { divider: true },
    { path: '/timetable/generate', label: 'Generate Timetable', icon: Calendar },
    { path: '/timetable/view', label: 'View Timetable', icon: CalendarCheck },
];

export default function MainLayout({ children }: MainLayoutProps) {
    const location = useLocation();
    const [sidebarOpen, setSidebarOpen] = useState(false);

    return (
        <ToastProvider>
            <div className="min-h-screen bg-gray-50">
                {/* Mobile sidebar backdrop */}
                {sidebarOpen && (
                    <div
                        className="fixed inset-0 bg-black/50 z-40 lg:hidden"
                        onClick={() => setSidebarOpen(false)}
                    />
                )}

                {/* Sidebar */}
                <aside
                    className={cn(
                        'fixed top-0 left-0 z-50 h-full w-64 bg-white border-r border-gray-200 transform transition-transform duration-200 lg:translate-x-0',
                        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
                    )}
                >
                    <div className="flex items-center justify-between h-16 px-6 border-b border-gray-200">
                        <Link to="/" className="flex items-center gap-2">
                            <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-primary-700 rounded-lg flex items-center justify-center">
                                <Calendar className="w-5 h-5 text-white" />
                            </div>
                            <span className="font-bold text-gray-900">Timetable</span>
                        </Link>
                        <button
                            className="lg:hidden p-2 hover:bg-gray-100 rounded-lg"
                            onClick={() => setSidebarOpen(false)}
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    <nav className="p-4 space-y-1">
                        {navItems.map((item, index) => {
                            if ('divider' in item) {
                                return <div key={index} className="my-4 border-t border-gray-200" />;
                            }

                            const Icon = item.icon;
                            const isActive = location.pathname === item.path;

                            return (
                                <Link
                                    key={item.path}
                                    to={item.path}
                                    className={cn(
                                        'flex items-center gap-3 px-4 py-3 rounded-lg transition-colors',
                                        isActive
                                            ? 'bg-primary-50 text-primary-700 font-medium'
                                            : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                                    )}
                                    onClick={() => setSidebarOpen(false)}
                                >
                                    <Icon className="w-5 h-5" />
                                    <span>{item.label}</span>
                                </Link>
                            );
                        })}
                    </nav>

                    <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-200">
                        <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-gradient-to-r from-primary-50 to-accent-50">
                            <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center">
                                <Settings className="w-5 h-5 text-primary-600" />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-gray-900">Admin Panel</p>
                                <p className="text-xs text-gray-500">Manage your timetable</p>
                            </div>
                        </div>
                    </div>
                </aside>

                {/* Main content */}
                <div className="lg:pl-64">
                    {/* Top bar */}
                    <header className="sticky top-0 z-30 h-16 bg-white border-b border-gray-200 flex items-center px-4 lg:px-8">
                        <button
                            className="lg:hidden p-2 hover:bg-gray-100 rounded-lg mr-4"
                            onClick={() => setSidebarOpen(true)}
                        >
                            <Menu className="w-5 h-5" />
                        </button>

                        <div className="flex-1">
                            <h1 className="text-lg font-semibold text-gray-900">
                                {navItems.find(item => 'path' in item && item.path === location.pathname)?.label || 'Dashboard'}
                            </h1>
                        </div>

                        <div className="flex items-center gap-4">
                            <button className="btn-outline text-sm">
                                <Download className="w-4 h-4" />
                                Export Data
                            </button>
                        </div>
                    </header>

                    {/* Page content */}
                    <main className="p-4 lg:p-8">{children}</main>
                </div>
            </div>
        </ToastProvider>
    );
}
