import api from './api';

export const forgotPassword = async (email) => {
  try {
    const res = await api.post('/api/accounts/forgot-password', { email });
    return res.data;
  } catch (err) {
    return { error: err.response?.data?.error || 'Lỗi gửi email' };
  }
};

export const resetPassword = async ({ email, otp, new_password }) => {
  try {
    const res = await api.patch('/api/accounts/reset-password', { email, otp, new_password });
    return res.data;
  } catch (err) {
    return { error: err.response?.data?.error || 'Lỗi đổi mật khẩu' };
  }
}; 