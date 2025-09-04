import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FaRegIdCard, FaUser, FaLock, FaVenusMars, FaEnvelope, FaTint, FaWeight, FaCalendarAlt, FaQrcode, FaCloudUploadAlt, FaCheckCircle, FaUserShield } from 'react-icons/fa';
import AccountApprovalModal from '../components/AccountApprovalModal';

const steps = [
  { label: 'Giấy tờ tuỳ thân', icon: <FaRegIdCard size={22} /> },
  { label: 'Hồ sơ người hiến máu', icon: <FaUserShield size={22} /> },
  { label: 'Xác thực tài khoản', icon: <FaCheckCircle size={22} /> },
];

const Register = () => {
  const [step, setStep] = useState(0);
  const [formData, setFormData] = useState({
    name: '',
    cccd: '',
    password: '',
    confirmPassword: '',
    dob: '',
    gender: '',
    email: '',
    blood_group_id: '',
    health_status: '',
    last_donation_date: '',
    weight: '',
    role: '', // Add role to form state
  });
  const [qrImage, setQrImage] = useState(null);
  const [qrPreview, setQrPreview] = useState(null);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpSuccess, setOtpSuccess] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState('');
  const navigate = useNavigate();
  const { register } = useAuth();
  const fileInputRef = useRef();
  const [showApprovalModal, setShowApprovalModal] = useState(false);

  const formatDate = (dateString) => {
    if (!dateString) return '';
    if (/^\d{8}$/.test(dateString)) {
      const day = dateString.substring(0, 2);
      const month = dateString.substring(2, 4);
      const year = dateString.substring(4, 8);
      return `${day}/${month}/${year}`;
    }
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  // Drag & drop handlers
  const handleDrop = async (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) {
      await handleFile(file);
    }
  };
  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (file) {
      await handleFile(file);
    }
  };

  const handleFile = async (file) => {
      setQrImage(file);
    setQrPreview(URL.createObjectURL(file));
    setError('');
    setLoading(true);
    const formDataUpload = new FormData();
    formDataUpload.append('qrImage', file);
    try {
        const response = await fetch(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'}/api/qr/scan`, {
          method: 'POST',
        body: formDataUpload,
        });
        const data = await response.json();
        if (response.ok) {
          setFormData(prev => ({
            ...prev,
            cccd: data.cccd,
            name: data.name,
            dob: formatDate(data.dob),
            gender: data.gender,
          }));
        setUploadSuccess(true);
        } else {
        setError('Không đọc được mã QR. Vui lòng gửi lại mã QR khác.');
        setUploadSuccess(false);
        }
      } catch (err) {
      setError('Lỗi xử lý QR. Vui lòng gửi lại mã QR khác.');
      setUploadSuccess(false);
      } finally {
        setLoading(false);
    }
  };

  const validateForm = () => {
    if (formData.password.includes(' ')) {
      setError('Mật khẩu không được chứa dấu cách');
      return false;
    }
    if (formData.password !== formData.confirmPassword) {
      setError('Mật khẩu không khớp');
      return false;
    }
    const emailDomain = formData.email.split('@')[1];
    const allowedDomains = ['gmail.com', 'edu.vn', 'outlook.com', 'yahoo.com'];
    if (!allowedDomains.includes(emailDomain)) {
      setError('Email không hợp lệ. Vui lòng sử dụng gmail.com, edu.vn, outlook.com, hoặc yahoo.com');
      return false;
    }
    const weight = parseFloat(formData.weight);
    if (isNaN(weight) || weight < 30 || weight > 200) {
      setError('Cân nặng phải từ 30kg đến 200kg');
      return false;
    }
    const dateRegex = /^(0[1-9]|[12][0-9]|3[01])\/(0[1-9]|1[012])\/(19|20)\d\d$/;
    if (!dateRegex.test(formData.dob)) {
      setError('Ngày sinh phải theo định dạng DD/MM/YYYY');
      return false;
    }
    if (formData.last_donation_date && !dateRegex.test(formData.last_donation_date)) {
      setError('Ngày hiến máu gần nhất phải theo định dạng DD/MM/YYYY');
      return false;
    }
    // Kiểm tra ngày hiến máu gần nhất không lớn hơn ngày hiện tại
    if (formData.last_donation_date) {
      const [day, month, year] = formData.last_donation_date.split('/');
      const lastDonation = new Date(`${year}-${month}-${day}`);
      const today = new Date();
      today.setHours(0,0,0,0);
      if (lastDonation > today) {
        setError('Ngày hiến máu gần nhất không được lớn hơn ngày hiện tại');
        return false;
      }
    }
    if (!formData.role) {
      setError('Vui lòng chọn vai trò đăng ký');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    setError('');
    setLoading(true);
    try {
      // Chuyển đổi ngày về yyyy-MM-dd
      const formatDateToISO = (dateStr) => {
        if (!dateStr) return '';
        // Nếu đã là yyyy-MM-dd thì giữ nguyên
        if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
        // Nếu là dd/MM/yyyy thì chuyển đổi
        const [day, month, year] = dateStr.split('/');
        return `${year}-${month}-${day}`;
      };

      const submitData = {
        ...formData,
        dob: formatDateToISO(formData.dob),
        last_donation_date: formatDateToISO(formData.last_donation_date),
        weight: formData.weight ? Number(formData.weight) : null,
        health_status: formData.health_status || '',
      };
      if (formData.blood_group_id && formData.blood_group_id !== '0') {
        submitData.blood_group_id = Number(formData.blood_group_id);
      }
      // Map role to backend value
      if (formData.role === 'member' || formData.role === 'staff' || formData.role === 'manager') {
        submitData.role = formData.role;
      }
      const result = await register(submitData);
      if (result.success) {
        setRegisteredEmail(formData.email);
        setStep(2); // Sang bước xác thực OTP
      } else {
        setError(result.error || 'Đăng ký thất bại');
      }
    } catch (err) {
      setError('Đã xảy ra lỗi không mong muốn');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    setOtpError('');
    setOtpLoading(true);
    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'}/api/register/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: registeredEmail, otp }),
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setOtpSuccess(true);
        if (formData.role === 'staff' || formData.role === 'manager') {
          setShowApprovalModal(true);
        } else {
          setTimeout(() => navigate('/login'), 2000);
        }
      } else {
        setOtpError(data.error || 'Xác thực OTP thất bại');
      }
    } catch (err) {
      setOtpError('Lỗi xác thực OTP');
    } finally {
      setOtpLoading(false);
    }
  };

  const handleCloseApprovalModal = () => {
    setShowApprovalModal(false);
    navigate('/login');
  };

  // Stepper UI
  const Stepper = () => (
    <div className="flex items-center justify-between mb-8">
      {steps.map((stepItem, idx) => (
        <div key={idx} className="flex-1 flex flex-col items-center relative">
          <div className={`flex items-center justify-center w-12 h-12 rounded-full border-2 ${step >= idx ? 'border-red-600 bg-red-50 text-red-600' : 'border-gray-300 bg-white text-gray-400'} mb-1`}>{stepItem.icon}</div>
          <span className={`text-xs font-semibold ${step === idx ? 'text-red-700' : 'text-gray-500'}`}>{stepItem.label}</span>
          {idx < steps.length - 1 && (
            <div className="absolute top-6 right-0 w-full h-0.5 bg-gray-200 z-0" style={{ left: '50%', width: '100%' }}></div>
          )}
        </div>
      ))}
    </div>
  );

  // Step 1: Upload CCCD/QR
  const renderStep1 = () => (
    <div className="bg-white rounded-2xl shadow-xl p-8 max-w-xl mx-auto">
      <Stepper />
      <h2 className="text-2xl font-bold text-red-700 mb-2">Đăng ký tài khoản</h2>
      <ul className="mb-6 text-gray-700 text-sm list-disc pl-5">
        <li>Để đăng ký tài khoản vui lòng cung cấp thông tin giấy tờ tuỳ thân của người hiến máu.</li>
        <li>Vui lòng chuẩn bị giấy tờ tuỳ thân để hệ thống ghi nhận lại mặt trước của giấy tờ tuỳ thân.</li>
      </ul>
      {/* Box upload chỉ còn 1 cột, căn giữa */}
      <div className="flex flex-col items-center justify-center">
        <div
          className="border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center p-8 min-h-[220px] bg-gray-50 cursor-pointer hover:border-red-400 transition w-full max-w-md"
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onClick={() => fileInputRef.current.click()}
        >
          <FaCloudUploadAlt size={48} className="text-red-400 mb-2" />
          <div className="font-semibold mb-1">Kéo và thả file tại đây</div>
          <div className="text-gray-500 text-sm mb-2">Hoặc</div>
          <button
            type="button"
            className="bg-red-600 text-white px-4 py-2 rounded font-semibold shadow hover:bg-red-700 transition"
            onClick={e => { e.stopPropagation(); fileInputRef.current.click(); }}
          >
            Chọn file để tải lên
          </button>
          <input
            type="file"
            accept="image/*"
            ref={fileInputRef}
            className="hidden"
            onChange={handleFileChange}
          />
          {qrPreview && (
            <img src={qrPreview} alt="Preview" className="mt-4 w-24 h-24 object-cover rounded shadow border" />
          )}
          {uploadSuccess && <div className="text-green-600 mt-2 text-sm font-medium">Tải lên thành công!</div>}
        </div>
      </div>
      {error && <div className="bg-red-50 text-red-600 p-3 rounded-md mt-4 text-center font-medium">{error}</div>}
      <button
        className={`w-full mt-8 py-3 rounded-full text-lg font-bold shadow-md transition-colors ${uploadSuccess ? 'bg-red-600 text-white hover:bg-red-700' : 'bg-red-100 text-red-400 cursor-not-allowed'}`}
        disabled={!uploadSuccess || loading}
        onClick={() => setStep(1)}
      >
        Tiếp theo
      </button>
      <div className="text-center mt-4 text-sm text-gray-600">
        Đã có tài khoản? <a href="/login" className="text-red-600 font-semibold hover:underline">Đăng nhập ngay</a>
      </div>
    </div>
  );

  // Step 2: Form nhập thông tin cá nhân
  const renderStep2 = () => (
    <div className="bg-white rounded-2xl shadow-xl p-8 max-w-2xl mx-auto">
      <Stepper />
      <h2 className="text-2xl font-bold text-red-700 mb-2">Thông tin người hiến máu</h2>
      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
        <div className="flex flex-col gap-4">
          <label className="block text-sm font-semibold text-gray-700 mb-1 flex items-center gap-2">
            <FaUser className="text-red-500" /> Họ và Tên *
          </label>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={e => {}}
            required
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-400 bg-gray-50"
            readOnly
          />
          <label className="block text-sm font-semibold text-gray-700 mb-1 flex items-center gap-2">
            <FaRegIdCard className="text-red-500" /> Số CCCD *
          </label>
          <input
            type="text"
            name="cccd"
            value={formData.cccd}
            onChange={e => {}}
            required
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-400 bg-gray-50"
            readOnly
          />
          <label className="block text-sm font-semibold text-gray-700 mb-1 flex items-center gap-2">
            <FaCalendarAlt className="text-red-500" /> Ngày sinh *
          </label>
          <input
            type="date"
            name="dob"
            value={formData.dob ? formData.dob.split('/').reverse().join('-') : ''}
            onChange={e => {}}
            required
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-400 bg-gray-50"
            readOnly
          />
          <label className="block text-sm font-semibold text-gray-700 mb-1 flex items-center gap-2">
            <FaVenusMars className="text-red-500" /> Giới tính *
          </label>
          <select
            name="gender"
            value={formData.gender}
            onChange={e => {}}
            required
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-400 bg-gray-50"
            disabled
          >
            <option value="">-- Chọn giới tính --</option>
            <option value="male">Nam</option>
            <option value="female">Nữ</option>
          </select>
          {/* Vai trò đăng ký dropdown */}
          <label className="block text-sm font-semibold text-gray-700 mb-1 flex items-center gap-2 mt-2">
            <FaUserShield className="text-red-500" /> Vai trò đăng ký *
          </label>
          <select
            name="role"
            value={formData.role}
            onChange={e => setFormData({ ...formData, role: e.target.value })}
            required
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-400 bg-gray-50"
          >
            <option value="">-- Chọn vai trò đăng ký --</option>
            <option value="member">Thành viên</option>
            <option value="staff">Nhân viên</option>
            <option value="manager">Quản lý</option>
          </select>
        </div>
        <div className="flex flex-col gap-4">
          <label className="block text-sm font-semibold text-gray-700 mb-1 flex items-center gap-2">
            <FaEnvelope className="text-red-500" /> Email *
          </label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={e => setFormData({ ...formData, email: e.target.value })}
            required
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-400 bg-gray-50"
          />
          <label className="block text-sm font-semibold text-gray-700 mb-1 flex items-center gap-2">
            <FaTint className="text-red-500" /> Nhóm máu *
          </label>
          <select
            name="blood_group_id"
            value={formData.blood_group_id}
            onChange={e => setFormData({ ...formData, blood_group_id: e.target.value })}
            required
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-400 bg-gray-50"
          >
            <option value="">-- Chọn nhóm máu --</option>
            <option value="1">A+</option>
            <option value="2">A−</option>
            <option value="3">B+</option>
            <option value="4">B−</option>
            <option value="5">AB+</option>
            <option value="6">AB−</option>
            <option value="7">O+</option>
            <option value="8">O−</option>
            <option value="0">Không rõ</option>
          </select>
          <label className="block text-sm font-semibold text-gray-700 mb-1 flex items-center gap-2">
            <FaWeight className="text-red-500" /> Cân nặng (kg) *
          </label>
          <input
            type="number"
            name="weight"
            value={formData.weight}
            onChange={e => setFormData({ ...formData, weight: e.target.value })}
            required
            min="30"
            max="200"
            step="0.1"
            placeholder="Nhập cân nặng của bạn"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-400 bg-gray-50"
          />
          <label className="block text-sm font-semibold text-gray-700 mb-1 flex items-center gap-2">
            <FaCalendarAlt className="text-red-500" /> Ngày hiến máu gần nhất
          </label>
          <input
            type="date"
            name="last_donation_date"
            value={formData.last_donation_date ? formData.last_donation_date.split('/').reverse().join('-') : ''}
            onChange={e => setFormData({ ...formData, last_donation_date: e.target.value ? e.target.value.split('-').reverse().join('/') : '' })}
            placeholder="01/01/2024"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-400 bg-gray-50"
          />
          <label className="block text-sm font-semibold text-gray-700 mb-1">Tình trạng sức khỏe (không bắt buộc)</label>
          <textarea
            name="health_status"
            value={formData.health_status}
            onChange={e => setFormData({ ...formData, health_status: e.target.value })}
            rows="3"
            placeholder="Mô tả tình trạng sức khỏe hiện tại của bạn..."
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-400 bg-gray-50"
          />
        </div>
        <div className="md:col-span-2 flex flex-col md:flex-row gap-4 mt-4">
          <div className="flex-1">
            <label className="block text-sm font-semibold text-gray-700 mb-1 flex items-center gap-2">
              <FaLock className="text-red-500" /> Mật khẩu *
            </label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={e => setFormData({ ...formData, password: e.target.value })}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-400 bg-gray-50"
            />
          </div>
          <div className="flex-1">
            <label className="block text-sm font-semibold text-gray-700 mb-1 flex items-center gap-2">
              <FaLock className="text-red-500" /> Xác nhận mật khẩu *
            </label>
            <input
              type="password"
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={e => setFormData({ ...formData, confirmPassword: e.target.value })}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-400 bg-gray-50"
            />
          </div>
        </div>
        <div className="md:col-span-2 mt-6 flex flex-col md:flex-row gap-4">
          <button
            type="button"
            className="bg-gray-200 text-gray-700 py-3 px-4 rounded-full text-lg font-bold shadow-md hover:bg-gray-300 transition-colors w-full md:w-auto mb-2 md:mb-0"
            onClick={() => setStep(0)}
          >
            Quay lại
          </button>
          <button
            type="submit"
            disabled={loading}
            className={`w-full bg-red-600 text-white py-3 px-4 rounded-full text-lg font-bold shadow-md hover:bg-red-700 transition-colors ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {loading ? 'Đang đăng ký...' : 'Đăng ký'}
          </button>
        </div>
        {error && <div className="md:col-span-2 bg-red-50 text-red-600 p-3 rounded-md mt-2 text-center font-medium">{error}</div>}
      </form>
    </div>
  );

  // Step 3: Xác thực tài khoản
  const renderStep3 = () => (
    <div className="bg-white rounded-2xl shadow-xl p-8 max-w-xl mx-auto">
      <Stepper />
      <h2 className="text-2xl font-bold text-red-700 mb-2">Xác thực tài khoản</h2>
      <p className="mb-4 text-gray-700">Vui lòng nhập mã OTP đã được gửi tới email <b>{registeredEmail}</b> để hoàn tất đăng ký.</p>
      <form onSubmit={handleVerifyOTP} className="flex flex-col gap-4">
        <input
          type="text"
          value={otp}
          onChange={e => setOtp(e.target.value)}
          placeholder="Nhập mã OTP"
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-400 bg-gray-50 text-center text-lg tracking-widest"
          maxLength={6}
          required
        />
        <div className="flex flex-col md:flex-row gap-4">
          <button
            type="button"
            className="bg-gray-200 text-gray-700 py-3 px-4 rounded-full text-lg font-bold shadow-md hover:bg-gray-300 transition-colors w-full md:w-auto"
            onClick={() => setStep(1)}
          >
            Quay lại
          </button>
          <button
            type="submit"
            disabled={otpLoading || otpSuccess}
            className={`w-full bg-red-600 text-white py-3 px-4 rounded-full text-lg font-bold shadow-md hover:bg-red-700 transition-colors ${otpLoading || otpSuccess ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {otpLoading ? 'Đang xác thực...' : 'Xác thực'}
          </button>
        </div>
        {otpError && <div className="bg-red-50 text-red-600 p-3 rounded-md text-center font-medium">{otpError}</div>}
        {otpSuccess && <div className="bg-green-50 text-green-600 p-3 rounded-md text-center font-medium">Xác thực thành công! Đang chuyển hướng...</div>}
      </form>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-8 px-2">
      <div className="max-w-3xl mx-auto w-full">
        {step === 0 ? renderStep1() : step === 1 ? renderStep2() : renderStep3()}
      </div>
      <AccountApprovalModal open={showApprovalModal} onClose={handleCloseApprovalModal} />
    </div>
  );
};

export default Register;
