import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import roleChangeService from '../services/roleChangeService';
import adminService from '../services/adminService';
import RoleRejectionModal from '../components/RoleRejectionModal';

const RoleChangeRequestsPage = () => {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(null); // user_id đang xử lý
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [accountToReject, setAccountToReject] = useState(null);
  const { user } = useAuth();

  useEffect(() => {
    const fetchAccounts = async () => {
      setLoading(true);
      setError('');
      
      // Check if user has admin role
      if (!user || user.role !== 'admin') {
        setError('Access denied. Only administrators can view unverified accounts.');
        setLoading(false);
        return;
      }

      try {
        const data = await adminService.getPendingAccounts();
        setAccounts(data);
      } catch (err) {
        if (err.response?.status === 401) {
          setError('You are not authorized to view unverified accounts. Please log in with administrator privileges.');
        } else if (err.response?.status === 403) {
          setError('Access denied. Only administrators can view unverified accounts.');
        } else {
          setError(err.response?.data?.message || err.message || 'Error fetching accounts');
        }
      } finally {
        setLoading(false);
      }
    };
    fetchAccounts();
  }, [user]);

  const handleApprove = async (userId) => {
    setActionLoading(userId);
    setError("");
    try {
      await adminService.approveUser(userId);
      const data = await adminService.getPendingAccounts();
      setAccounts(data);
    } catch (err) {
      setError(err.response?.data?.message || "Error approving request");
    } finally {
      setActionLoading(null);
    }
  };

  const handleRejectClick = (account) => {
    setAccountToReject(account);
    setRejectModalOpen(true);
  };

  const handleReject = async (reason) => {
    if (!accountToReject) return;
    
    setActionLoading(accountToReject.user_id);
    setError("");
    try {
      await adminService.rejectUser(accountToReject.user_id, reason);
      const data = await adminService.getPendingAccounts();
      setAccounts(data);
      setRejectModalOpen(false);
      setAccountToReject(null);
    } catch (err) {
      setError(err.response?.data?.message || "Error rejecting request");
    } finally {
      setActionLoading(null);
    }
  };

  // Show access denied message if user is not admin
  if (user && user.role !== 'admin') {
    return (
      <div className="max-w-4xl mx-auto p-6 bg-white rounded-lg shadow-md mt-8">
        <div className="text-center py-8">
          <div className="text-red-600 text-xl font-semibold mb-4">Từ chối truy cập</div>
          <p className="text-gray-600">
            Chỉ quản trị viên mới có thể xem và quản lý yêu cầu thay đổi vai trò.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-6 bg-white rounded-lg shadow-md mt-8">
      <h2 className="text-2xl font-bold mb-6">Tài khoản yêu cầu cấp vai trò</h2>
      {loading && <div className="text-center py-4">Đang tải...</div>}
      {error && <div className="text-red-600 mb-4 p-4 bg-red-50 rounded-md">{error}</div>}
      {!loading && !error && (
        accounts.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Mã Người Dùng</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Họ Tên</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Vai Trò</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Ngày Đăng Ký</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Trạng Thái</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Hành động</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {accounts.map((acc) => (
                  <tr key={acc.user_id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{acc.user_id}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{acc.full_name || '-'}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{acc.email || '-'}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{acc.role === 'member' ? 'Thành viên' : acc.role === 'staff' ? 'Nhân viên' : acc.role === 'manager' ? 'Quản lý' : acc.role}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{acc.created_at ? new Date(acc.created_at).toLocaleDateString('vi-VN') : '-'}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <span className="px-2 py-1 text-xs font-medium bg-yellow-100 text-yellow-800 rounded-full">Chưa xác thực</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 flex gap-2">
                      <button
                        className="bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded disabled:opacity-50"
                        disabled={actionLoading === acc.user_id}
                        onClick={() => handleApprove(acc.user_id)}
                      >
                        {actionLoading === acc.user_id ? 'Đang xử lý...' : 'Đồng ý'}
                      </button>
                      <button
                        className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded disabled:opacity-50"
                        disabled={actionLoading === acc.user_id}
                        onClick={() => handleRejectClick(acc)}
                      >
                        {actionLoading === acc.user_id ? 'Đang xử lý...' : 'Từ chối'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">Không có tài khoản chưa xác thực nào.</div>
        )
      )}
      
      <RoleRejectionModal
        isOpen={rejectModalOpen}
        onClose={() => {
          setRejectModalOpen(false);
          setAccountToReject(null);
        }}
        onConfirm={handleReject}
        account={accountToReject}
        loading={actionLoading === accountToReject?.user_id}
      />
    </div>
  );
};

export default RoleChangeRequestsPage; 