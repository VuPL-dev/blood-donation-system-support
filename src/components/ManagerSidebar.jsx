import { FaChartBar, FaCalendarAlt, FaTint, FaClipboardList, FaFileAlt, FaCommentDots, FaBlog } from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';

const menuItems = [
  { key: 'overview', label: 'Tổng quan', icon: <FaChartBar /> },
  { key: 'events', label: 'Sự kiện', icon: <FaCalendarAlt /> },
  { key: 'bloodUnits', label: 'Ngân hàng máu', icon: <FaTint /> },
  { key: 'bloodRequests', label: 'Yêu cầu máu', icon: <FaClipboardList /> },
  { key: 'blog', label: 'Quản lý Blog', icon: <FaBlog /> },
  { key: 'feedback', label: 'Phản hồi', icon: <FaCommentDots /> },
];

const ManagerSidebar = ({ selected, onSelect }) => {
  const { user } = useAuth();
  let roleLabel = 'Thành viên';
  if (user?.role === 'admin') roleLabel = 'Quản trị viên';
  else if (user?.role === 'manager') roleLabel = 'Quản lý';
  else if (user?.role === 'staff') roleLabel = 'Nhân viên';
  return (
    <aside className="w-64 bg-white shadow-lg flex flex-col py-8">
      <div className="px-6 mb-8">
        <h2 className="text-2xl font-extrabold text-blue-700 tracking-wide">BẢNG ĐIỀU KHIỂN QUẢN LÝ</h2>
        <span className="inline-block mt-2 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-sm font-semibold">Vai trò: {roleLabel}</span>
      </div>
      <nav className="flex flex-col gap-2">
        {menuItems.map(item => (
          <button
            key={item.key}
            className={`flex items-center gap-3 px-6 py-4 text-lg rounded-l-full transition font-medium text-left hover:bg-gray-100 ${selected === item.key ? 'bg-blue-100 text-blue-600 font-bold' : 'text-gray-700'}`}
            onClick={() => onSelect(item.key)}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </nav>
    </aside>
  );
};

export default ManagerSidebar; 