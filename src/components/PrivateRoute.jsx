import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const PrivateRoute = ({ children, role }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" />;
  }

  if (role && user.role !== role) {
    // Redirect to appropriate dashboard based on user's role
    const dashboardRoutes = {
      member: '/member',
      admin: '/admin',
      staff: '/staff',
      consultant: '/consultant',
    };
    return <Navigate to={dashboardRoutes[user.role] || '/'} />;
  }

  return children;
};

export default PrivateRoute; 