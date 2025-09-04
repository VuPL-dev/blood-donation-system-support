import { useState } from 'react';
import { forgotPassword, resetPassword } from '../services/passwordService';
import api from '../services/api'; // dùng để lấy email từ userID
import { useNavigate } from 'react-router-dom';

const ForgotPassword = () => {
  const [step, setStep] = useState(1);
  const [userId, setUserId] = useState('');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // Bước 1: Nhập UserID, lấy email
  const handleGetEmail = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/api/accounts/get-email', { user_id: userId });
      if (res.data.email) {
        setEmail(res.data.email);
        setStep(2);
      } else {
        setError('Không tìm thấy email cho UserID này');
      }
    } catch (err) {
      setError('Không tìm thấy email cho UserID này');
    }
    setLoading(false);
  };

  // Bước 2: Gửi OTP
  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const result = await forgotPassword(email);
    setLoading(false);
    if (result.success) {
      setStep(3);
    } else {
      setError(result.error);
    }
  };

  // Bước 3: Xác thực OTP
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    // Không gọi API ở đây, chỉ chuyển bước
    setStep(4);
    setLoading(false);
  };

  // Bước 4: Đổi mật khẩu
  const handleChangePassword = async (e) => {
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

  // UI từng bước
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white p-8 rounded shadow max-w-md w-full">
        {step === 1 && (
          <form onSubmit={handleGetEmail}>
            <h2 className="text-2xl font-bold mb-4 text-red-700">Quên mật khẩu</h2>
            <label className="block mb-2 font-semibold">Nhập UserID</label>
            <input
              type="text"
              className="w-full border px-3 py-2 rounded mb-4"
              value={userId}
              onChange={e => setUserId(e.target.value)}
              required
            />
            {error && <div className="text-red-600 mb-2">{error}</div>}
            <button type="submit" className="w-full bg-red-600 text-white py-2 rounded font-bold" disabled={loading}>
              {loading ? 'Đang kiểm tra...' : 'Tiếp tục'}
            </button>
          </form>
        )}
        {step === 2 && (
          <form onSubmit={handleSendOtp}>
            <h2 className="text-2xl font-bold mb-4 text-red-700">Quên mật khẩu</h2>
            <div className="mb-4">Email của bạn: <b>{email}</b></div>
            {error && <div className="text-red-600 mb-2">{error}</div>}
            <button type="submit" className="w-full bg-red-600 text-white py-2 rounded font-bold" disabled={loading}>
              {loading ? 'Đang gửi...' : 'Gửi mã OTP'}
            </button>
            <button type="button" className="w-full mt-2 bg-gray-200 text-gray-700 py-2 rounded font-bold" onClick={() => setStep(1)}>
              Quay lại
            </button>
          </form>
        )}
        {step === 3 && (
          <form onSubmit={handleVerifyOtp}>
            <h2 className="text-2xl font-bold mb-4 text-red-700">Nhập mã OTP</h2>
            <input
              type="text"
              className="w-full border px-3 py-2 rounded mb-4"
              value={otp}
              onChange={e => setOtp(e.target.value)}
              required
            />
            {error && <div className="text-red-600 mb-2">{error}</div>}
            <button type="submit" className="w-full bg-red-600 text-white py-2 rounded font-bold" disabled={loading}>
              {loading ? 'Đang xác thực...' : 'Tiếp tục'}
            </button>
            <button type="button" className="w-full mt-2 bg-gray-200 text-gray-700 py-2 rounded font-bold" onClick={() => setStep(2)}>
              Quay lại
            </button>
          </form>
        )}
        {step === 4 && (
          <form onSubmit={handleChangePassword}>
            <h2 className="text-2xl font-bold mb-4 text-red-700">Đổi mật khẩu</h2>
            <input
              type="password"
              className="w-full border px-3 py-2 rounded mb-2"
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              placeholder="Mật khẩu mới"
              required
            />
            <input
              type="password"
              className="w-full border px-3 py-2 rounded mb-4"
              value={confirm}
              onChange={e => setConfirm(e.target.value)}
              placeholder="Xác nhận mật khẩu mới"
              required
            />
            {error && <div className="text-red-600 mb-2">{error}</div>}
            {success && <div className="text-green-600 mb-2">{success}</div>}
            <button type="submit" className="w-full bg-red-600 text-white py-2 rounded font-bold" disabled={loading}>
              {loading ? 'Đang đổi mật khẩu...' : 'Đổi mật khẩu'}
            </button>
            <button type="button" className="w-full mt-2 bg-gray-200 text-gray-700 py-2 rounded font-bold" onClick={() => setStep(3)}>
              Quay lại
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default ForgotPassword; 