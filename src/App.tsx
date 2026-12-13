import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './lib/auth';
import { OverdueProvider } from './lib/OverdueContext';
import { ProtectedRoute } from './lib/ProtectedRoute';
import Login from './lib/Login';
import Register from './lib/Register';
import ForgotPassword from './lib/ForgotPassword';
import LibrarianForgotPassword from './lib/LibrarianForgotPassword';
import ResetPassword from './lib/ResetPassword';
import StudentDashboard from './lib/StudentDashboard';
import LibrarianDashboard from './lib/LibrarianDashboard';

// Import Student Book Components & Pages from lib
import BookList from './lib/BookList';
import LevelBooks from './lib/LevelBooks';
import BookDetail from './lib/BookDetail';
import MyRequests from './lib/MyRequests';
import MyProfile from './lib/MyProfile';
import ChangePassword from './lib/ChangePassword';

// Import the NEW Librarian Page Components
import LibrarianAddBook from './lib/LibrarianAddBook';
import LibrarianManageBooks from './lib/LibrarianManageBooks';
import LibrarianHistory from './lib/LibrarianHistory';
import LibrarianAnalytics from './lib/LibrarianAnalytics';
import LibrarianProfile from './lib/LibrarianProfile';
import LibrarianChangePassword from './lib/LibrarianChangePassword';

// Import Admin Pages & Components
import AdminDashboard from './lib/AdminDashboard';
import AdminUserList from './lib/AdminUserList';
import AdminLibrarianList from './lib/AdminLibrarianList';
import AdminBookList from './lib/AdminBookList';
import AdminInstitutionRequests from './lib/AdminInstitutionRequests'; // <-- IMPORTED

export default function App() {
  return (
    <AuthProvider>
      <OverdueProvider>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/librarian-forgot-password" element={<LibrarianForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          {/* Protected Student Routes */}
          <Route element={<ProtectedRoute allowedRoles={['STUDENT']} />}>
            <Route path="/student" element={<StudentDashboard />} />
            <Route path="/student/books" element={<BookList />} />
            <Route path="/student/books/:level" element={<LevelBooks />} />
            <Route path="/student/book/:id" element={<BookDetail />} />

            {/* Updated Student Routes */}
            <Route path="/student/requests" element={<MyRequests />} />
            <Route path="/student/profile" element={<MyProfile />} />
            <Route path="/student/change-password" element={<ChangePassword />} />

            <Route path="/student/*" element={<div className="p-8 text-xl">Student sub-pages coming soon</div>} />
          </Route>

          {/* Protected Librarian Routes */}
          <Route element={<ProtectedRoute allowedRoles={['LIBRARIAN']} />}>
            <Route path="/librarian" element={<LibrarianDashboard />} />
            <Route path="/librarian/books" element={<LibrarianManageBooks />} />
            <Route path="/librarian/add-book" element={<LibrarianAddBook />} />
            <Route path="/librarian/history" element={<LibrarianHistory />} />
            <Route path="/librarian/analytics" element={<LibrarianAnalytics />} />
            <Route path="/librarian/profile" element={<LibrarianProfile />} />
            <Route path="/librarian/change-password" element={<LibrarianChangePassword />} />
            <Route path="/librarian/*" element={<div className="p-8 text-xl">Librarian sub-pages coming soon</div>} />
          </Route>

          {/* Protected Admin Routes */}
          <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/users" element={<AdminUserList />} />
            <Route path="/admin/librarians" element={<AdminLibrarianList />} />
            <Route path="/admin/books" element={<AdminBookList />} />
            <Route path="/admin/institution-requests" element={<AdminInstitutionRequests />} /> {/* <-- ADDED ROUTE */}
            {/* Placeholder for any other admin sub-pages */}
            <Route path="/admin/*" element={<div className="p-8 text-xl">Admin sub-page coming soon</div>} />
          </Route>

          {/* Fallback & Root Redirects */}
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </OverdueProvider>
    </AuthProvider>
  );
}
