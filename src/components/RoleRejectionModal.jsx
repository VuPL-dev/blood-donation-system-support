import React, { useState } from 'react';

const REJECTION_REASONS = [
  'Không có tên, thông tin trong danh sách nhân viên/quản lý đang hoạt động trong cơ sở',
  'Nhân viên/quản lý đã chuyển công tác sang cơ sở khác',
  'Nhân viên/quản lý đã bị đình chỉ công tác'
];

const RoleRejectionModal = ({ isOpen, onClose, onConfirm, account, loading }) => {
  const [selectedReason, setSelectedReason] = useState('');
  const [customReason, setCustomReason] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async () => {
    if (!selectedReason && !customReason.trim()) {
      alert('Vui lòng chọn hoặc nhập lý do từ chối');
      return;
    }

    const rejectionReason = selectedReason || customReason;
    await onConfirm(rejectionReason);
    
    // Reset form
    setSelectedReason('');
    setCustomReason('');
  };

  const handleClose = () => {
    setSelectedReason('');
    setCustomReason('');
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 relative w-[600px] max-h-[80vh] overflow-y-auto">
        <button
          className="absolute top-4 right-4 text-gray-500 hover:text-gray-700 text-2xl font-bold"
          onClick={handleClose}
          disabled={loading}
        >
          ×
        </button>
        
        <h2 className="text-xl font-bold mb-4 text-center text-red-600">Lý do từ chối</h2>
        
        <div className="mb-4">
          <p className="text-gray-600 mb-2">Tài khoản: <b>{account?.full_name || account?.user_id}</b></p>
          <p className="text-gray-600 mb-2">Email: <b>{account?.email}</b></p>
          <p className="text-gray-600 mb-2">Vai trò yêu cầu: <b>{account?.role === 'member' ? 'Thành viên' : account?.role === 'staff' ? 'Nhân viên' : account?.role === 'manager' ? 'Quản lý' : account?.role}</b></p>
          <p className="text-gray-600 mb-4">Ngày đăng ký: <b>{account?.created_at ? new Date(account.created_at).toLocaleDateString('vi-VN') : '-'}</b></p>
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Lý do từ chối *
          </label>
          
          <div className="mb-3">
            <select
              value={selectedReason}
              onChange={(e) => {
                setSelectedReason(e.target.value);
                if (e.target.value) setCustomReason('');
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
              disabled={loading}
            >
              <option value="">Chọn lý do từ chối</option>
              {REJECTION_REASONS.map((reason, index) => (
                <option key={index} value={reason}>{reason}</option>
              ))}
            </select>
          </div>

          <div className="mb-3">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Hoặc nhập lý do khác:
            </label>
            <textarea
              value={customReason}
              onChange={(e) => {
                setCustomReason(e.target.value);
                if (e.target.value) setSelectedReason('');
              }}
              placeholder="Nhập lý do từ chối..."
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
              rows="3"
              disabled={loading}
            />
          </div>
        </div>

        <div className="flex gap-3 justify-end">
          <button
            onClick={handleClose}
            className="px-4 py-2 text-gray-600 bg-gray-200 rounded-md hover:bg-gray-300 disabled:opacity-50"
            disabled={loading}
          >
            Hủy
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading || (!selectedReason && !customReason.trim())}
            className="px-4 py-2 bg-red-500 text-white rounded-md hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Đang xử lý...' : 'Xác nhận từ chối'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default RoleRejectionModal; 