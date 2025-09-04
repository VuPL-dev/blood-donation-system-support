import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import React from 'react';
import StaffManagerSearchModal from '../components/StaffManagerSearchModal';
import adminService from '../services/adminService';

// Mapping cho nhóm máu từ số sang chữ
const bloodGroupMap = {
  '1': 'A+', '2': 'A−', '3': 'B+', '4': 'B−', '5': 'AB+', '6': 'AB−', '7': 'O+', '8': 'O−',
  'A+': 'A+', 'A-': 'A−', 'B+': 'B+', 'B-': 'B−', 'AB+': 'AB+', 'AB-': 'AB−', 'O+': 'O+', 'O-': 'O−'
};

const AdminDashboard = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [allUsers, setAllUsers] = useState([]);
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { user } = useAuth();
  const navigate = useNavigate();
  const [showStaffManagerModal, setShowStaffManagerModal] = useState(false);
  const [view, setView] = useState('member'); // 'member' or 'staff_manager'
  const [roleFilter, setRoleFilter] = useState('all'); // 'all', 'staff', 'manager'
  const [loadingRoleUserId, setLoadingRoleUserId] = useState(null);
  const [roleChangeMessage, setRoleChangeMessage] = useState('');
  const [roleChangeError, setRoleChangeError] = useState('');
  const [loadingDisableUserId, setLoadingDisableUserId] = useState(null);
  const [disableMessage, setDisableMessage] = useState('');
  const [disableError, setDisableError] = useState('');

  useEffect(() => {
    const fetchUsers = async () => {
      setLoading(true);
      setError('');
      try {
        const users = await adminService.getAllUsers();
        setAllUsers(users);
        setSearchResults(users);
      } catch (err) {
        setError('Failed to fetch users');
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (!searchTerm.trim()) {
      setSearchResults(allUsers);
      return;
    }
    const lowerSearch = searchTerm.toLowerCase();
    const filtered = allUsers.filter(u =>
      (u.full_name && u.full_name.toLowerCase().includes(lowerSearch)) ||
      (u.user_id && u.user_id.toString().includes(lowerSearch))
    );
    setSearchResults(filtered);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString();
  };

  // Filter users by role for each view
  const members = allUsers.filter(u => u.role === 'member');
  const staffManagers = allUsers.filter(u => u.role === 'staff' || u.role === 'manager');

  // Filtered search results for current view
  const filteredResults = (view === 'member' ? members : staffManagers)
    .filter(u => {
      if (view === 'staff_manager' && roleFilter !== 'all') {
        return u.role === roleFilter;
      }
      return true;
    })
    .filter(u => {
      if (!searchTerm.trim()) return true;
      const lowerSearch = searchTerm.toLowerCase();
      return (
        (u.full_name && u.full_name.toLowerCase().includes(lowerSearch)) ||
        (u.user_id && u.user_id.toString().includes(lowerSearch))
      );
    });

  const handleRemoveRole = async (userId, fullName) => {
    if (!window.confirm(`Bạn có chắc muốn gỡ vai trò của tài khoản ${fullName}?`)) return;
    setLoadingRoleUserId(userId);
    setRoleChangeMessage('');
    setRoleChangeError('');
    try {
      await adminService.updateUserRole(userId, 'member');
      setRoleChangeMessage(`Đã gỡ vai trò thành viên cho tài khoản ${fullName}.`);
      // Refresh user list
      const users = await adminService.getAllUsers();
      setAllUsers(users);
      setSearchResults(users);
    } catch (err) {
      setRoleChangeError('Có lỗi xảy ra khi gỡ vai trò.');
    } finally {
      setLoadingRoleUserId(null);
    }
  };

  const handleDisableUser = async (userId, fullName) => {
    if (!window.confirm(`Bạn có chắc muốn vô hiệu hóa tài khoản ${fullName}?`)) return;
    setLoadingDisableUserId(userId);
    setDisableMessage('');
    setDisableError('');
    try {
      await adminService.disableUser(userId);
      setDisableMessage(`Đã vô hiệu hóa tài khoản ${fullName}.`);
      // Refresh user list
      const users = await adminService.getAllUsers();
      setAllUsers(users);
      setSearchResults(users);
    } catch (err) {
      setDisableError('Có lỗi xảy ra khi vô hiệu hóa tài khoản.');
    } finally {
      setLoadingDisableUserId(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="bg-white p-6 rounded-lg shadow-md">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-800">
            Bảng Điều Khiển Quản Trị
          </h1>
          {/* Removed greeting line */}
        </div>

        {/* Add role change requests button here */}
        <div className="mb-4 flex flex-col gap-2">
          <button
            className="bg-blue-500 hover:bg-blue-700 text-white font-semibold px-6 py-2 rounded-md shadow transition self-start mb-2"
            onClick={() => navigate('/role-change-requests')}
            type="button"
          >
            Danh sách yêu cầu vai trò
          </button>
          <div className="flex gap-2">
            <button
              className={`px-4 py-2 rounded-l-md font-semibold border border-blue-600 ${view === 'member' ? 'bg-blue-600 text-white' : 'bg-white text-blue-600'}`}
              onClick={() => setView('member')}
            >
              Thành viên
            </button>
            <button
              className={`px-4 py-2 rounded-r-md font-semibold border border-blue-600 ${view === 'staff_manager' ? 'bg-blue-600 text-white' : 'bg-white text-blue-600'}`}
              onClick={() => setView('staff_manager')}
            >
              Nhân viên & Quản lý
            </button>
          </div>
        </div>

        <div className="mb-8">
          <form onSubmit={handleSearch} className="flex gap-4 items-center">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={view === 'member' ? 'Tìm kiếm thành viên theo tên hoặc CCCD...' : 'Tìm kiếm nhân viên/quản lý theo tên hoặc CCCD...'}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
            />
            <button
              type="submit"
              disabled={loading}
              className={`bg-red-600 text-white px-6 py-2 rounded-md hover:bg-red-700 transition-colors ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {loading ? 'Đang tìm kiếm...' : 'Tìm kiếm'}
            </button>
            {view === 'staff_manager' && (
              <select
                value={roleFilter}
                onChange={e => setRoleFilter(e.target.value)}
                className="ml-2 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                style={{ minWidth: 120 }}
              >
                <option value="all">Tất cả</option>
                <option value="staff">Nhân viên</option>
                <option value="manager">Quản lý</option>
              </select>
            )}
          </form>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-4 rounded-md mb-6">
            {error}
          </div>
        )}

        {roleChangeMessage && (
          <div className="bg-green-50 text-green-700 p-4 rounded-md mb-6">
            {roleChangeMessage}
          </div>
        )}

        {roleChangeError && (
          <div className="bg-red-50 text-red-600 p-4 rounded-md mb-6">
            {roleChangeError}
          </div>
        )}

        {disableMessage && (
          <div className="bg-green-50 text-green-700 p-4 rounded-md mb-6">
            {disableMessage}
          </div>
        )}

        {disableError && (
          <div className="bg-red-50 text-red-600 p-4 rounded-md mb-6">
            {disableError}
          </div>
        )}

        <div className="overflow-x-auto">
          {filteredResults.length > 0 ? (
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    ID (CCCD)
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Tên
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Vai trò hiện tại
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Nhóm máu
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Lần hiến máu gần nhất
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Sẵn sàng hiến máu
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Tình trạng sức khỏe
                  </th>
                  {view === 'member' && (
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Hành động
                    </th>
                  )}
                  {view === 'staff_manager' && (
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider text-right">
                      Chỉnh sửa vai trò
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredResults.map((user) => (
                  <tr key={user.user_id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {user.user_id}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {user.full_name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {user.role === 'member' ? 'Thành viên' : user.role === 'staff' ? 'Nhân viên' : user.role === 'manager' ? 'Quản lý' : user.role}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {user.blood_group_id ? bloodGroupMap[user.blood_group_id] || user.blood_group_id : 'Không có dữ liệu'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatDate(user.last_donation_date)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatDate(user.ready_to_donate_date)}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {user.health_status || 'Không có dữ liệu'}
                    </td>
                    {view === 'member' && (
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {user.is_verified === 2 ? (
                          <span className="text-red-600 font-semibold">Tài khoản đã bị vô hiệu hóa</span>
                        ) : (
                          <button
                            className={`bg-red-500 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded ${loadingDisableUserId === user.user_id ? 'opacity-50 cursor-not-allowed' : ''}`}
                            onClick={() => handleDisableUser(user.user_id, user.full_name)}
                            disabled={loadingDisableUserId === user.user_id}
                          >
                            {loadingDisableUserId === user.user_id ? 'Đang xử lý...' : 'Vô hiệu hóa'}
                          </button>
                        )}
                      </td>
                    )}
                    {view === 'staff_manager' && (user.role === 'staff' || user.role === 'manager') && (
                      <td className="px-6 py-4 text-sm text-right">
                        <button
                          className={`bg-red-500 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded ${loadingRoleUserId === user.user_id ? 'opacity-50 cursor-not-allowed' : ''}`}
                          onClick={() => handleRemoveRole(user.user_id, user.full_name)}
                          disabled={loadingRoleUserId === user.user_id}
                        >
                          {loadingRoleUserId === user.user_id ? 'Đang xử lý...' : 'Gỡ vai trò'}
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="text-center text-gray-500 py-4">
              {searchTerm ? 'Không tìm thấy người dùng.' : (view === 'member' ? 'Không có thành viên nào.' : 'Không có nhân viên/quản lý nào.')}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard; 