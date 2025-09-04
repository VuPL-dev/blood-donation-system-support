import React, { useState } from 'react';

const FAILURE_REASONS = [
  'Bệnh nhân chuyển sơ sở khác',
  'Tủ lạnh vận chuyển máu gặp trục trặc (Tủ giữ máu không đạt nhiệt độ tiêu chuẩn)',
  'Máy truyền máu gặp trục trặc (Máy truyền máu báo lỗi dòng chảy)',
  'Ống dẫn hoặc túi máu bị lỗi kỹ thuật hoặc hư hỏng (Túi máu bị rò rỉ trong quá trình vận chuyển)',
  'Người nhận có dấu hiệu không phù hợp hoặc phản ứng sinh học (Sốt, phát ban, run, tăng nhịp tim bất thường)',
  'Hủy lịch do người bệnh chuyển viện đột xuất',
  'Bệnh nhân qua đời trước khi nhận máu'
];

const bloodGroupMap = {
  '1': 'A+', '2': 'A−', '3': 'B+', '4': 'B−', '5': 'AB+', '6': 'AB−', '7': 'O+', '8': 'O−',
  'A+': 'A+', 'A-': 'A−', 'B+': 'B+', 'B-': 'B−', 'AB+': 'AB+', 'AB-': 'AB−', 'O+': 'O+', 'O-': 'O−'
};

const FailureReasonModal = ({ isOpen, onClose, onConfirm, request, loading }) => {
  const [selectedReason, setSelectedReason] = useState('');
  const [customReason, setCustomReason] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async () => {
    if (!selectedReason && !customReason.trim()) {
      alert('Vui lòng chọn hoặc nhập lý do thất bại');
      return;
    }

    const failReason = selectedReason || customReason;
    await onConfirm(failReason);
    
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
        
        <h2 className="text-xl font-bold mb-4 text-center text-red-600">Lý do thất bại</h2>
        
        <div className="mb-4">
          <p className="text-gray-600 mb-2">Yêu cầu từ: <b>{request?.full_name}</b></p>
          <p className="text-gray-600 mb-2">Nhóm máu: <b>{bloodGroupMap[request?.blood_group_id] || request?.blood_group_id}</b></p>
          <p className="text-gray-600 mb-2">Thành phần: <b>{request?.component_type}</b></p>
          <p className="text-gray-600 mb-4">Số lượng: <b>{request?.units_required} ml</b></p>
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Lý do thất bại *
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
              <option value="">Chọn lý do thất bại</option>
              {FAILURE_REASONS.map((reason, index) => (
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
              placeholder="Nhập lý do thất bại..."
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
            {loading ? 'Đang xử lý...' : 'Xác nhận'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default FailureReasonModal; 