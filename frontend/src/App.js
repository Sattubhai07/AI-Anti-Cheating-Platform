import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import { AuthProvider, useAuth } from './AuthContext';

import Navbar from './components/Common/Navbar';
import Login from './components/Auth/Login';
import Register from './components/Auth/Register';

import ExamList from './components/Student/ExamList';
import ExamInterface from './components/Student/ExamInterface';
import StudentResults from './components/Student/StudentResults';
import MobileCam from './components/Student/MobileCam';

import LiveDashboard from './components/Teacher/LiveDashboard';
import CreateExam from './components/Teacher/CreateExam';
import ViolationReport from './components/Teacher/ViolationReport';
import QuestionGenerator from './components/Teacher/QuestionGenerator';
import Home from './components/Public/Home';
import PublicPage from './components/Public/PublicPage';
import AccountSettings from './components/Common/AccountSettings';
import './styles/verity.css';

// Protected route wrapper
const Protected = ({
    children,
    roles,
}) => {
    const { user, token } = useAuth();

    if (!user || !token) {
        return (
            <Navigate
                to="/login"
                replace
            />
        );
    }

    if (
        roles &&
        !roles.includes(user.role)
    ) {
        return (
            <Navigate
                to="/unauthorized"
                replace
            />
        );
    }

    const activeExamRaw =
        sessionStorage.getItem(
            "ai_proctoring_active_exam"
        );

    if (activeExamRaw) {
        let activeExam = null;

        try {
            activeExam =
                JSON.parse(activeExamRaw);
        } catch {
            sessionStorage.removeItem(
                "ai_proctoring_active_exam"
            );
        }

        if (
            activeExam?.examId &&
            user.role === "student"
        ) {
            const examPath =
                `/student/exam/${activeExam.examId}`;

            const currentPath =
                window.location.pathname;

            const isCurrentExam =
                currentPath === examPath ||
                currentPath.startsWith(
                    `${examPath}/`
                );

            if (!isCurrentExam) {
                return (
                    <Navigate
                        to={examPath}
                        replace
                    />
                );
            }
        }
    }

    return children;
};

function App() {
    return (
        <AuthProvider>
            <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
                <Routes>
                    {/* Public */}
                    <Route path="/" element={<><Navbar /><Home /></>} />
                    <Route path="/about" element={<><Navbar /><PublicPage /></>} />
                    <Route path="/contact" element={<><Navbar /><PublicPage /></>} />
                    <Route path="/support" element={<><Navbar /><PublicPage /></>} />
                    <Route path="/privacy-terms" element={<><Navbar /><PublicPage /></>} />
                    <Route path="/login" element={<><Navbar /><Login /></>} />
                    <Route path="/register" element={<><Navbar /><Register /></>} />

                    {/* Mobile cam — no navbar, no auth needed */}
                    <Route path="/mobile-cam" element={<MobileCam />} />

                    {/* Student */}
                    <Route path="/student/exams" element={
                        <Protected roles={['student']}><Navbar /><ExamList /></Protected>
                    } />
                    <Route path="/student/exam/:examId" element={
                        <Protected roles={['student']}><Navbar /><ExamInterface /></Protected>
                    } />
                    <Route path="/student/results" element={
                        <Protected roles={['student']}><Navbar /><StudentResults /></Protected>
                    } />
                    <Route path="/student/settings" element={
                        <Protected roles={['student']}><Navbar /><AccountSettings /></Protected>
                    } />

                    {/* Teacher */}
                    <Route path="/teacher/dashboard" element={
                        <Protected roles={['teacher', 'admin']}><Navbar /><LiveDashboard /></Protected>
                    } />
                    <Route path="/teacher/create-exam" element={
                        <Protected roles={['teacher', 'admin']}><Navbar /><CreateExam /></Protected>
                    } />
                    <Route path="/teacher/exam-report/:examId" element={
                        <Protected roles={['teacher', 'admin']}><Navbar /><ViolationReport /></Protected>
                    } />
                    <Route path="/teacher/ai-generator" element={
                        <Protected roles={['teacher', 'admin']}><Navbar /><QuestionGenerator /></Protected>
                    } />
                    <Route path="/teacher/settings" element={
                        <Protected roles={['teacher', 'admin']}><Navbar /><AccountSettings /></Protected>
                    } />

                    {/* Redirects */}
                    <Route path="/unauthorized" element={
                        <>
                            <Navbar />
                            <div className="flex min-h-[calc(100vh-64px)] items-center justify-center bg-[#F7F5EF] px-6 py-16 text-[#252A2D]">
                                <div className="w-full max-w-md rounded-3xl border border-[#E8E7E1] bg-white p-10 text-center shadow-[0_14px_36px_-14px_rgba(37,42,45,0.09)]">
                                    <span style={{ fontFamily: '"JetBrains Mono", monospace' }} className="inline-block rounded-full border border-[#E8E7E1] bg-[#FAF8F4] px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#B85038]">
                                        Access Restricted
                                    </span>
                                    <h1 style={{ fontFamily: '"Space Grotesk", sans-serif' }} className="mt-4 text-2xl font-bold tracking-tight text-[#252A2D]">
                                        This workspace is not available
                                    </h1>
                                    <p className="mt-2.5 text-sm leading-relaxed text-[#5C6266]">
                                        Your current account role does not have permission to view this page.
                                    </p>
                                    <Link
                                        to="/"
                                        className="mt-7 inline-flex items-center justify-center rounded-full bg-[#252A2D] px-6 py-3 text-sm font-semibold text-white no-underline shadow-sm transition hover:bg-[#171A1C]"
                                    >
                                        Return home
                                    </Link>
                                </div>
                            </div>
                        </>
                    } />
                    <Route path="*" element={<Navigate to="/login" replace />} />
                </Routes>
            </Router>
        </AuthProvider>
    );
}

export default App;
