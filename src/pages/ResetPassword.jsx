import { useState } from 'react';
import { resetPassword } from '../services/passwordService';
import { useNavigate } from 'react-router-dom';

const ResetPassword = () => {
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (newPassword !== confirm) {
      setError('Mật khẩu xác nhận không khớp');
      return;
    }
    setLoading(true);
    const result = await resetPassword({ email, otp, new_password: newPassword });
    setLoading(false);
    if (result.success) {
      setSuccess('Đổi mật khẩu thành công! Đang chuyển hướng...');
      setTimeout(() => navigate('/login'), 2000);
    } else {
      setError(result.error);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <form onSubmit={handleSubmit} className="bg-white p-8 rounded shadow max-w-md w-full">
        <h2 className="text-2xl font-bold mb-4 text-red-700">Đặt lại mật khẩu</h2>
        <label className="block mb-2 font-semibold">Email</label>
        <input
          type="email"
          className="w-full border px-3 py-2 rounded mb-2"
          value={email}
          onChange={e => setEmail(e.target.value)}
          required
        />
        <label className="block mb-2 font-semibold">Mã OTP</label>
        <input
          type="text"
          className="w-full border px-3 py-2 rounded mb-2"
          value={otp}
          onChange={e => setOtp(e.target.value)}
          required
        />
        <label className="block mb-2 font-semibold">Mật khẩu mới</label>
        <input
          type="password"
          className="w-full border px-3 py-2 rounded mb-2"
          value={newPassword}
          onChange={e => setNewPassword(e.target.value)}
          required
        />
        <label className="block mb-2 font-semibold">Xác nhận mật khẩu mới</label>
        <input
          type="password"
          className="w-full border px-3 py-2 rounded mb-4"
          value={confirm}
          onChange={e => setConfirm(e.target.value)}
          required
        />
        {error && <div className="text-red-600 mb-2">{error}</div>}
        {success && <div className="text-green-600 mb-2">{success}</div>}
        <button
          type="submit"
          className="w-full bg-red-600 text-white py-2 rounded font-bold"
          disabled={loading}
        >
          {loading ? 'Đang đổi mật khẩu...' : 'Đổi mật khẩu'}
        </button>
      </form>
    </div>
  );
};

export default ResetPassword; 