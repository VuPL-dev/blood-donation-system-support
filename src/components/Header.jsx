import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import logo from '../assets/logo.jpg';
import { useState, useEffect, useRef } from 'react';
import { FaSearch, FaUserCircle, FaChevronDown, FaBars, FaTimes, FaBell } from 'react-icons/fa';
import roleChangeService from '../services/roleChangeService';

const Header = () => {
  const { user, logout } = useAuth();
  const { lastKnownStatus, isPolling } = useNotifications();
  const [showDropdown, setShowDropdown] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showNotification, setShowNotification] = useState(false);
  const [notificationData, setNotificationData] = useState(null);
  const notificationRef = useRef();
  const navigate = useNavigate();
  const [hasNewNotification, setHasNewNotification] = useState(false);
  const prevStatusRef = useRef(lastKnownStatus);

  // Helper: get and set read status in localStorage
  const NOTIF_READ_KEY = 'roleChangeNotifReadStatus';
  const getReadStatus = () => localStorage.getItem(NOTIF_READ_KEY);
  const setReadStatus = (status) => localStorage.setItem(NOTIF_READ_KEY, status || '');

  // Show red dot if there is a request and it hasn't been read (for member only)
  const shouldShowRedDot = (
    user && user.role === 'member' &&
    (lastKnownStatus === 'pending' || lastKnownStatus === 'completed' || lastKnownStatus === 'rejected') &&
    getReadStatus() !== lastKnownStatus
  );

  // When user opens notification, mark as read (for member only)
  const handleBellClick = () => {
    setShowNotification((v) => !v);
    if (!showNotification && user && user.role === 'member') setReadStatus(lastKnownStatus);
  };

  const handleLogout = () => {
    logout();
    setShowDropdown(false);
    setIsMenuOpen(false);
  };

  // Fetch notification data when popup opens
  useEffect(() => {
    if (showNotification && user && user.role === 'member') {
      roleChangeService.getMyRequestStatus().then(setNotificationData).catch(() => setNotificationData(null));
    }
  }, [showNotification, user]);

  // Close popup when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setShowNotification(false);
      }
    }
    if (showNotification) {
      document.addEventListener('mousedown', handleClickOutside);
    } else {
      document.removeEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showNotification]);

  useEffect(() => {
    // Detect transition from 'pending' to 'completed' or 'rejected'
    if (
      prevStatusRef.current === 'pending' &&
      (lastKnownStatus === 'completed' || lastKnownStatus === 'rejected')
    ) {
      setHasNewNotification(true);
    }
    prevStatusRef.current = lastKnownStatus;
  }, [lastKnownStatus]);

  const menuItems = [
    { label: 'Trang Chủ', to: '/' },
    { label: 'Tin Tức', to: '/blog' },
  ];

  // Only show menu items for users who are not staff, manager, or admin
  const showMenu = !user || (user.role !== 'staff' && user.role !== 'manager' && user.role !== 'admin');
  // Only show search bar and 'Đặt Lịch Hiến Máu' for users who are not staff, manager, or admin
  const showSearchAndBook = !user || (user.role !== 'staff' && user.role !== 'manager' && user.role !== 'admin');
  // Show notification bell for member, staff, manager, admin
  const showBell = user && (user.role === 'member' || user.role === 'staff' || user.role === 'manager' || user.role === 'admin');

  return (
    <header className="sticky top-0 z-50 bg-brand-white shadow-md border-b border-gray-100">
      <nav className="container mx-auto px-4 flex items-center justify-between h-20">
        {/* Logo */}
        <Link to="/" className="flex items-center space-x-3" aria-label="Trang chủ">
          <img src={logo} alt="Logo Dòng Máu Lạc Việt" className="h-14 w-auto rounded bg-white shadow p-1" />
          <span className="text-2xl font-extrabold text-brand-red tracking-wide">Dòng Máu Lạc Việt</span>
        </Link>

        {/* Desktop Menu */}
        <div className="hidden lg:flex items-center space-x-8 flex-1 justify-center">
          {showMenu && menuItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="text-lg font-semibold text-brand-brown hover:text-brand-red transition-colors px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-red"
            >
              {item.label}
            </Link>
          ))}
        </div>

        {/* User/CTA Section */}
        <div className="flex items-center space-x-4">
          {/* Notification Bell - Show for member, staff, manager */}
          {showBell && (
            <div className="relative">
              <button
                onClick={handleBellClick}
                className="relative text-brand-brown hover:text-brand-red text-2xl focus:outline-none transition-colors"
                title="Thông báo"
                aria-label="Thông báo"
              >
                <FaBell className={isPolling && user && user.role === 'member' ? 'animate-pulse' : ''} />
                {/* Red dot for member only */}
                {shouldShowRedDot && (
                  <span className="absolute -top-1.5 -right-1.5 w-3 h-3 bg-brand-red rounded-full border-2 border-brand-white"></span>
                )}
              </button>
              {/* Notification Popup */}
              {showNotification && (
                <div ref={notificationRef} className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-lg border border-gray-200 z-50 animate-fade-in p-4">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-bold text-lg text-gray-700">Thông báo</span>
                    <button onClick={() => setShowNotification(false)} className="text-gray-400 hover:text-red-500 text-xl">×</button>
                  </div>
                  {/* Member: show real notification, Staff/Manager/Admin: show placeholder */}
                  {user && user.role === 'member' ? (
                    notificationData ? (
                      <div className="border rounded-lg shadow p-4 bg-gray-50">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-semibold">Trạng thái yêu cầu:</span>
                          <span className="ml-2 px-2 py-1 rounded text-white text-xs font-bold "
                            style={{ background: notificationData.status === 'pending' ? '#facc15' : notificationData.status === 'completed' ? '#22c55e' : '#ef4444', color: notificationData.status === 'pending' ? '#92400e' : 'white' }}>
                            {notificationData.status === 'pending' && 'Đang chờ'}
                            {notificationData.status === 'completed' && 'Đã duyệt'}
                            {notificationData.status === 'rejected' && 'Từ chối'}
                          </span>
                        </div>
                        <div className="text-xs text-gray-400 mb-2">Cập nhật lần cuối: {notificationData.updatedAt ? new Date(notificationData.updatedAt).toLocaleString('vi-VN') : 'Không rõ'}</div>
                        {notificationData.reason && (
                          <div className="mb-1">
                            <span className="font-semibold">Lý do:</span> {notificationData.reason}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-gray-500">Không có thông báo nào.</div>
                    )
                  ) : (
                    <div className="text-gray-500">Không có thông báo nào.</div>
                  )}
                </div>
              )}
            </div>
          )}
          {/* 'Đặt lịch hiến máu' button only for non-staff/manager */}
          {showSearchAndBook && (
            <Link
              to="/events"
              className="hidden lg:inline-block bg-brand-red text-brand-white font-bold px-6 py-3 rounded-full shadow hover:bg-brand-crimson transition text-lg focus:outline-none focus:ring-2 focus:ring-brand-red"
              aria-label="Đặt lịch hiến máu"
            >
              Đặt lịch hiến máu
            </Link>
          )}
          {!user ? (
            <>
              <Link
                to="/login"
                className="text-gray-700 hover:text-red-600 font-semibold px-3 py-2 rounded-lg transition-colors"
                aria-label="Đăng nhập"
              >
                Đăng Nhập
              </Link>
              <Link
                to="/register"
                className="bg-red-50 text-red-600 hover:bg-red-100 font-semibold px-4 py-2 rounded-full transition-colors border border-red-200"
                aria-label="Đăng ký"
              >
                Đăng Ký
              </Link>
            </>
          ) : (
            <div className="relative">
              <button
                onClick={() => setShowDropdown(!showDropdown)}
                className="flex items-center space-x-2 px-3 py-2 rounded-lg hover:bg-gray-100 text-gray-700 font-semibold focus:outline-none focus:ring-2 focus:ring-red-200"
                aria-label="Tài khoản"
              >
                <FaUserCircle className="text-2xl text-red-500" />
                <span className="hidden md:inline">
                  {user.name}
                  <span className="mx-2 text-gray-400 font-bold">|</span>
                  <span className="text-base font-semibold text-blue-700 align-middle">
                    {user.role === 'admin' && 'Quản trị viên'}
                    {user.role === 'manager' && 'Quản lý'}
                    {user.role === 'staff' && 'Nhân viên'}
                    {user.role === 'member' && 'Thành viên'}
                  </span>
                </span>
                <FaChevronDown className={`ml-1 transition-transform ${showDropdown ? 'rotate-180' : ''}`} />
              </button>
              {showDropdown && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg py-2 z-50 border border-gray-100 animate-fade-in">
                  {user.role === 'member' && (
                    <>
                      <Link to="/profile" onClick={() => setShowDropdown(false)} className="block px-4 py-2 text-gray-700 hover:bg-red-50 hover:text-red-600">Quản lí tài khoản</Link>
                    </>
                  )}
                  {user.role === 'staff' && (
                    <>
                      <Link to="/staff-dashboard" onClick={() => setShowDropdown(false)} className="block px-4 py-2 text-gray-700 hover:bg-red-50 hover:text-red-600">Bảng điều khiển nhân viên</Link>
                      <Link to="/profile" onClick={() => setShowDropdown(false)} className="block px-4 py-2 text-gray-700 hover:bg-red-50 hover:text-red-600">Quản lí tài khoản</Link>
                    </>
                  )}
                  {user.role === 'manager' && (
                    <>
                      <Link to="/manager-dashboard" onClick={() => setShowDropdown(false)} className="block px-4 py-2 text-gray-700 hover:bg-red-50 hover:text-red-600">Bảng điều khiển quản lý</Link>
                      <Link to="/profile" onClick={() => setShowDropdown(false)} className="block px-4 py-2 text-gray-700 hover:bg-red-50 hover:text-red-600">Quản lí tài khoản</Link>
                    </>
                  )}
                  {user.role === 'admin' && (
                    <>
                      <Link to="/admin-dashboard" onClick={() => setShowDropdown(false)} className="block px-4 py-2 text-gray-700 hover:bg-red-50 hover:text-red-600">Bảng điều khiển quản trị</Link>
                    </>
                  )}
                  <button onClick={handleLogout} className="w-full text-left px-4 py-2 text-gray-700 hover:bg-red-50 hover:text-red-600">Đăng Xuất</button>
                </div>
              )}
            </div>
          )}
          {/* Mobile menu button */}
          <button
            className="lg:hidden p-2 rounded-full hover:bg-gray-100 text-red-600 focus:outline-none focus:ring-2 focus:ring-red-200"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-label="Mở menu"
          >
            {isMenuOpen ? <FaTimes className="text-2xl" /> : <FaBars className="text-2xl" />}
          </button>
        </div>
      </nav>
      {/* Mobile Menu */}
      {isMenuOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-40 z-40" onClick={() => setIsMenuOpen(false)}></div>
      )}
      <div className={`fixed top-0 left-0 w-full bg-white z-50 shadow-lg transform transition-transform duration-300 ${isMenuOpen ? 'translate-y-0' : '-translate-y-full'} lg:hidden`} style={{ minHeight: '100vh' }}>
        <div className="flex items-center justify-between px-4 h-20 border-b border-gray-100">
          <Link to="/" className="flex items-center space-x-3" aria-label="Trang chủ" onClick={() => setIsMenuOpen(false)}>
            <img src={logo} alt="Logo Dòng Máu Lạc Việt" className="h-12 w-auto rounded bg-white shadow p-1" />
            <span className="text-xl font-extrabold text-brand-red tracking-wide">Dòng Máu Lạc Việt</span>
          </Link>
          <button className="p-2 rounded-full hover:bg-gray-100 text-red-600" onClick={() => setIsMenuOpen(false)} aria-label="Đóng menu">
            <FaTimes className="text-2xl" />
          </button>
        </div>
        <div className="flex flex-col items-center py-8 space-y-6">
          {showMenu && menuItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="text-xl font-semibold text-gray-700 hover:text-red-600 transition-colors px-6 py-3 rounded-lg"
              onClick={() => setIsMenuOpen(false)}
            >
              {item.label}
            </Link>
          ))}
          {showSearchAndBook && (
            <Link
              to="/events"
              className="bg-brand-red text-brand-white font-bold px-8 py-4 rounded-full shadow hover:bg-brand-crimson transition text-lg"
              onClick={() => setIsMenuOpen(false)}
            >
              Đặt lịch hiến máu
            </Link>
          )}
          {/* Mobile Notification - Show for member, staff, manager, admin */}
          {showBell && (
            <button
              onClick={handleBellClick}
              className="flex items-center space-x-2 bg-yellow-50 text-yellow-700 font-semibold px-6 py-3 rounded-lg border border-yellow-200 hover:bg-yellow-100 transition-colors"
              style={{ minWidth: 220 }}
            >
              <FaBell className={isPolling && user && user.role === 'member' ? 'animate-pulse' : ''} />
              <span>Thông báo</span>
            </button>
          )}
          {/* Notification Popup for mobile */}
          {showNotification && (
            <div className="w-80 bg-white rounded-xl shadow-lg border border-gray-200 z-50 animate-fade-in p-4 mt-2">
              <div className="flex justify-between items-center mb-2">
                <span className="font-bold text-lg text-gray-700">Thông báo</span>
                <button onClick={() => setShowNotification(false)} className="text-gray-400 hover:text-red-500 text-xl">×</button>
              </div>
              {user && user.role === 'member' ? (
                notificationData ? (
                  <div className="border rounded-lg shadow p-4 bg-gray-50">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-semibold">Trạng thái yêu cầu:</span>
                      <span className="ml-2 px-2 py-1 rounded text-white text-xs font-bold "
                        style={{ background: notificationData.status === 'pending' ? '#facc15' : notificationData.status === 'completed' ? '#22c55e' : '#ef4444', color: notificationData.status === 'pending' ? '#92400e' : 'white' }}>
                        {notificationData.status === 'pending' && 'Đang chờ'}
                        {notificationData.status === 'completed' && 'Đã duyệt'}
                        {notificationData.status === 'rejected' && 'Từ chối'}
                      </span>
                    </div>
                    <div className="text-xs text-gray-400 mb-2">Cập nhật lần cuối: {notificationData.updatedAt ? new Date(notificationData.updatedAt).toLocaleString('vi-VN') : 'Không rõ'}</div>
                    {notificationData.reason && (
                      <div className="mb-1">
                        <span className="font-semibold">Lý do:</span> {notificationData.reason}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-gray-500">Không có thông báo nào.</div>
                )
              ) : (
                <div className="text-gray-500">Không có thông báo nào.</div>
              )}
            </div>
          )}
          {!user ? (
            <>
              <Link
                to="/login"
                className="text-gray-700 hover:text-red-600 font-semibold px-6 py-3 rounded-lg"
                onClick={() => setIsMenuOpen(false)}
              >
                Đăng Nhập
              </Link>
              <Link
                to="/register"
                className="bg-red-50 text-red-600 hover:bg-red-100 font-semibold px-8 py-4 rounded-full transition-colors border border-red-200"
                onClick={() => setIsMenuOpen(false)}
              >
                Đăng Ký
              </Link>
            </>
          ) : null}
        </div>
      </div>
    </header>
  );
};

export default Header;
