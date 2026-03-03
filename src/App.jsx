import { Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import AdminLayout from './layouts/AdminLayout';
import CandidateLayout from './layouts/CandidateLayout';
import ProtectedRoute from './components/ProtectedRoute';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// Admin Pages
import AdminDashboard from './pages/admin/Dashboard';
import AdminExams from './pages/admin/Exams';
import CreateExam from './pages/admin/CreateExam';
import AdminQuestions from './pages/admin/Questions';
import CreateQuestion from './pages/admin/CreateQuestion';
import AdminCandidates from './pages/admin/Candidates';
import AdminResults from './pages/admin/Results';
import AdminSettings from './pages/admin/Settings';
import AdminHelpSupport from './pages/admin/HelpSupport';
import PrintExam from './pages/admin/PrintExam';

// Candidate Pages
import CandidateDashboard from './pages/candidate/Dashboard';
import CandidateExam from './pages/candidate/Exam';
import CandidateResult from './pages/candidate/Result';
import CandidateRegistration from './pages/candidate/CandidateRegistration';
import PublicRegistration from './pages/candidate/PublicRegistration';

const App = () => {
  return (
    <>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<PublicRegistration />} />

        {/* Public Exam Link Routes (No login required) */}
        <Route path="/candidate/quiz/:examCode" element={<CandidateRegistration />} />
        <Route path="/candidate/quiz/:examCode/start" element={<CandidateExam />} />
        <Route path="/candidate/result/:attemptId" element={<CandidateResult />} />

        {/* Admin Routes */}
        <Route element={<ProtectedRoute allowedRoles={['admin', 'tl']} />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="exams" element={<AdminExams />} />
            <Route path="exams/create" element={<CreateExam />} />
            <Route path="exams/edit/:id" element={<CreateExam />} />
            <Route path="exams/print/:id" element={<PrintExam />} />
            <Route path="questions" element={<AdminQuestions />} />
            <Route path="questions/create" element={<CreateQuestion />} />
            <Route path="questions/edit/:id" element={<CreateQuestion />} />
            <Route path="candidates" element={<AdminCandidates />} />
            <Route path="results" element={<AdminResults />} />
            <Route path="settings" element={<AdminSettings />} />
            <Route path="help" element={<AdminHelpSupport />} />
          </Route>
        </Route>

        {/* Candidate Routes */}
        <Route element={<ProtectedRoute allowedRoles={['candidate', 'admin']} />}>
          {/* Admin allowed here just for testing/demo purposes */}
          <Route path="/candidate" element={<CandidateLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<CandidateDashboard />} />
            <Route path="exam/:examId" element={<CandidateExam />} />
            <Route path="result/:attemptId" element={<CandidateResult />} />
          </Route>
        </Route>

        {/* Default Redirect */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
      <ToastContainer position="top-right" autoClose={3000} />
    </>
  );
};

export default App;
