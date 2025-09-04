import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FaMapMarkerAlt,
  FaCalendarAlt,
  FaClock,
  FaUsers,
  FaHospital,
  FaPhoneAlt,
  FaEnvelope,
  FaTimes,
  FaCheckCircle,
  FaExclamationCircle,
  FaStar,
  FaSearch,
  FaExclamationTriangle,
  FaUserCheck,
  FaUserTimes,
  FaTint,
  FaShare,
  FaUser,
  FaWeight
} from 'react-icons/fa';
import axios from '../utils/axiosConfig';
import { useAuth } from '../context/AuthContext';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const Events = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const searchQuery = searchParams.get('search') || '';
  const { user } = useAuth();
  const [myRegistrations, setMyRegistrations] = useState([]);
  const [searchInput, setSearchInput] = useState(searchQuery);
  const [registrationLoading, setRegistrationLoading] = useState(false);
  const [totalUnitsByEvent, setTotalUnitsByEvent] = useState({});
  const [modalEvent, setModalEvent] = useState(null);
  const [modalRegistrations, setModalRegistrations] = useState([]);
  const [modalRegLoading, setModalRegLoading] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [profileInfo, setProfileInfo] = useState(null);
  const [pendingEvent, setPendingEvent] = useState(null);
  const [feedbackRating, setFeedbackRating] = useState(0);
  const [feedbackNotes, setFeedbackNotes] = useState('');
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState('');
  // Add state to store registration counts by event
  const [registrationCountsByEvent, setRegistrationCountsByEvent] = useState({});

  const bloodGroupMap = {
    '1': 'A+', '2': 'A−', '3': 'B+', '4': 'B−', '5': 'AB+', '6': 'AB−', '7': 'O+', '8': 'O−',
    'A+': 'A+', 'A-': 'A−', 'B+': 'B+', 'B-': 'B−', 'AB+': 'AB+', 'AB-': 'AB−', 'O+': 'O+', 'O-': 'O−'
  };

  const DEFAULT_EVENT_IMAGE = 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80';

  // Helper to get full image URL
  const getEventImageUrl = (url) => {
    if (!url) return DEFAULT_EVENT_IMAGE;
    if (url.startsWith('/uploads')) return `http://localhost:3000${url}`;
    return url;
  };

  // Fetch events based on search query
  const fetchEvents = async (search = '') => {
    try {
      setLoading(true);
      let response;
      if (search.trim()) {
        response = await axios.get(`/donation-events/events/search?name=${encodeURIComponent(search.trim())}`);
      } else {
        response = await axios.get('/donation-events');
      }
      setEvents(Array.isArray(response.data) ? response.data : []);
      setError(null);
    } catch (err) {
      console.error('Error fetching events:', err);
      if (err.response?.status === 404) {
        setEvents([]);
        setError('Không tìm thấy sự kiện nào phù hợp.');
      } else {
        setError('Không thể tải danh sách sự kiện. Vui lòng thử lại sau.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Fetch user's registrations
  const fetchMyRegistrations = async () => {
    if (!user) return;
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('/event-registrations/my', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMyRegistrations(response.data);
    } catch (err) {
      console.error('Error fetching registrations:', err);
    }
  };

  // Fetch tổng lượng máu đã thu cho tất cả sự kiện
  const fetchTotalUnits = async (eventsList) => {
    const results = {};
    await Promise.all(eventsList.map(async (event) => {
      try {
        const res = await axios.get(`/event-registrations/total-units/${event.event_id}`);
        results[event.event_id] = res.data.total_units_collected;
      } catch {
        results[event.event_id] = 0;
      }
    }));
    setTotalUnitsByEvent(results);
  };

  // Fetch registration counts for all events
  const fetchRegistrationCounts = async (eventsList) => {
    const results = {};
    await Promise.all(eventsList.map(async (event) => {
      try {
        const res = await axios.get(`/event-registrations/${event.event_id}`);
        results[event.event_id] = Array.isArray(res.data) ? res.data.length : 0;
      } catch {
        results[event.event_id] = 0;
      }
    }));
    setRegistrationCountsByEvent(results);
  };

  // useEffect for fetching events and myRegistrations
  useEffect(() => {
    fetchEvents(searchQuery);
    fetchMyRegistrations();
    // eslint-disable-next-line
  }, [searchQuery, user]);

  // useEffect for fetching registration counts and total units after events are loaded
  useEffect(() => {
    if (events && events.length > 0) {
      fetchTotalUnits(events);
      fetchRegistrationCounts(events);
    }
    // eslint-disable-next-line
  }, [events]);

  // Handle search
  const handleSearch = (e) => {
    e.preventDefault();
    if (searchInput.trim()) {
      setSearchParams({ search: searchInput.trim() });
    } else {
      setSearchParams({});
    }
  };

  // Get registration status for an event
  const getRegistrationStatus = (eventId) => {
    const registration = myRegistrations.find(reg => reg.event_id === eventId);
    if (!registration) return null;
    return {
      status: registration.registration_status,
      checkin: registration.checkin_status,
      units: registration.units_collected
    };
  };

  // Handle registration/cancellation
  const handleRegistration = async (event) => {
    if (!user) {
      toast.info('Vui lòng đăng nhập để đăng ký hiến máu');
      return;
    }
    console.log('event_id gửi lên:', event.event_id);

    setRegistrationLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post('/event-registrations/register',
        { event_id: event.event_id },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(response.data.message);
      fetchMyRegistrations(); // Refresh registrations
    } catch (err) {
      console.log('Lỗi backend:', err.response?.data);
      const errorMessage = err.response?.data?.message || 'Có lỗi xảy ra khi đăng ký. Vui lòng thử lại sau.';
      toast.error(errorMessage);
    } finally {
      setRegistrationLoading(false);
    }
  };

  // Check if event is urgent
  const isUrgentEvent = (event) => {
    return event.is_urgent === 1;
  };

  // Check if registration deadline has passed
  const isDeadlinePassed = (deadline) => {
    if (!deadline) return false;
    const deadlineDate = new Date(deadline);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today > deadlineDate;
  };

  // Check if donation date has passed
  const isDonationDatePassed = (donationDate) => {
    const eventDate = new Date(donationDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today > eventDate;
  };

  // Get status badge for event
  const getEventStatusBadge = (event) => {
    if (isUrgentEvent(event)) {
      return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
        <FaExclamationTriangle className="mr-1" />
        Khẩn cấp
      </span>;
    }
    if (isDonationDatePassed(event.donation_date)) {
      return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
        Đã kết thúc
      </span>;
    }
    if (isDeadlinePassed(event.registration_deadline)) {
      return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
        Hết hạn đăng ký
      </span>;
    }
    return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
      Đang diễn ra
    </span>;
  };

  // Get registration button text and status
  const getRegistrationButton = (event) => {
    const registration = getRegistrationStatus(event.event_id);

    if (isDonationDatePassed(event.donation_date)) {
      return {
        text: 'Sự kiện đã kết thúc',
        disabled: true,
        className: 'bg-gray-300 text-gray-500 cursor-not-allowed'
      };
    }

    if (isDeadlinePassed(event.registration_deadline)) {
      return {
        text: 'Hết hạn đăng ký',
        disabled: true,
        className: 'bg-gray-300 text-gray-500 cursor-not-allowed'
      };
    }

    if (!user) {
      return {
        text: 'Đăng nhập để đăng ký',
        disabled: true,
        className: 'bg-gray-300 text-gray-500 cursor-not-allowed'
      };
    }

    if (!registration) {
      return {
        text: 'Đăng Ký Hiến Máu',
        disabled: false,
        className: 'bg-red-600 hover:bg-red-700 text-white'
      };
    }

    if (registration.status === 1) {
      return {
        text: 'Hủy Đăng Ký',
        disabled: false,
        className: 'bg-yellow-500 hover:bg-yellow-600 text-white'
      };
    }

    if (registration.status === 2) {
      return {
        text: 'Đăng Ký Lại',
        disabled: false,
        className: 'bg-blue-600 hover:bg-blue-700 text-white'
      };
    }

    return {
      text: 'Đăng Ký Hiến Máu',
      disabled: false,
      className: 'bg-red-600 hover:bg-red-700 text-white'
    };
  };

  // Lấy thông tin profile khi cần xác nhận đăng ký
  const fetchProfileInfo = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get('/profile', { headers: { Authorization: `Bearer ${token}` } });
      setProfileInfo(res.data);
    } catch {
      setProfileInfo(null);
    }
  };

  // Khi nhấn đăng ký, mở modal xác nhận
  const handleOpenConfirm = async (event) => {
    setPendingEvent(event);
    await fetchProfileInfo();
    setShowConfirmModal(true);
  };

  // Khi xác nhận, mới thực sự gửi đăng ký
  const handleConfirmRegistration = async () => {
    if (!pendingEvent) return;
    setShowConfirmModal(false);
    await handleRegistration(pendingEvent);
    setPendingEvent(null);
  };

  // Khi mở modal, fetch danh sách người đăng ký
  useEffect(() => {
    if (modalEvent) {
      setModalRegLoading(true);
      axios.get(`/event-registrations/${modalEvent.event_id}`)
        .then(res => setModalRegistrations(res.data))
        .catch(() => setModalRegistrations([]))
        .finally(() => setModalRegLoading(false));
    } else {
      setModalRegistrations([]);
    }
  }, [modalEvent]);

  // Gửi feedback
  const handleSendFeedback = async () => {
    if (!feedbackRating) {
      setFeedbackMessage('Vui lòng chọn số sao đánh giá!');
      return;
    }
    setFeedbackLoading(true);
    setFeedbackMessage('');
    try {
      const token = localStorage.getItem('token');
      await axios.post(`/donation-feedback/${modalEvent.event_id}`, {
        rating: feedbackRating,
        notes: feedbackNotes
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setFeedbackMessage('Gửi feedback thành công!');
      setFeedbackRating(0);
      setFeedbackNotes('');
    } catch (err) {
      setFeedbackMessage(err.response?.data?.error || 'Gửi feedback thất bại!');
    } finally {
      setFeedbackLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-600"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">Sự Kiện Hiến Máu</h1>
        <p className="text-xl text-gray-600 max-w-3xl mx-auto">
          Hãy tham gia cùng chúng tôi trong hành trình cứu sống những mảnh đời.
          Mỗi giọt máu của bạn là một cơ hội sống mới cho người khác.
        </p>
      </div>

      {/* Search Bar */}
      <div className="mb-8">
        <form onSubmit={handleSearch} className="max-w-md mx-auto">
          <div className="relative">
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Tìm kiếm sự kiện..."
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
            />
            <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <button
              type="submit"
              className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-red-600 text-white px-4 py-1 rounded-md hover:bg-red-700"
            >
              Tìm
            </button>
          </div>
        </form>
      </div>

      {/* Hospital Information Card */}
      <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
        <div className="grid md:grid-cols-2 gap-8">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Thông Tin Trung Tâm</h2>
            <div className="space-y-3">
              <div className="flex items-center">
                <FaMapMarkerAlt className="text-red-600 mr-3" />
                <span>Viện Huyết Học - Truyền Máu TW, 118 Hồng Bàng, P.12, Q.5, TP.HCM</span>
              </div>
              <div className="flex items-center">
                <FaPhoneAlt className="text-red-600 mr-3" />
                <span>(028) 3957 1342</span>
              </div>
              <div className="flex items-center">
                <FaClock className="text-red-600 mr-3" />
                <span>Thứ 2-6: 7:00 - 16:30, Thứ 7-CN: 7:00 - 11:30</span>
              </div>
            </div>
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Điều Kiện Hiến Máu</h2>
            <ul className="list-disc list-inside space-y-2 text-gray-600">
              <li>Tuổi từ 18-60</li>
              <li>Cân nặng trên 50kg</li>
              <li>Tình trạng sức khỏe tốt</li>
              <li>Không mắc các bệnh truyền nhiễm</li>
              <li>Không sử dụng thuốc kháng sinh trong 7 ngày qua</li>
              <li>Cần ≥3 tháng kể từ lần hiến máu trước</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-8">
          <div className="flex">
            <FaExclamationCircle className="text-red-400 mr-3 mt-1" />
            <div>
              <h3 className="text-sm font-medium text-red-800">Lỗi</h3>
              <p className="text-sm text-red-700 mt-1">{error}</p>
            </div>
          </div>
        </div>
      )}

      {/* Events Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {(Array.isArray(events) ? events : []).map((event, index) => {
          const registration = getRegistrationStatus(event.event_id);
          const buttonConfig = getRegistrationButton(event);
          const totalUnits = totalUnitsByEvent[event.event_id] ?? 0;

          return (
            <motion.div
              key={event.event_id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.1 }}
              className={`bg-white rounded-2xl shadow-xl overflow-hidden hover:shadow-2xl hover:scale-[1.03] transition-all duration-300 ${isUrgentEvent(event) ? 'ring-2 ring-red-200' : ''
                } cursor-pointer border border-gray-100`}
              onClick={() => setModalEvent(event)}
            >
              {/* Banner ảnh sự kiện */}
              <div className="relative w-full h-40 mb-2">
                <img
                  src={getEventImageUrl(event.image_url)}
                  alt="Event banner"
                  className="w-full h-full object-cover rounded-t-2xl"
                  onError={e => { e.target.onerror = null; e.target.src = DEFAULT_EVENT_IMAGE; }}
                />
                {isUrgentEvent(event) && (
                  <span className="absolute top-2 left-2 bg-red-600 text-white text-xs px-2 py-1 rounded shadow">Khẩn cấp</span>
                )}
              </div>
              <div className="p-6 flex flex-col gap-2">
                <div className="flex items-center gap-2 mb-2">
                  <FaHospital className="text-xl text-red-400 animate-pulse" />
                  <h3 className="text-xl font-bold text-gray-900 flex-1">
                    {event.event_name}
                  </h3>
                  {/* Hiển thị sponsor nếu có */}
                  {event.sponsors && event.sponsors.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-1">
                      {event.sponsors.map(s => (
                        <span key={s.sponsor_id} className="inline-flex items-center px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-xs border border-blue-100">
                          {s.logo_url && <img src={s.logo_url} alt={s.name} className="w-4 h-4 mr-1 rounded-full" />} {s.name}
                        </span>
                      ))}
                    </div>
                  )}
                  {getEventStatusBadge(event)}
                </div>
                {/* Mã sự kiện và ngày tạo */}
                <div className="flex items-center text-xs text-gray-500 mb-2 gap-4">
                  <span>Mã sự kiện: <b>{event.event_id}</b></span>
                  <span>Ngày tạo: {event.created_at ? new Date(event.created_at).toLocaleDateString('vi-VN') : ''}</span>
                </div>
                {/* Nhóm máu cần (nếu có) */}
                {event.blood_group_id && (
                  <div className="flex items-center text-sm text-pink-700 mb-2">
                    <FaTint className="mr-2 text-pink-500" />
                    <span>Nhóm máu cần: <b>{bloodGroupMap[event.blood_group_id] || event.blood_group_id}</b></span>
                  </div>
                )}
                {/* Event Details */}
                <div className="space-y-3 mb-4">
                  <div className="flex items-center text-gray-600">
                    <FaCalendarAlt className="mr-2 text-red-500" />
                    <span>Ngày hiến máu: {new Date(event.donation_date).toLocaleDateString('vi-VN')}</span>
                  </div>

                  {event.registration_deadline && (
                    <div className="flex items-center text-gray-600">
                      <FaClock className="mr-2 text-orange-500" />
                      <span>Hạn đăng ký: {new Date(event.registration_deadline).toLocaleDateString('vi-VN')}</span>
                    </div>
                  )}

                  {event.max_donor_count && (
                    <div className="flex items-center text-gray-600">
                      <FaTint className="mr-2 text-blue-500" />
                      <span>Lượng máu cần: {event.max_donor_count}ml</span>
                    </div>
                  )}

                  {/* Số lượng người đăng ký */}
                  <div className="flex items-center text-blue-700 font-semibold">
                    <FaUsers className="mr-2 text-blue-500" />
                    <span>Số người đăng ký: {event.total_registered ?? 0}</span>
                  </div>

                  <div className="mt-3 text-gray-600 text-sm">
                    <strong>Nội dung:</strong>
                    <div
                      dangerouslySetInnerHTML={{
                        __html: event.content || '<em>Không có mô tả</em>'
                      }}
                    />
                  </div>
                </div>

                {/* Registration Status */}
                {registration && (
                  <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">Trạng thái đăng ký:</span>
                      <div className="flex items-center space-x-2">
                        {registration.status === 1 ? (
                          <span className="flex items-center text-green-600">
                            <FaUserCheck className="mr-1" />
                            Đã đăng ký
                          </span>
                        ) : (
                          <span className="flex items-center text-yellow-600">
                            <FaUserTimes className="mr-1" />
                            Đã hủy
                          </span>
                        )}
                      </div>
                    </div>
                    {registration.checkin === 1 && (
                      <div className="mt-2 text-sm text-blue-600">
                        <FaCheckCircle className="inline mr-1" />
                        Đã check-in
                        {registration.units && (
                          <span className="ml-2">({registration.units}ml)</span>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Action Button */}
                <button
                  onClick={e => { e.stopPropagation(); handleOpenConfirm(event); }}
                  disabled={buttonConfig.disabled || registrationLoading}
                  className={`w-full py-3 rounded-lg transition duration-300 font-medium ${buttonConfig.className
                    } ${registrationLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  {registrationLoading ? 'Đang xử lý...' : buttonConfig.text}
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* No Events Message */}
      {Array.isArray(events) && events.length === 0 && !loading && !error && (
        <div className="text-center py-12">
          <div className="text-gray-400 mb-4">
            <FaCalendarAlt className="mx-auto text-6xl" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">Không có sự kiện nào</h3>
          <p className="text-gray-600">
            {searchQuery ? 'Không tìm thấy sự kiện nào phù hợp với tìm kiếm của bạn.' : 'Hiện tại không có sự kiện hiến máu nào đang diễn ra.'}
          </p>
        </div>
      )}

      {/* Modal xác nhận thông tin cá nhân trước khi đăng ký */}
      {showConfirmModal && profileInfo && pendingEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60 animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full relative animate-fadeInUp">
            <button
              className="absolute top-3 right-3 text-gray-500 hover:text-gray-700 text-2xl"
              onClick={() => setShowConfirmModal(false)}
              aria-label="Đóng"
            >
              &times;
            </button>
            <div className="p-8">
              <h2 className="text-3xl font-bold mb-6 text-red-700 flex items-center gap-3"><FaUserCheck className="text-green-500 animate-pulse text-2xl" /> Xác nhận thông tin cá nhân</h2>
              <div className="bg-gray-50 rounded-xl p-6 mb-6 flex flex-col gap-4 shadow-inner">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center gap-3 p-3 bg-white rounded-lg shadow-sm">
                    <FaUser className="text-blue-400 text-xl" />
                    <div>
                      <div className="font-semibold text-gray-700">Họ tên</div>
                      <div className="text-gray-900">{profileInfo.full_name}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-white rounded-lg shadow-sm">
                    <FaEnvelope className="text-blue-400 text-xl" />
                    <div>
                      <div className="font-semibold text-gray-700">Email</div>
                      <div className="text-gray-900">{profileInfo.email}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-white rounded-lg shadow-sm">
                    <FaTint className="text-pink-400 text-xl" />
                    <div>
                      <div className="font-semibold text-gray-700">Nhóm máu</div>
                      <div className="text-gray-900">{bloodGroupMap[profileInfo.blood_group_id] || profileInfo.blood_group_id || '-'}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-white rounded-lg shadow-sm">
                    <FaWeight className="text-yellow-400 text-xl" />
                    <div>
                      <div className="font-semibold text-gray-700">Cân nặng</div>
                      <div className="text-gray-900">{profileInfo.weight ? profileInfo.weight + ' kg' : '-'}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-white rounded-lg shadow-sm md:col-span-2">
                    <FaCalendarAlt className="text-green-400 text-xl" />
                    <div>
                      <div className="font-semibold text-gray-700">Ngày hiến máu gần nhất</div>
                      <div className="text-gray-900">{profileInfo.last_donation_date ? new Date(profileInfo.last_donation_date).toLocaleDateString('vi-VN') : '-'}</div>
                    </div>
                  </div>
                </div>
              </div>
              {/* Cảnh báo điều kiện hiến máu nếu không đủ */}
              {(profileInfo.weight < 50 || !profileInfo.weight) && (
                <div className="mb-4 text-sm text-yellow-700 bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded-lg flex items-center gap-3">
                  <FaExclamationTriangle className="text-yellow-500 text-xl" />
                  <div>
                    <div className="font-semibold">Cảnh báo</div>
                    <div>Bạn cần cân nặng trên 50kg để đủ điều kiện hiến máu.</div>
                  </div>
                </div>
              )}
              {/* Checkbox đồng ý điều khoản */}
              <div className="flex items-start mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                <input
                  type="checkbox"
                  id="agree"
                  className="mr-3 mt-1 w-5 h-5"
                  onChange={e => setProfileInfo({ ...profileInfo, agree: e.target.checked })}
                />
                <label htmlFor="agree" className="text-sm leading-relaxed">
                  Tôi xác nhận các thông tin trên là chính xác và đồng ý với <a href="#" className="underline text-blue-600 font-semibold">quy định hiến máu</a>.
                </label>
              </div>
              <div className="flex justify-end gap-4">
                <button
                  onClick={() => setShowConfirmModal(false)}
                  className="px-6 py-3 bg-gray-200 hover:bg-gray-300 rounded-lg font-semibold transition-colors"
                >
                  Hủy
                </button>
                <button
                  onClick={handleConfirmRegistration}
                  className="px-8 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold text-lg shadow-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={!profileInfo.agree}
                >
                  Xác nhận đăng ký
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal hiển thị chi tiết sự kiện */}
      {modalEvent && (
        <div className="fixed inset-0 z-40 flex items-start justify-center mt-16 bg-black bg-opacity-50 animate-fadeIn p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full relative overflow-y-auto max-h-[90vh] flex flex-col animate-fadeInUp">
            {/* Nút đóng (X) góc phải */}
            <button
              className="absolute top-3 right-3 bg-white bg-opacity-90 hover:bg-opacity-100 text-gray-700 hover:text-red-600 text-2xl rounded-full border-2 border-white shadow-lg p-1 z-10"
              onClick={() => setModalEvent(null)}
              aria-label="Đóng"
              style={{ lineHeight: 1 }}
            >
              &times;
            </button>
            {/* Không hiển thị ảnh banner */}
            <div className="flex flex-col gap-6 p-8 pt-8">
              <h2 className="text-3xl font-extrabold text-red-700 flex items-center gap-3 justify-center text-center mb-2">
                <FaTint className="text-2xl text-pink-400 animate-pulse" />
                {modalEvent.event_name}
                <FaTint className="text-2xl text-pink-400 animate-pulse" />
              </h2>
              {/* Hiển thị sponsor nếu có */}
              {modalEvent.sponsors && modalEvent.sponsors.length > 0 && (
                <div className="flex flex-wrap gap-2 justify-center mb-2">
                  {modalEvent.sponsors.map(s => (
                    <span key={s.sponsor_id} className="inline-flex items-center px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs border border-blue-100">
                      {s.logo_url && <img src={s.logo_url} alt={s.name} className="w-5 h-5 mr-1 rounded-full object-cover" />} {s.name}
                    </span>
                  ))}
                </div>
              )}
              {/* Grid 2 cột thông tin */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-2">
                {/* Cột trái */}
                <div className="flex flex-col gap-2 text-gray-700 text-base">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">Mã:</span> <span>{modalEvent.event_id}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">Ngày tạo:</span> <span>{modalEvent.created_at ? new Date(modalEvent.created_at).toLocaleDateString('vi-VN') : ''}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {getEventStatusBadge(modalEvent)}
                  </div>
                </div>
                {/* Cột phải */}
                <div className="flex flex-col gap-2 text-gray-700 text-base">
                  <div className="flex items-center gap-2">
                    <FaCalendarAlt className="text-red-500" />
                    <span className="font-semibold">Ngày hiến máu:</span> <span>{new Date(modalEvent.donation_date).toLocaleDateString('vi-VN')}</span>
                  </div>
                  {modalEvent.registration_deadline && (
                    <div className="flex items-center gap-2">
                      <FaClock className="text-orange-500" />
                      <span className="font-semibold">Hạn đăng ký:</span> <span>{new Date(modalEvent.registration_deadline).toLocaleDateString('vi-VN')}</span>
                    </div>
                  )}
                  {modalEvent.max_donor_count && (
                    <div className="flex items-center gap-2">
                      <FaTint className="text-blue-500" />
                      <span className="font-semibold">Lượng máu cần:</span> <span>{modalEvent.max_donor_count}ml</span>
                    </div>
                  )}
                  {modalEvent.blood_group_id && (
                    <div className="flex items-center gap-2 text-pink-700">
                      <FaTint className="text-pink-500 animate-pulse" />
                      <span className="font-semibold">Nhóm máu cần:</span> <span>{bloodGroupMap[modalEvent.blood_group_id] || modalEvent.blood_group_id}</span>
                    </div>
                  )}
                </div>
              </div>
              {/* Nội dung mô tả */}
              <div className="mb-2">
                <span className="font-semibold text-gray-800">Nội dung:</span>
                <div
                  className="text-gray-700"
                  dangerouslySetInnerHTML={{
                    __html: modalEvent.content || '<em>Không có mô tả</em>'
                  }}
                />
              </div>
              {/* Quy định hiến máu */}
              <div className="mb-4 bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded-xl flex items-start gap-3">
                <FaExclamationTriangle className="text-yellow-500 mt-1 text-xl" />
                <div>
                  <b>Quy định hiến máu:</b>
                  <ul className="list-disc list-inside text-base text-gray-700 mt-1">
                    <li>Tuổi từ 18-60, cân nặng trên 50kg</li>
                    <li>Không mắc các bệnh truyền nhiễm, không dùng kháng sinh 7 ngày qua</li>
                    <li>Cách lần hiến máu trước ít nhất 3 tháng</li>
                    <li>Đọc kỹ hướng dẫn và chuẩn bị sức khỏe trước khi tham gia</li>
                  </ul>
                </div>
              </div>
              {/* Số người đăng ký */}
              {modalEvent && (
                <div className="mb-4 flex items-center gap-2 text-lg font-semibold text-blue-700 justify-center">
                  <FaUsers className="text-blue-500" />
                  Số người đã đăng ký: {modalEvent.total_registered ?? 0}
                </div>
              )}
              {/* Nút đăng ký/hủy đăng ký trong modal */}
              <div className="flex justify-center">
                <button
                  onClick={() => { handleOpenConfirm(modalEvent); }}
                  disabled={getRegistrationButton(modalEvent).disabled || registrationLoading}
                  className={`w-2/3 py-4 rounded-xl transition duration-300 font-bold text-xl shadow-md ${getRegistrationButton(modalEvent).className
                    } ${registrationLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  {registrationLoading ? 'Đang xử lý...' : getRegistrationButton(modalEvent).text}
                </button>
              </div>
              {/* Feedback form: chỉ hiển thị nếu đã đăng nhập, đã đăng ký và đã check-in sự kiện */}
              {user && (() => {
                const reg = getRegistrationStatus(modalEvent.event_id);
                return reg && reg.status === 1 && reg.checkin === 1;
              })() && (
                  <div className="mb-4 border-t pt-4 mt-4">
                    <h3 className="font-bold text-lg mb-2 flex items-center gap-2 text-yellow-700"><FaStar className="text-yellow-400" /> Gửi đánh giá sự kiện</h3>
                    <div className="flex items-center gap-1 mb-2">
                      {[1, 2, 3, 4, 5].map(star => (
                        <FaStar
                          key={star}
                          className={`cursor-pointer text-2xl ${feedbackRating >= star ? 'text-yellow-400' : 'text-gray-300'}`}
                          onClick={() => setFeedbackRating(star)}
                        />
                      ))}
                      <span className="ml-2 text-sm">{feedbackRating > 0 ? `${feedbackRating}/5` : ''}</span>
                    </div>
                    <textarea
                      className="w-full border rounded p-2 mb-2"
                      rows={2}
                      placeholder="Nhập nhận xét về sự kiện (không bắt buộc)"
                      value={feedbackNotes}
                      onChange={e => setFeedbackNotes(e.target.value)}
                    />
                    <button
                      className="px-4 py-2 bg-yellow-500 text-white rounded font-bold disabled:opacity-50"
                      onClick={handleSendFeedback}
                      disabled={feedbackLoading}
                    >
                      {feedbackLoading ? 'Đang gửi...' : 'Gửi feedback'}
                    </button>
                    {feedbackMessage && <div className={`mt-2 text-sm ${feedbackMessage.includes('thành công') ? 'text-green-600' : 'text-red-600'}`}>{feedbackMessage}</div>}
                  </div>
                )}
            </div>
          </div>
        </div>
      )}

      <ToastContainer position="top-center" autoClose={3000} />
    </div>
  );
};

export default Events; 