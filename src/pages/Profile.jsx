import React, { useState, useEffect } from 'react';
import axios from 'axios';
import axiosApi from '../utils/axiosConfig';
import {
  FaUser,
  FaHistory,
  FaCog,
  FaBell,
  FaTrophy,
  FaCalendarCheck,
  FaHeart,
  FaMedal,
  FaEdit,
  FaSave,
  FaLock,
  FaCalendarAlt,
  FaCheckCircle,
  FaTimesCircle,
  FaTint,
  FaFlask,
  FaStar,
} from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import feedbackService from '../services/feedbackService';
import { memberService } from '../services/memberService';
import { resetPassword, forgotPassword } from '../services/passwordService';

const bloodGroupMap = {
  '1': 'A+', '2': 'A−', '3': 'B+', '4': 'B−', '5': 'AB+', '6': 'AB−', '7': 'O+', '8': 'O−',
  'A+': 'A+', 'A-': 'A−', 'B+': 'B+', 'B-': 'B−', 'AB+': 'AB+', 'AB-': 'AB−', 'O+': 'O+', 'O-': 'O−'
};

// Reverse mapping to convert blood type names back to IDs
const getBloodGroupId = (bloodType) => {
  if (!bloodType) return null;
  // First check if it's already an ID
  if (bloodGroupMap[bloodType] && ['1', '2', '3', '4', '5', '6', '7', '8'].includes(bloodType)) {
    return bloodType;
  }
  // Then check if it's a blood type name and find the corresponding ID
  for (const [id, name] of Object.entries(bloodGroupMap)) {
    if (name === bloodType && ['1', '2', '3', '4', '5', '6', '7', '8'].includes(id)) {
      return id;
    }
  }
  // If not found, return the original value
  return bloodType;
};

const formatDateForInput = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  // Check if the date is valid
  if (isNaN(date.getTime())) {
    return ''; // Return empty string for invalid dates
  }
  return date.toISOString().split('T')[0];
};

// Helper to format date as dd/mm/yyyy
const formatDateDDMMYYYY = (dateString) => {
  if (!dateString) return '';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return '';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
};

const mapProfileFromBackend = (data) => ({
  name: data.full_name || '',
  email: data.email || '',
  cccd: data.user_id || data.cccd || '',
  gender: data.gender || '',
  bloodType: data.blood_group_id ? bloodGroupMap[data.blood_group_id] || data.blood_group_id : null,
  weight: data.weight || '',
  healthStatus: data.health_status || '',
  dateOfBirth: formatDateForInput(data.birth_date),
  role: data.role || '',
  lastDonationDate: formatDateForInput(data.last_donation_date),
});

const mapProfileToBackend = (data) => ({
  full_name: data.name,
  email: data.email,
  user_id: data.cccd || '',
  gender: data.gender,
  blood_group_id: getBloodGroupId(data.bloodType),
  weight: data.weight,
  health_status: data.healthStatus,
  date_of_birth: data.dateOfBirth,
  role: data.role,
  last_donation_date: data.lastDonationDate,
});

// Helper function to calculate next donation date (3 months after last donation)
const calculateNextDonationDate = (lastDonationDate) => {
  if (!lastDonationDate) return null;
  const lastDate = new Date(lastDonationDate);
  const nextDate = new Date(lastDate);
  nextDate.setMonth(nextDate.getMonth() + 3);
  return nextDate.toISOString().split('T')[0];
};

// Helper function to check if user is eligible to donate
const isEligibleToDonate = (lastDonationDate) => {
  if (!lastDonationDate) return true; // No previous donation, eligible
  const nextDonationDate = calculateNextDonationDate(lastDonationDate);
  const today = new Date();
  const nextDate = new Date(nextDonationDate);
  return today >= nextDate;
};

// Helper function to get eligibility status and styling
const getEligibilityStatus = (lastDonationDate) => {
  if (!lastDonationDate) {
    return {
      text: 'Có thể hiến máu',
      className: 'text-green-600',
      bgClassName: 'bg-green-50'
    };
  }
  
  const eligible = isEligibleToDonate(lastDonationDate);
  if (eligible) {
    return {
      text: 'Có thể hiến máu',
      className: 'text-green-600',
      bgClassName: 'bg-green-50'
    };
  } else {
    const nextDate = calculateNextDonationDate(lastDonationDate);
    return {
      text: `Có thể hiến máu từ ${new Date(nextDate).toLocaleDateString('vi-VN')}`,
      className: 'text-orange-600',
      bgClassName: 'bg-orange-50'
    };
  }
};

// Helper function to format role display
const formatRole = (role) => {
  const roleMap = {
    'member': 'Thành viên',
    'staff': 'Nhân viên',
    'manager': 'Quản lý',
    'admin': 'Quản trị viên'
  };
  return roleMap[role] || role;
};

// Helper function to calculate total blood donated
const calculateTotalBloodDonated = (registrations) => {
  return registrations
    .filter(reg => reg.registration_status === 1 && reg.checkin_status === 1 && reg.units_collected > 0)
    .reduce((total, reg) => total + reg.units_collected, 0);
};

const Profile = () => {
  const { user } = useAuth();
  const { lastKnownStatus, isPolling } = useNotifications();
  const [activeTab, setActiveTab] = useState('profile');
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [userData, setUserData] = useState({
    name: '',
    email: '',
    cccd: '',
    gender: '',
    bloodType: '',
    weight: '',
    healthStatus: '',
    dateOfBirth: '',
    role: '',
    lastDonationDate: '',
  });
  const [registrations, setRegistrations] =    useState([]);
  // Remove achievements state
  // const [achievements, setAchievements] = useState([]);
  const [labTests, setLabTests] = useState([]);
  const [notifications, setNotifications] = useState(true);
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [bloodRequests, setBloodRequests] = useState([]);
  const [loadingBloodRequests, setLoadingBloodRequests] = useState(false);
  const [errorBloodRequests, setErrorBloodRequests] = useState('');
  const [bloodRequestSearch, setBloodRequestSearch] = useState('');
  const [myFeedback, setMyFeedback] = useState([]);
  const [loadingFeedback, setLoadingFeedback] = useState(false);
  const [errorFeedback, setErrorFeedback] = useState('');
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [roleRequestLoading, setRoleRequestLoading] = useState(false);
  const [roleRequestError, setRoleRequestError] = useState('');
  const [roleRequestSuccess, setRoleRequestSuccess] = useState('');
  const [desiredRole, setDesiredRole] = useState('');
  const [roleReason, setRoleReason] = useState('');

  // State cho modal đổi mật khẩu
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [cpEmail, setCpEmail] = useState('');
  const [cpOtpSent, setCpOtpSent] = useState(false);
  const [cpOtp, setCpOtp] = useState('');
  const [cpNew, setCpNew] = useState('');
  const [cpConfirm, setCpConfirm] = useState('');
  const [cpError, setCpError] = useState('');
  const [cpSuccess, setCpSuccess] = useState('');
  const [cpLoading, setCpLoading] = useState(false);

  useEffect(() => {
    fetchUserData();
    fetchRegistrationHistory();
    // Remove fetchAchievements();
    fetchLabTests();
    if (activeTab === 'bloodrequests') fetchBloodRequestHistory();
    if (activeTab === 'feedback') fetchMyFeedback();
  }, [activeTab]);

  const fetchUserData = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/profile', {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });
      setUserData(mapProfileFromBackend(response.data));
      setError(null);
    } catch (err) {
      setError('Failed to fetch profile data');
      console.error('Error fetching profile:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchRegistrationHistory = async () => {
    try {
      const response = await axios.get('/event-registrations/my', {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });
      setRegistrations(response.data);
      
      // Check if there's a successful donation and update last donation date
      const successfulDonations = response.data.filter(reg => 
        reg.registration_status === 1 && 
        reg.checkin_status === 1 && 
        reg.units_collected > 0
      );
      
      if (successfulDonations.length > 0) {
        // Get the most recent successful donation
        const latestDonation = successfulDonations.reduce((latest, current) => 
          new Date(current.donation_date) > new Date(latest.donation_date) ? current : latest
        );
        
        // Update the last donation date if it's more recent than current
        if (!userData.lastDonationDate || new Date(latestDonation.donation_date) > new Date(userData.lastDonationDate)) {
          setUserData(prev => ({
            ...prev,
            lastDonationDate: formatDateForInput(latestDonation.donation_date)
          }));
        }
      }
    } catch (err) {
      console.error('Error fetching registration history:', err);
    }
  };

  // Remove fetchAchievements function

  const fetchLabTests = async () => {
    try {
      const response = await axios.get('/labtest/me', {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });
      setLabTests(response.data);
    } catch (err) {
      console.error('Error fetching lab tests:', err);
    }
  };

  const fetchBloodRequestHistory = async () => {
    setLoadingBloodRequests(true);
    setErrorBloodRequests('');
    try {
      const res = await axiosApi.get('/blood-requests/my');
      setBloodRequests(res.data);
    } catch (err) {
      setErrorBloodRequests('Không thể tải lịch sử yêu cầu máu.');
    } finally {
      setLoadingBloodRequests(false);
    }
  };

  const fetchMyFeedback = async () => {
    setLoadingFeedback(true);
    setErrorFeedback('');
    try {
      const res = await feedbackService.getMyFeedback();
      setMyFeedback(res);
    } catch (err) {
      setErrorFeedback('Không thể tải phản hồi của bạn.');
    } finally {
      setLoadingFeedback(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setUserData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSaveProfile = async () => {
    try {
      setLoading(true);
      await axios.put('/profile', mapProfileToBackend(userData), {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });
      setIsEditing(false);
      alert('Thông tin đã được cập nhật thành công!');
      fetchUserData(); // Refresh data after save
    } catch (err) {
      setError('Failed to update profile');
      console.error('Error updating profile:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelAppointment = async (appointmentId) => {
    try {
      await axios.delete(`/appointments/${appointmentId}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });
      fetchAppointments();
      alert('Đã hủy lịch hẹn thành công!');
    } catch (err) {
      console.error('Error canceling appointment:', err);
      alert('Không thể hủy lịch hẹn. Vui lòng thử lại sau.');
    }
  };

  const handleRescheduleAppointment = async (appointmentId) => {
    // Implement rescheduling logic
    alert('Chức năng đổi lịch hẹn đang được phát triển');
  };

  const handleRoleRequest = async (e) => {
    e.preventDefault();
    setRoleRequestLoading(true);
    setRoleRequestError('');
    setRoleRequestSuccess('');
    try {
      await memberService.requestRoleUpdate(desiredRole, roleReason);
      setRoleRequestSuccess('Yêu cầu cập nhật vai trò đã được gửi thành công!');
      setShowRoleModal(false);
    } catch (err) {
      setRoleRequestError('Không thể gửi yêu cầu. Vui lòng thử lại sau.');
    } finally {
      setRoleRequestLoading(false);
    }
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setCpError('');
    setCpSuccess('');
    setCpLoading(true);
    const result = await forgotPassword(cpEmail);
    setCpLoading(false);
    if (result.success) {
      setCpOtpSent(true);
      setCpSuccess('Mã OTP đã được gửi đến email của bạn.');
    } else {
      setCpError(result.error);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setCpError('');
    setCpSuccess('');
    if (cpNew !== cpConfirm) {
      setCpError('Mật khẩu xác nhận không khớp');
      return;
    }
    setCpLoading(true);
    const result = await resetPassword({ email: cpEmail, otp: cpOtp, new_password: cpNew });
    setCpLoading(false);
    if (result.success) {
      setCpSuccess('Đổi mật khẩu thành công!');
      setTimeout(() => {
        setShowChangePassword(false);
        setCpEmail(''); setCpOtp(''); setCpNew(''); setCpConfirm(''); setCpOtpSent(false);
        setCpError(''); setCpSuccess('');
      }, 2000);
    } else {
      setCpError(result.error);
    }
  };

  if (loading && !userData) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="text-red-500">{error}</div>
      </div>
    );
  }

  if (user && user.role === 'admin') {
    // Admin cannot view the profile page
    return null;
  }

  const renderProfile = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Thông Tin Cá Nhân</h2>
        <div className="flex gap-2">
          {!isEditing && (
            <button
              onClick={() => setIsEditing(true)}
              className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
            >
              <FaEdit />
              Chỉnh Sửa
            </button>
          )}
          {isEditing && (
            <button
              onClick={handleSaveProfile}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
            >
              <FaSave />
              Lưu
            </button>
          )}
          {isEditing && (
            <button
              onClick={() => { setIsEditing(false); fetchUserData(); }}
              className="flex items-center gap-2 px-4 py-2 bg-gray-400 text-white rounded-lg hover:bg-gray-500 transition"
            >
              Hủy
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="text-red-500 mb-2">{error}</div>
      )}

      {/* Summary Section */}
      <div className="bg-gradient-to-r from-red-50 to-pink-50 p-4 rounded-lg mb-6">
        {user && user.role === 'member' ? (
          <div className="flex justify-center gap-6 py-4">
            <div className="bg-white rounded-2xl shadow flex flex-col items-center px-4 py-3 mx-1 min-w-[120px]">
              <FaTint className="text-xl text-red-600 mb-1" />
              <div className="text-lg font-bold text-red-600">{registrations.filter(reg => reg.registration_status === 1 && reg.checkin_status === 1 && reg.units_collected > 0).length}</div>
              <div className="text-sm text-gray-600 mt-1">Lần hiến máu</div>
            </div>
            <div className="bg-white rounded-2xl shadow flex flex-col items-center px-4 py-3 mx-1 min-w-[120px]">
              <FaHeart className="text-xl text-red-600 mb-1" />
              <div className="text-lg font-bold text-red-600">{calculateTotalBloodDonated(registrations)} ml</div>
              <div className="text-sm text-gray-600 mt-1">Tổng lượng máu</div>
            </div>
            <div className="bg-white rounded-2xl shadow flex flex-col items-center px-4 py-3 mx-1 min-w-[120px]">
              <FaCalendarCheck className="text-xl text-red-600 mb-1" />
              <div className={`text-lg font-semibold ${getEligibilityStatus(userData?.lastDonationDate).className}`}>{getEligibilityStatus(userData?.lastDonationDate).text}</div>
              <div className="text-sm text-gray-600 mt-1">Trạng thái hiến máu</div>
            </div>
            <div className="bg-white rounded-2xl shadow flex flex-col items-center px-4 py-3 mx-1 min-w-[120px]">
              <FaUser className="text-xl text-red-600 mb-1" />
              <div className="text-lg font-bold text-red-600">{userData?.bloodType || 'Chưa cập nhật'}</div>
              <div className="text-sm text-gray-600 mt-1">Nhóm máu</div>
            </div>
          </div>
        ) : (
          <div className="flex justify-center gap-6 py-4">
            <div className="bg-white rounded-2xl shadow flex flex-col items-center px-4 py-3 mx-1 min-w-[120px]">
              <FaTint className="text-xl text-red-600 mb-1" />
              <div className="text-lg font-bold text-red-600">{registrations.filter(reg => reg.registration_status === 1 && reg.checkin_status === 1 && reg.units_collected > 0).length}</div>
              <div className="text-sm text-gray-600 mt-1">Lần hiến máu</div>
            </div>
            <div className="bg-white rounded-2xl shadow flex flex-col items-center px-4 py-3 mx-1 min-w-[120px]">
              <FaHeart className="text-xl text-red-600 mb-1" />
              <div className="text-lg font-bold text-red-600">{calculateTotalBloodDonated(registrations)} ml</div>
              <div className="text-sm text-gray-600 mt-1">Tổng lượng máu</div>
            </div>
            <div className="bg-white rounded-2xl shadow flex flex-col items-center px-4 py-3 mx-1 min-w-[120px]">
              <FaUser className="text-xl text-red-600 mb-1" />
              <div className="text-lg font-bold text-red-600">{userData?.bloodType || 'Chưa cập nhật'}</div>
              <div className="text-sm text-gray-600 mt-1">Nhóm máu</div>
            </div>
          </div>
        )}
      </div>

      {/* Role Change Request Status Notification */}
      {lastKnownStatus && (
        <div className={`p-4 rounded-lg mb-6 ${
          lastKnownStatus === 'pending' ? 'bg-yellow-50 border border-yellow-200' :
          lastKnownStatus === 'completed' ? 'bg-green-50 border border-green-200' :
          lastKnownStatus === 'rejected' ? 'bg-red-50 border border-red-200' :
          'bg-gray-50 border border-gray-200'
        }`}>
          <div className="flex items-center gap-3">
            <FaBell className={`text-xl ${
              lastKnownStatus === 'pending' ? 'text-yellow-600' :
              lastKnownStatus === 'completed' ? 'text-green-600' :
              lastKnownStatus === 'rejected' ? 'text-red-600' :
              'text-gray-600'
            } ${isPolling ? 'animate-pulse' : ''}`} />
            <div>
              <h3 className="font-semibold text-gray-800">
                {lastKnownStatus === 'pending' ? 'Yêu cầu thay đổi vai trò đang chờ duyệt' :
                 lastKnownStatus === 'completed' ? 'Yêu cầu thay đổi vai trò đã được chấp thuận' :
                 lastKnownStatus === 'rejected' ? 'Yêu cầu thay đổi vai trò đã bị từ chối' :
                 'Trạng thái yêu cầu thay đổi vai trò'}
              </h3>
              <p className="text-sm text-gray-600">
                {lastKnownStatus === 'pending' ? 'Yêu cầu của bạn đang được quản trị viên xem xét. Bạn sẽ được thông báo khi có kết quả.' :
                 lastKnownStatus === 'completed' ? 'Chúc mừng! Vai trò của bạn đã được cập nhật. Bạn có thể cần đăng xuất và đăng nhập lại để thấy thay đổi.' :
                 lastKnownStatus === 'rejected' ? 'Yêu cầu của bạn đã bị từ chối. Bạn có thể gửi yêu cầu mới nếu cần thiết.' :
                 'Không có yêu cầu thay đổi vai trò nào đang chờ xử lý.'}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">CCCD</label>
            <input
              type="text"
              name="cccd"
              value={userData?.cccd || ''}
              onChange={handleInputChange}
              disabled={true}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 bg-gray-100 cursor-not-allowed"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Họ và Tên</label>
            <input
              type="text"
              name="name"
              value={userData?.name || ''}
              onChange={handleInputChange}
              disabled={!isEditing}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 bg-white"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Email</label>
            <input
              type="email"
              name="email"
              value={userData?.email || ''}
              onChange={handleInputChange}
              disabled={!isEditing}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 bg-white"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Ngày Sinh</label>
            {isEditing ? (
              <input
                type="date"
                name="dateOfBirth"
                value={userData?.dateOfBirth || ''}
                onChange={handleInputChange}
                disabled={!isEditing}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 bg-white"
              />
            ) : (
              <div className="mt-1 block w-full rounded-md border-gray-300 bg-gray-100 px-3 py-2">
                {formatDateDDMMYYYY(userData?.dateOfBirth)}
              </div>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Vai Trò</label>
            <input
              type="text"
              name="role"
              value={formatRole(userData?.role) || ''}
              disabled={true}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 bg-gray-100 cursor-not-allowed"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Tình Trạng Sức Khỏe</label>
            <input
              type="text"
              name="healthStatus"
              value={userData?.healthStatus || ''}
              onChange={handleInputChange}
              disabled={!isEditing}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 bg-white"
            />
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Giới Tính</label>
            <select
              name="gender"
              value={userData?.gender || ''}
              onChange={handleInputChange}
              disabled={!isEditing}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 bg-white"
            >
              <option value="male">Nam</option>
              <option value="female">Nữ</option>
              <option value="other">Khác</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Nhóm Máu</label>
            <select
              name="bloodType"
              value={userData?.bloodType || ''}
              onChange={handleInputChange}
              disabled={!isEditing}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 bg-white"
            >
              <option value="">Không rõ</option>
              <option value="A+">A+</option>
              <option value="A−">A−</option>
              <option value="B+">B+</option>
              <option value="B−">B−</option>
              <option value="AB+">AB+</option>
              <option value="AB−">AB−</option>
              <option value="O+">O+</option>
              <option value="O−">O−</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Cân Nặng (kg)</label>
            <input
              type="number"
              name="weight"
              value={userData?.weight || ''}
              onChange={handleInputChange}
              disabled={!isEditing}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 bg-white"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Ngày Hiến Máu Gần Nhất</label>
            <input
              type="date"
              name="lastDonationDate"
              value={userData?.lastDonationDate || ''}
              onChange={handleInputChange}
              disabled={!isEditing}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 bg-white"
            />
          </div>
          {user && user.role === 'member' && (
            <div>
              <label className="block text-sm font-medium text-gray-700">Ngày Chuẩn Bị Hiến Máu Tiếp Theo</label>
              <input
                type="date"
                value={calculateNextDonationDate(userData?.lastDonationDate) || ''}
                disabled={true}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 bg-gray-100 cursor-not-allowed"
              />
              <div className={`mt-2 p-2 rounded-md ${getEligibilityStatus(userData?.lastDonationDate).bgClassName}`}>
                <p className={`text-sm font-medium ${getEligibilityStatus(userData?.lastDonationDate).className}`}>
                  {getEligibilityStatus(userData?.lastDonationDate).text}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {userData?.lastDonationDate ? 
                    'Thời gian chờ giữa các lần hiến máu: 3 tháng' : 
                    'Chưa có lịch sử hiến máu'
                  }
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* {showRoleModal && (
        <div className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded shadow-lg w-full max-w-md">
            <h2 className="text-xl font-bold mb-4">Yêu cầu cập nhật vai trò</h2>
            <form onSubmit={handleRoleRequest} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Chọn vai trò mong muốn</label>
                <select
                  value={desiredRole}
                  onChange={e => setDesiredRole(e.target.value)}
                  required
                  className="w-full border rounded px-3 py-2"
                >
                  <option value="">-- Chọn vai trò --</option>
                  <option value="member">Thành viên</option>
                  <option value="staff">Nhân viên</option>
                  <option value="manager">Quản lý</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Lý do</label>
                <textarea
                  value={roleReason}
                  onChange={e => setRoleReason(e.target.value)}
                  required
                  className="w-full border rounded px-3 py-2"
                  rows={3}
                  placeholder="Nhập lý do bạn muốn cập nhật vai trò"
                />
              </div>
              {roleRequestError && <div className="text-red-500">{roleRequestError}</div>}
              {roleRequestSuccess && <div className="text-green-500">{roleRequestSuccess}</div>}
              <div className="flex gap-2 mt-4">
                <button type="submit" disabled={roleRequestLoading} className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition">
                  {roleRequestLoading ? 'Đang gửi...' : 'Gửi yêu cầu'}
                </button>
                <button type="button" onClick={() => setShowRoleModal(false)} className="px-4 py-2 bg-gray-400 text-white rounded hover:bg-gray-500 transition">
                  Hủy
                </button>
              </div>
            </form>
          </div>
        </div>
      )} */}
    </div>
  );

  const registrationStatusMap = {
    1: { text: 'Đã đăng ký', className: 'bg-blue-100 text-blue-800' },
    2: { text: 'Đã hủy', className: 'bg-red-100 text-red-800' },
    3: { text: 'Đã tham gia', className: 'bg-green-100 text-green-800' },
    0: { text: 'Đang chờ duyệt', className: 'bg-yellow-100 text-yellow-800' },
  };
  const getRegistrationStatus = (status) => {
    return registrationStatusMap[status] || { text: 'Không rõ', className: 'bg-gray-100 text-gray-800' };
  };

  const renderRegistrationHistory = () => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Lịch Sử Đăng Ký Hiến Máu</h2>
      {registrations.length === 0 ? (
        <div className="text-center py-12">
            <FaHistory className="mx-auto text-4xl text-gray-400" />
            <p className="mt-4 text-gray-500">Chưa có lịch sử đăng ký hiến máu.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {registrations
            .filter(reg => reg.registration_status === 1)
            .map((reg) => {
            const statusInfo = getRegistrationStatus(reg.registration_status);
            const isSuccessfulDonation = reg.checkin_status === 1 && reg.units_collected > 0;
            return (
              <div key={reg.registration_event_id} className={`bg-white p-4 rounded-lg shadow-md border ${isSuccessfulDonation ? 'border-green-200' : 'border-gray-200'} flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4`}>
                <div className="flex-grow">
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="text-lg font-semibold text-gray-800">{reg.event_name || 'Tên sự kiện không rõ'}</h3>
                    {isSuccessfulDonation && (
                      <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded-full font-medium">
                        Hiến máu thành công
                      </span>
                    )}
                  </div>
                  <div className="text-sm text-gray-600 mt-2 space-y-1">
                      <p className="flex items-center gap-2">
                          <FaCalendarAlt />
                          <span>Ngày diễn ra: {new Date(reg.donation_date).toLocaleDateString('vi-VN')}</span>
                      </p>
                      <p className="flex items-center gap-2">
                          {reg.checkin_status === 1 ? <FaCheckCircle className="text-green-500" /> : <FaTimesCircle className="text-gray-400" />}
                          <span>
                            Trạng thái check-in: {reg.checkin_status === 1 ? 'Đã check-in' : 'Chưa check-in'}
                          </span>
                      </p>
                      <p className="flex items-center gap-2">
                          <FaTint className={reg.units_collected > 0 ? "text-red-500" : "text-gray-400"} />
                          <span>Lượng máu đã hiến: {reg.units_collected > 0 ? `${reg.units_collected} ml` : 'Chưa hiến máu'}</span>
                      </p>
                  </div>
                </div>
                <div className="mt-2 sm:mt-0">
                  <span className={`px-3 py-1 inline-flex text-sm leading-5 font-semibold rounded-full ${statusInfo.className}`}>
                    {statusInfo.text}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  // Status mapping for blood requests
  const bloodRequestStatusMap = {
    0: 'Đang chờ duyệt',
    1: 'Đã được duyệt',
    2: 'Đã bị từ chối',
    3: 'Đã nhận máu xong',
    4: 'Nhận máu thất bại',
  };
  const renderBloodRequestHistory = () => {
    // Filter bloodRequests by search term (all fields as string)
    const filteredRequests = bloodRequests.filter((req) => {
      const search = bloodRequestSearch.toLowerCase();
      // Helper to safely lowercase any value
      const safeLower = (val) => typeof val === 'string' ? val.toLowerCase() : (val !== undefined && val !== null ? String(val).toLowerCase() : '');
      // Get status as text for searching
      const statusText = bloodRequestStatusMap[req.status] ? bloodRequestStatusMap[req.status].toLowerCase() : safeLower(req.status);
      return (
        (req.request_date && new Date(req.request_date).toLocaleDateString('vi-VN').toLowerCase().includes(search)) ||
        safeLower(bloodGroupMap[req.blood_group_id] || req.blood_group_id).includes(search) ||
        safeLower(req.component_type).includes(search) ||
        (req.units_required + '').includes(search) ||
        (req.urgency_text === 'Khẩn cấp' || req.urgency_level === 2 ? 'khẩn cấp' : 'bình thường').includes(search) ||
        statusText.includes(search) ||
        safeLower(req.notes).includes(search)
      );
    });
    return (
      <div className="space-y-6">
        <h2 className="text-2xl font-bold">Lịch Sử Yêu Cầu Nhận Máu</h2>
        <div className="mb-4 flex justify-end">
          <input
            type="text"
            value={bloodRequestSearch}
            onChange={e => setBloodRequestSearch(e.target.value)}
            placeholder="Tìm kiếm theo ngày, nhóm máu, thành phần, trạng thái..."
            className="w-full md:w-1/3 px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        {loadingBloodRequests ? (
          <div>Đang tải...</div>
        ) : errorBloodRequests ? (
          <div className="text-red-500">{errorBloodRequests}</div>
        ) : filteredRequests.length === 0 ? (
          <div>Không tìm thấy yêu cầu máu nào phù hợp.</div>
        ) : (
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2">Ngày yêu cầu</th>
                <th className="px-4 py-2">Nhóm máu</th>
                <th className="px-4 py-2">Thành phần</th>
                <th className="px-4 py-2">Số lượng</th>
                <th className="px-4 py-2">Mức độ</th>
                <th className="px-4 py-2">Trạng thái</th>
                <th className="px-4 py-2">Ghi chú</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredRequests.map((req) => (
                <tr key={req.request_id}>
                  <td className="px-4 py-2">{req.request_date ? new Date(req.request_date).toLocaleDateString('vi-VN') : '-'}</td>
                  <td className="px-4 py-2">{bloodGroupMap[req.blood_group_id] || req.blood_group_id}</td>
                  <td className="px-4 py-2">{req.component_type}</td>
                  <td className="px-4 py-2">{req.units_required}</td>
                  <td className="px-4 py-2">{req.urgency_text || (req.urgency_level === 2 ? 'Khẩn cấp' : 'Bình thường')}</td>
                  <td className="px-4 py-2">{bloodRequestStatusMap[req.status] ?? req.status}</td>
                  <td className="px-4 py-2">{req.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    );
  };

  const renderMyFeedback = () => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Phản hồi của tôi về sự kiện</h2>
      {loadingFeedback ? (
        <div>Đang tải...</div>
      ) : errorFeedback ? (
        <div className="text-red-500">{errorFeedback}</div>
      ) : myFeedback.length === 0 ? (
        <div>Bạn chưa gửi phản hồi nào cho sự kiện.</div>
      ) : (
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-2">Tên sự kiện</th>
              <th className="px-4 py-2">Ngày gửi</th>
              <th className="px-4 py-2">Đánh giá</th>
              <th className="px-4 py-2">Ghi chú</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {myFeedback.map(fb => (
              <tr key={fb.id || fb.report_id || fb.donationreport_id || fb.feedback_id}>
                <td className="px-4 py-2">{fb.event_name || fb.event_id}</td>
                <td className="px-4 py-2">{fb.connected_at ? new Date(fb.connected_at).toLocaleDateString('vi-VN') : '-'}</td>
                <td className="px-4 py-2">
                  {fb.rating ? (
                    <span className="text-yellow-400 align-middle">
                      {Array.from({ length: fb.rating }, (_, i) => (
                        <FaStar key={i} className="inline-block text-yellow-400 text-base" />
                      ))}
                    </span>
                  ) : '-'}
                </td>
                <td className="px-4 py-2">{fb.notes || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );

  const renderLabTests = () => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Kết Quả Xét Nghiệm</h2>
      {labTests.length === 0 ? (
        <div className="text-center py-12">
          <FaFlask className="mx-auto text-4xl text-gray-400" />
          <p className="mt-4 text-gray-500">Chưa có kết quả xét nghiệm nào.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {labTests.map((test) => (
            <div key={test.lab_test_id} className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-800">
                    Xét nghiệm ngày {new Date(test.test_date).toLocaleDateString('vi-VN')}
                  </h3>
                  <p className="text-sm text-gray-600">
                    Lượng máu hiến: {test.units_collected || 0} ml
                  </p>
                </div>
                <span className={`px-3 py-1 text-sm font-semibold rounded-full ${
                  test.status_result_blood === 1 
                    ? 'bg-green-100 text-green-800' 
                    : 'bg-red-100 text-red-800'
                }`}>
                  {test.status_result_blood === 1 ? 'Đạt tiêu chuẩn' : 'Không đạt tiêu chuẩn'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Thông tin cơ bản */}
                <div className="space-y-3">
                  <h4 className="font-semibold text-gray-700 border-b pb-2">Thông tin cơ bản</h4>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Nhóm máu:</span>
                      <span className="font-medium">{((test.group_name || '') + (test.rh_factor || '')) || 'Chưa xác định'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Hemoglobin:</span>
                      <span className={`font-medium ${test.hemoglobin < 12.5 ? 'text-red-600' : 'text-green-600'}`}>
                        {test.hemoglobin} g/dL
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Hematocrit:</span>
                      <span className={`font-medium ${test.hematocrit < 38 ? 'text-red-600' : 'text-green-600'}`}>
                        {test.hematocrit}%
                      </span>
                    </div>
                  </div>
                </div>

                {/* Kết quả xét nghiệm bệnh */}
                <div className="space-y-3">
                  <h4 className="font-semibold text-gray-700 border-b pb-2">Xét nghiệm bệnh truyền nhiễm</h4>
                  <div className="space-y-2">
                    {[
                      { label: 'HIV', value: test.hiv_result },
                      { label: 'Viêm gan B', value: test.hbv_result },
                      { label: 'Viêm gan C', value: test.hcv_result },
                      { label: 'Giang mai', value: test.syphilis_result },
                      { label: 'Sốt rét', value: test.malaria_result },
                      { label: 'NAT', value: test.nat_result }
                    ].map((item) => (
                      <div key={item.label} className="flex justify-between">
                        <span className="text-gray-600">{item.label}:</span>
                        <span className={`font-medium ${
                          item.value === 'Dương tính' || item.value === 'Phát hiện' || item.value === 'Positive'
                            ? 'text-red-600'
                            : 'text-green-600'
                        }`}>
                          {item.value || 'Chưa có kết quả'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {test.notes && (
                <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                  <h4 className="font-semibold text-gray-700 mb-2">Ghi chú:</h4>
                  <p className="text-gray-600">{test.notes}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderSettings = () => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Cài Đặt</h2>
      
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Thông Báo</h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Thông Báo Chung</p>
              <p className="text-sm text-gray-500">Nhận thông báo về sự kiện và cập nhật</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={notifications}
                onChange={(e) => setNotifications(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-red-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600"></div>
            </label>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Thông Báo Email</p>
              <p className="text-sm text-gray-500">Nhận thông báo qua email</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={emailNotifications}
                onChange={(e) => setEmailNotifications(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-red-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600"></div>
            </label>
          </div>
        </div>

        <div className="pt-6">
          <h3 className="text-lg font-semibold mb-4">Bảo Mật</h3>
          <button
            className="flex items-center gap-2 px-4 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-900 transition"
            onClick={() => { setShowChangePassword(true); setCpEmail(userData.email); }}
          >
            <FaLock />
            Đổi Mật Khẩu
          </button>
        </div>
      </div>
      {showChangePassword && (
        <div className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded shadow-lg w-full max-w-md">
            <h2 className="text-xl font-bold mb-4">Đổi mật khẩu</h2>
            <form onSubmit={cpOtpSent ? handleChangePassword : handleSendOtp} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  value={cpEmail}
                  onChange={e => setCpEmail(e.target.value)}
                  required
                  className="w-full border rounded px-3 py-2"
                  disabled={cpOtpSent}
                />
              </div>
              {cpOtpSent && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Mã OTP</label>
                    <input
                      type="text"
                      value={cpOtp}
                      onChange={e => setCpOtp(e.target.value)}
                      required
                      className="w-full border rounded px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Mật khẩu mới</label>
                    <input
                      type="password"
                      value={cpNew}
                      onChange={e => setCpNew(e.target.value)}
                      required
                      className="w-full border rounded px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Xác nhận mật khẩu mới</label>
                    <input
                      type="password"
                      value={cpConfirm}
                      onChange={e => setCpConfirm(e.target.value)}
                      required
                      className="w-full border rounded px-3 py-2"
                    />
                  </div>
                </>
              )}
              {cpError && <div className="text-red-500">{cpError}</div>}
              {cpSuccess && <div className="text-green-500">{cpSuccess}</div>}
              <div className="flex gap-2 mt-4">
                <button
                  type="submit"
                  disabled={cpLoading}
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition"
                >
                  {cpLoading ? 'Đang xử lý...' : cpOtpSent ? 'Đổi mật khẩu' : 'Gửi mã OTP'}
                </button>
                <button
                  type="button"
                  onClick={() => { setShowChangePassword(false); setCpEmail(''); setCpOtp(''); setCpNew(''); setCpConfirm(''); setCpOtpSent(false); setCpError(''); setCpSuccess(''); }}
                  className="px-4 py-2 bg-gray-400 text-white rounded hover:bg-gray-500 transition"
                >
                  Hủy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );

  if (user && (user.role === 'manager' || user.role === 'staff')) {
    // Only show info card for manager, staff (wider)
    return (
      <div className="container mx-auto max-w-3xl px-4 py-8">
        <div className="bg-white rounded-lg shadow-md p-6">
          {renderProfile()}
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row gap-8">
        {/* Sidebar */}
        <div className="md:w-64 flex-shrink-0">
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex flex-col items-center mb-6">
              <div className="w-24 h-24 bg-red-100 rounded-full flex items-center justify-center mb-4">
                <FaUser className="text-4xl text-red-600" />
              </div>
              <h2 className="text-xl font-semibold">{userData?.name}</h2>
              <p className="text-gray-600">{userData?.bloodType ? userData.bloodType : 'Không rõ'}</p>
            </div>

            <nav className="space-y-2">
              <button
                onClick={() => setActiveTab('profile')}
                className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg transition ${
                  activeTab === 'profile' ? 'bg-red-600 text-white' : 'hover:bg-red-50'
                }`}
              >
                <FaUser />
                Thông Tin Cá Nhân
              </button>
              <button
                onClick={() => setActiveTab('registration')}
                className={`w-full flex items-center justify-start text-left gap-3 px-3 py-2 rounded-lg transition ${
                  activeTab === 'registration' ? 'bg-red-600 text-white' : 'hover:bg-red-50'
                }`}
              >
                <FaHistory />
                Lịch Sử Đăng Ký Hiến Máu
              </button>
              <button
                onClick={() => setActiveTab('bloodrequests')}
                className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg transition ${
                  activeTab === 'bloodrequests' ? 'bg-red-600 text-white' : 'hover:bg-red-50'
                }`}
              >
                <FaTint />
                Lịch Sử Yêu Cầu Nhận Máu
              </button>
              <button
                onClick={() => setActiveTab('feedback')}
                className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg transition ${
                  activeTab === 'feedback' ? 'bg-red-600 text-white' : 'hover:bg-red-50'
                }`}
              >
                <FaTrophy />
                Phản hồi sự kiện
              </button>

              <button
                onClick={() => setActiveTab('labtests')}
                className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg transition ${
                  activeTab === 'labtests' ? 'bg-red-600 text-white' : 'hover:bg-red-50'
                }`}
              >
                <FaFlask />
                Kết Quả Xét Nghiệm
              </button>
              <button
                onClick={() => setActiveTab('settings')}
                className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg transition ${
                  activeTab === 'settings' ? 'bg-red-600 text-white' : 'hover:bg-red-50'
                }`}
              >
                <FaCog />
                Cài Đặt
              </button>
            </nav>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1">
          <div className="bg-white rounded-lg shadow-md p-6">
            {activeTab === 'profile' && renderProfile()}
            {activeTab === 'registration' && renderRegistrationHistory()}
            {activeTab === 'bloodrequests' && renderBloodRequestHistory()}
            {activeTab === 'feedback' && renderMyFeedback()}
            {activeTab === 'labtests' && renderLabTests()}
            {activeTab === 'settings' && renderSettings()}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile; 