import { FaCalendarCheck, FaVial, FaTint, FaHandHoldingMedical } from 'react-icons/fa';

const menuItems = [
  { key: 'checkin', label: 'Check-in sự kiện', icon: <FaCalendarCheck /> },
  { key: 'labtest', label: 'Xét nghiệm máu', icon: <FaVial /> },
  { key: 'received-list', label: 'Danh sách nhận máu', icon: <FaHandHoldingMedical /> },
];

const StaffSidebar = ({ selected, onSelect }) => (
  <aside className="w-64 bg-white shadow-lg flex flex-col py-8">
    <div className="px-6 mb-8">
      <h2 className="text-2xl font-extrabold text-blue-700 tracking-wide">BẢNG ĐIỀU KHIỂN NHÂN VIÊN</h2>
      <span className="inline-block mt-2 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-sm font-semibold">Vai trò: Nhân viên</span>
    </div>
    <nav className="flex flex-col gap-2">
      {menuItems.map(item => (
        <button
          key={item.key}
          className={`flex items-center gap-3 px-6 py-4 text-lg rounded-l-full transition font-medium text-left hover:bg-blue-100 ${selected === item.key ? 'bg-blue-100 text-blue-600 font-bold' : 'text-gray-700'}`}
          onClick={() => onSelect(item.key)}
        >
          {item.icon}
          {item.label}
        </button>
      ))}
    </nav>
  </aside>
);

export default StaffSidebar; 