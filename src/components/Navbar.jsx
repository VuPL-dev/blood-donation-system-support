import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
  };

  return (
    <nav className="bg-red-600 text-white shadow-lg">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          <Link to="/" className="text-xl font-bold">
            Blood Donation System
          </Link>

          <div className="flex items-center space-x-4">
            {!user ? (
              <>
                <Link
                  to="/login"
                  className="hover:bg-red-700 px-3 py-2 rounded transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="bg-white text-red-600 hover:bg-red-100 px-4 py-2 rounded-full transition-colors"
                >
                  Register
                </Link>
              </>
            ) : (
              <>
                <span className="text-sm">Welcome, {user.name}</span>
                <Link
                  to={`/${user.role}`}
                  className="hover:bg-red-700 px-3 py-2 rounded transition-colors"
                >
                  Dashboard
                </Link>
                <button
                  onClick={handleLogout}
                  className="hover:bg-red-700 px-3 py-2 rounded transition-colors"
                >
                  Logout
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar; 