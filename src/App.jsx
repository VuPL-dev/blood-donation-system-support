import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import PrivateRoute from './components/PrivateRoute';
import Header from './components/Header';
import Footer from './components/Footer';
import ChatBox from './components/ChatBox';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Profile from './pages/Profile';
import AdminDashboard from './pages/AdminDashboard';
import StaffDashboard from './pages/StaffDashboard';
import Blog from './pages/Blog';
import ArticleDetail from './pages/ArticleDetail';
import Events from './pages/Events';
import FavoriteBlogs from './pages/FavoriteBlogs';
import ManagerDashboard from './pages/ManagerDashboard';
import RoleChangeRequestsPage from './pages/RoleChangeRequestsPage';

import BloodRequestsPanel from './components/BloodRequestsPanel';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';

function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <Router>
          <div className="min-h-screen bg-gray-50 flex flex-col">
            <Header />
            <main className="flex-grow">
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/profile" element={
                  <PrivateRoute>
                    <Profile />
                  </PrivateRoute>
                } />
                <Route path="/admin-dashboard" element={
                  <PrivateRoute>
                    <AdminDashboard />
                  </PrivateRoute>
                } />
                <Route path="/staff-dashboard" element={
                  <PrivateRoute>
                    <StaffDashboard />
                  </PrivateRoute>
                } />
                <Route path="/blog" element={<Blog />} />
                <Route path="/blog/:id" element={<ArticleDetail />} />
                <Route path="/favorite-blogs" element={<FavoriteBlogs />} />
                <Route path="/events" element={<Events />} />
                <Route path="/manager-dashboard" element={
                  <PrivateRoute>
                    <ManagerDashboard />
                  </PrivateRoute>
                } />
                <Route path="/role-change-requests" element={
                  <PrivateRoute>
                    <RoleChangeRequestsPage />
                  </PrivateRoute>
                } />
                <Route path="/manager-blood-requests" element={
                  <PrivateRoute role="manager">
                    <BloodRequestsPanel />
                  </PrivateRoute>
                } />
              </Routes>
            </main>
            <Footer />
            <ChatBox />
          </div>
        </Router>
        <ToastContainer />
      </NotificationProvider>
    </AuthProvider>
  );
}

export default App;
