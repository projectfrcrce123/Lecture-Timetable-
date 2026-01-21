import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './components/layout/MainLayout';
import Dashboard from './pages/Dashboard';
import Departments from './pages/Departments';
import Students from './pages/Students';
import Subjects from './pages/Subjects';
import Classrooms from './pages/Classrooms';
import Labs from './pages/Labs';
import Professors from './pages/Professors';
import TimetableGenerate from './pages/TimetableGenerate';
import TimetableView from './pages/TimetableView';

function App() {
    return (
        <BrowserRouter>
            <MainLayout>
                <Routes>
                    <Route path="/" element={<Navigate to="/dashboard" replace />} />
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route path="/departments" element={<Departments />} />
                    <Route path="/students" element={<Students />} />
                    <Route path="/subjects" element={<Subjects />} />
                    <Route path="/classrooms" element={<Classrooms />} />
                    <Route path="/labs" element={<Labs />} />
                    <Route path="/professors" element={<Professors />} />
                    <Route path="/timetable/generate" element={<TimetableGenerate />} />
                    <Route path="/timetable/view" element={<TimetableView />} />
                </Routes>
            </MainLayout>
        </BrowserRouter>
    );
}

export default App;
