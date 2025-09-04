import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FaUserCircle } from 'react-icons/fa';

const Login = () => {
  const [formData, setFormData] = useState({
    cccd: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await login(formData.cccd, formData.password);
      if (result.success) {
        const user = JSON.parse(localStorage.getItem('user'));
        if (user) {
          switch (user.role) {
            case 'admin':
              navigate('/admin-dashboard');
              break;
            case 'staff':
              navigate('/staff-dashboard');
              break;
            case 'manager':
              navigate('/manager-dashboard');
              break;
            case 'member':
              navigate('/');
              break;
            default:
              navigate('/');
          }
        } else {
          navigate('/');
        }
      } else {
        setError(result.error || 'Failed to login');
      }
    } catch (err) {
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-8 px-2">
      <div className="max-w-md mx-auto w-full">
        <div className="bg-white p-8 rounded-2xl shadow-xl flex flex-col items-center">
          <FaUserCircle size={56} className="text-red-500 mb-2" />
          <h2 className="text-2xl font-bold text-red-700 mb-1 text-center">Đăng nhập tài khoản</h2>
          <p className="text-gray-500 text-center mb-6 text-sm">Vui lòng nhập số CCCD và mật khẩu để đăng nhập hệ thống</p>
          {error && (
            <div className="bg-red-50 text-red-600 p-3 rounded-md mb-4 w-full text-center font-medium">
              {error}
            </div>
          )}
          <form onSubmit={handleSubmit} className="w-full flex flex-col gap-4">
            <div>
              <label htmlFor="cccd" className="block text-sm font-semibold text-gray-700 mb-1">
                Số CCCD
              </label>
              <input
                type="text"
                id="cccd"
                name="cccd"
                value={formData.cccd}
                onChange={handleChange}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-400 bg-gray-50"
              />
            </div>
            <div>
              <label htmlFor="password" className="block text-sm font-semibold text-gray-700 mb-1">
                Mật khẩu
              </label>
              <input
                type="password"
                id="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-400 bg-gray-50"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className={`w-full bg-red-600 text-white py-3 px-4 rounded-full text-lg font-bold shadow-md hover:bg-red-700 transition-colors ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
            </button>
          </form>
          <div className="flex flex-col items-center w-full mt-4 gap-2">
            <a href="/forgot-password" className="text-sm text-red-600 hover:underline">Quên mật khẩu?</a>
            <div className="text-sm text-gray-600">
              Chưa có tài khoản?{' '}
              <a href="/register" className="text-red-600 font-semibold hover:underline">Đăng ký ngay</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
