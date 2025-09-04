import { useEffect, useState } from 'react';
import axios from '../utils/axiosConfig';
import { FaCheck, FaTimes, FaSpinner, FaEye } from 'react-icons/fa';
import { getBloodRequests, updateBloodRequestStatus, updateRequestStatusByManager } from '../services/bloodRequestService';
import { toast } from 'react-toastify';
import { managerService } from '../services/managerService';
import React from 'react';

const bloodGroupMap = {
  '1': 'A+', '2': 'A−', '3': 'B+', '4': 'B−', '5': 'AB+', '6': 'AB−', '7': 'O+', '8': 'O−',
  'A+': '1', 'A-': '2', 'B+': '3', 'B-': '4', 'AB+': '5', 'AB-': '6', 'O+': '7', 'O-': '8'
};

// Status codes from backend
const STATUS = {
  PENDING: 0, // Pending approval
  APPROVED: 1, // Approved
  REJECTED: 2, // Rejected
  RECEIVED: 3, // Blood received
  FAILED: 4 // Blood received failed
};

const EMERGENCY_MESSAGE =
  'Lượng máu được yêu cầu nhận hiện không còn đủ trong kho máu, vui lòng tạo sự kiện hiến máu khẩn cấp để yêu cầu thêm loại máu đó từ người hiến';

// Rejection reasons dropdown options
const REJECTION_REASONS = [
  'Trùng lặp yêu cầu',
  'Bác sĩ quyết định không cần truyền máu nữa (do đổi hướng điều trị)',
  'Yêu cầu bị nghi ngờ lạm dụng hoặc sai mục đích do yêu cầu số lượng quá lớn',
  'Tình trạng kho máu đang được ưu tiên cho ca cấp cứu'
];

// Modal hiển thị chi tiết yêu cầu máu
const RequestDetailModal = ({ isOpen, onClose, request }) => {
  if (!isOpen || !request) return null;

  const formatDate = (dateString) => {
    if (!dateString) return 'Chưa có';
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusText = (status) => {
    switch (status) {
      case STATUS.PENDING: return 'Đang chờ duyệt';
      case STATUS.APPROVED: return 'Đã được chấp nhận';
      case STATUS.REJECTED: return 'Đã bị từ chối';
      case STATUS.RECEIVED: return 'Nhận máu thành công';
      case STATUS.FAILED: return 'Nhận máu thất bại';
      default: return 'Không xác định';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case STATUS.PENDING: return 'bg-yellow-100 text-yellow-700';
      case STATUS.APPROVED: return 'bg-green-100 text-green-700';
      case STATUS.REJECTED: return 'bg-red-100 text-red-700';
      case STATUS.RECEIVED: return 'bg-blue-100 text-blue-700';
      case STATUS.FAILED: return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 relative w-[600px] max-h-[80vh] overflow-y-auto">
        <button
          className="absolute top-4 right-4 text-gray-500 hover:text-gray-700 text-xl"
          onClick={onClose}
        >
          ×
        </button>
        <h2 className="text-xl font-bold mb-6 text-center">Chi tiết yêu cầu máu</h2>
        
        <div className="space-y-4">
          {/* Thông tin cơ bản */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <h3 className="font-semibold text-lg mb-3 text-blue-600">Thông tin yêu cầu</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="font-medium">ID yêu cầu:</span>
                <span className="ml-2">{request.request_id}</span>
              </div>
              <div>
                <span className="font-medium">Ngày yêu cầu:</span>
                <span className="ml-2">{formatDate(request.request_date)}</span>
              </div>
              <div>
                <span className="font-medium">Trạng thái:</span>
                <span className={`ml-2 px-2 py-1 rounded-full text-xs font-semibold ${getStatusColor(request.status)}`}>
                  {getStatusText(request.status)}
                </span>
              </div>
              <div>
                <span className="font-medium">Mức độ khẩn cấp:</span>
                <span className="ml-2">
                  {request.urgency_level === 2 ? (
                    <span className="px-2 py-1 rounded-full bg-red-100 text-red-700 text-xs font-semibold">Khẩn cấp</span>
                  ) : (
                    <span className="px-2 py-1 rounded-full bg-green-100 text-green-700 text-xs font-semibold">Bình thường</span>
                  )}
                </span>
              </div>
            </div>
          </div>

          {/* Thông tin người yêu cầu */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <h3 className="font-semibold text-lg mb-3 text-blue-600">Thông tin người yêu cầu</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="font-medium">Họ tên:</span>
                <span className="ml-2">{request.full_name || request.requester_name || 'Chưa có'}</span>
              </div>
                             <div>
                 <span className="font-medium">CCCD:</span>
                 <span className="ml-2">{request.requester_id || request.user_id || 'Chưa có'}</span>
               </div>
              <div>
                <span className="font-medium">Nhóm máu:</span>
                <span className="ml-2">{bloodGroupMap[request.blood_group_id] || request.blood_group_id || 'Chưa có'}</span>
              </div>
              <div>
                <span className="font-medium">Nhân viên tạo:</span>
                <span className="ml-2">{request.staff_name || request.creater_id || 'Chưa có'}</span>
              </div>
            </div>
          </div>

          {/* Thông tin máu yêu cầu */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <h3 className="font-semibold text-lg mb-3 text-blue-600">Thông tin máu yêu cầu</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="font-medium">Thành phần máu:</span>
                <span className="ml-2">{request.component_type || 'Chưa có'}</span>
              </div>
              <div>
                <span className="font-medium">Số lượng yêu cầu:</span>
                <span className="ml-2">{request.units_required || 0} ml</span>
              </div>
            </div>
          </div>

          {/* Ghi chú */}
          {request.notes && (
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="font-semibold text-lg mb-3 text-blue-600">Ghi chú</h3>
              <div className="bg-white p-3 rounded border">
                <pre className="whitespace-pre-wrap text-sm">{request.notes}</pre>
              </div>
            </div>
          )}

          {/* Lý do từ chối (nếu có) */}
          {request.status === STATUS.REJECTED && request.notes && request.notes.includes('[Rejected]:') && (
            <div className="bg-red-50 p-4 rounded-lg">
              <h3 className="font-semibold text-lg mb-3 text-red-600">Lý do từ chối</h3>
              <div className="bg-white p-3 rounded border">
                <pre className="whitespace-pre-wrap text-sm text-red-700">
                  {request.notes.split('[Rejected]:')[1]?.trim() || 'Không có lý do cụ thể'}
                </pre>
              </div>
            </div>
          )}

          {/* Lý do thất bại (nếu có) */}
          {request.status === STATUS.FAILED && request.notes && request.notes.includes('[Failed]:') && (
            <div className="bg-red-50 p-4 rounded-lg">
              <h3 className="font-semibold text-lg mb-3 text-red-600">Lý do thất bại</h3>
              <div className="bg-white p-3 rounded border">
                <pre className="whitespace-pre-wrap text-sm text-red-700">
                  {request.notes.split('[Failed]:')[1]?.trim() || 'Không có lý do cụ thể'}
                </pre>
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end mt-6">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};

const AcceptRequestModal = ({ isOpen, onClose, onConfirm, onCreateEmergency, requestAmount, stockAmount, bloodType, bloodComponent }) => {
  if (!isOpen) return null;
  const isEnough = stockAmount >= requestAmount;
  return (
    <div className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 relative w-[400px]">
        {/* Nút trở lại */}
        <button
          className="absolute top-2 left-2 text-gray-500 text-sm"
          onClick={onClose}
        >
          ← Trở lại
        </button>
        <h2 className="text-xl font-bold mb-4 text-center">Xác nhận yêu cầu nhận máu</h2>
        <div className="mb-2">Số lượng máu yêu cầu: <b>{requestAmount} ml</b></div>
        <div className="mb-2">Số lượng còn trong kho: <b>{stockAmount} ml</b></div>
        <div className="mb-2">Nhóm máu: <b>{bloodType}</b></div>
        <div className="mb-4">Thành phần máu: <b>{bloodComponent}</b></div>
        {!isEnough && (
          <button
            className="bg-red-500 text-white px-4 py-2 rounded w-full mb-2"
            onClick={onCreateEmergency}
          >
            Tạo sự kiện khẩn cấp
          </button>
        )}
        <button
          className={`bg-blue-500 text-white px-4 py-2 rounded w-full ${!isEnough ? "opacity-50 cursor-not-allowed" : "hover:bg-blue-600"}`}
          onClick={onConfirm}
          disabled={!isEnough}
        >
          Xác nhận
        </button>
      </div>
    </div>
  );
};

const RejectRequestModal = ({ isOpen, onClose, onConfirm, request }) => {
  const [selectedReason, setSelectedReason] = useState('');
  const [customReason, setCustomReason] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async () => {
    if (!selectedReason && !customReason.trim()) {
      toast.error('Vui lòng chọn hoặc nhập lý do từ chối');
      return;
    }

    setLoading(true);
    try {
      const rejectReason = selectedReason || customReason;
      await onConfirm(rejectReason);
      setSelectedReason('');
      setCustomReason('');
      onClose();
    } catch (error) {
      console.error('Error rejecting request:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 relative w-[500px] max-h-[80vh] overflow-y-auto">
        <button
          className="absolute top-2 left-2 text-gray-500 text-sm"
          onClick={onClose}
        >
          ← Trở lại
        </button>
        <h2 className="text-xl font-bold mb-4 text-center">Từ chối yêu cầu máu</h2>
        
        <div className="mb-4">
          <p className="text-gray-600 mb-2">Yêu cầu từ: <b>{request?.full_name}</b></p>
          <p className="text-gray-600 mb-2">Nhóm máu: <b>{bloodGroupMap[request?.blood_group_id] || request?.blood_group_id}</b></p>
          <p className="text-gray-600 mb-2">Thành phần: <b>{request?.component_type}</b></p>
          <p className="text-gray-600 mb-4">Số lượng: <b>{request?.units_required} ml</b></p>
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
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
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
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows="3"
            />
          </div>
        </div>

        <div className="flex gap-3 justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-600 bg-gray-200 rounded-md hover:bg-gray-300"
            disabled={loading}
          >
            Hủy
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading || (!selectedReason && !customReason.trim())}
            className="px-4 py-2 bg-red-500 text-white rounded-md hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Đang xử lý...' : 'Từ chối yêu cầu'}
          </button>
        </div>
      </div>
    </div>
  );
};

const BloodRequestsPanel = ({ onTriggerEmergencyEvent }) => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState({ blood_group_id: '', status: '', urgency_level: '' });
  const [emergencyRequestId, setEmergencyRequestId] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [stockAmount, setStockAmount] = useState(0);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [requestToReject, setRequestToReject] = useState(null);
  // Thêm state cho modal chi tiết
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedRequestForDetail, setSelectedRequestForDetail] = useState(null);

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async (params = {}) => {
    setLoading(true);
    setError('');
    try {
      let urlParams = {};
      if (params.blood_group_id) {
        urlParams.blood_group_id = params.blood_group_id; // truyền thẳng số, không map
      }
      if (params.status !== '') urlParams.status = params.status;
      if (params.urgency_level !== '') urlParams.urgency_level = params.urgency_level;
      const res = await getBloodRequests(urlParams);
      let data = [];
      if (Array.isArray(res.data)) {
        data = res.data;
      } else if (res.data && Array.isArray(res.data.requests)) {
        data = res.data.requests;
      }
      setRequests(data);
    } catch (err) {
      setError('Không thể tải danh sách yêu cầu máu');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    fetchRequests(search);
  };

  const handleReset = () => {
    setSearch({ blood_group_id: '', status: '', urgency_level: '' });
    fetchRequests();
  };

  const handleAccept = async (request_id) => {
    try {
      await updateRequestStatusByManager(request_id, STATUS.APPROVED);
      fetchRequests();
      toast.success('Chấp nhận yêu cầu thành công');
      setModalOpen(false);
    } catch (err) {
      // Check for not enough blood error (customize this check as needed)
      const msg = err?.response?.data?.error || err?.response?.data?.message || err?.message || '';
      if (
        msg.toLowerCase().includes('not enough') ||
        msg.toLowerCase().includes('không đủ') ||
        msg.toLowerCase().includes('hết')
      ) {
        setEmergencyRequestId(request_id);
        toast.info(EMERGENCY_MESSAGE, { autoClose: 8000, position: 'top-center' });
      } else {
        alert('Duyệt yêu cầu thất bại!');
      }
    }
  };

  const handleReject = async (request_id, reject_reason) => {
    try {
      await updateRequestStatusByManager(request_id, STATUS.REJECTED, { reject_reason });
      fetchRequests();
      toast.success('Từ chối yêu cầu thành công');
    } catch (err) {
      toast.error('Từ chối yêu cầu thất bại!');
      throw err;
    }
  };

  const handleRejectClick = (request) => {
    setRequestToReject(request);
    setRejectModalOpen(true);
  };

  // Hàm lấy số lượng máu còn trong kho theo nhóm máu và thành phần máu
  const fetchStockAmount = async (blood_group_id, component_type) => {
    try {
      const res = await managerService.getAllBloodUnits();
      const reqGroup = bloodGroupMap[blood_group_id] || blood_group_id;
      const validUnits = (res || []).filter(u =>
        u.status === 0 &&
        (bloodGroupMap[u.blood_group_id] || u.blood_group_id) === reqGroup &&
        u.component_type === component_type
      );
      
      const total = validUnits.reduce((sum, u) => sum + (Number(u.quantity) || 0), 0);
      setStockAmount(total);
    } catch {
      setStockAmount(0);
    }
  };

  // Khi bấm nút "Chấp nhận yêu cầu"
  const handleAcceptClick = async (req) => {
    setSelectedRequest(req);
    await fetchStockAmount(req.blood_group_id, req.component_type);
    setModalOpen(true);
  };

  // Hàm hiển thị modal chi tiết
  const handleViewDetail = (request) => {
    setSelectedRequestForDetail(request);
    setDetailModalOpen(true);
  };

  // Hàm kiểm tra xem yêu cầu đã được xử lý chưa (đã chấp nhận, từ chối, nhận máu thành công, hoặc nhận máu thất bại)
  const isRequestProcessed = (request) => {
    return request.status === STATUS.APPROVED || 
           request.status === STATUS.REJECTED || 
           request.status === STATUS.RECEIVED || 
           request.status === STATUS.FAILED;
  };

  return (
    <div className="bg-white rounded-2xl shadow-xl p-8">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Quản lý yêu cầu máu</h2>
      </div>

      {/* Filter Bar */}
      <div className="flex gap-4 mb-6">
        <select
          value={search.blood_group_id}
          onChange={(e) => setSearch({ ...search, blood_group_id: e.target.value })}
          className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Tất cả nhóm máu</option>
          <option value="1">A+</option>
          <option value="2">A-</option>
          <option value="3">B+</option>
          <option value="4">B-</option>
          <option value="5">AB+</option>
          <option value="6">AB-</option>
          <option value="7">O+</option>
          <option value="8">O-</option>
        </select>

        <select
          value={search.status}
          onChange={(e) => setSearch({ ...search, status: e.target.value })}
          className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="0">Đang chờ duyệt</option>
          <option value="1">Đã được chấp nhận</option>
          <option value="2">Đã bị từ chối</option>
          <option value="3">Nhận máu thành công</option>
          <option value="4">Nhận máu thất bại</option>
        </select>

        <select
          value={search.urgency_level}
          onChange={(e) => setSearch({ ...search, urgency_level: e.target.value })}
          className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Tất cả mức độ</option>
          <option value="1">Bình thường</option>
          <option value="2">Khẩn cấp</option>
        </select>

        <button
          onClick={handleSearch}
          className="px-6 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600"
        >
          Tìm kiếm
        </button>

        <button
          onClick={handleReset}
          className="px-6 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600"
        >
          Đặt lại
        </button>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center items-center h-64">
          <FaSpinner className="animate-spin text-4xl text-blue-500" />
        </div>
      ) : error ? (
        <div className="text-red-500 text-center">{error}</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tên người cần máu</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nhóm máu</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Thành phần</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Số lượng yêu cầu (ml)</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Mức độ khẩn cấp</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Trạng thái</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Hành động</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {requests.map((req) => (
                <tr key={req.request_id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{req.request_id}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{req.full_name || req.requester_name || ''}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{bloodGroupMap[req.blood_group_id] || req.blood_group_id}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{req.component_type}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{req.units_required}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {req.urgency_level === 2 ? (
                      <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">Khẩn cấp</span>
                    ) : (
                      <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">Bình thường</span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {req.status === STATUS.PENDING && 'Đang chờ duyệt'}
                    {req.status === STATUS.APPROVED && 'Đã được chấp nhận'}
                    {req.status === STATUS.REJECTED && 'Đã bị từ chối'}
                    {req.status === STATUS.RECEIVED && 'Nhận máu thành công'}
                    {req.status === STATUS.FAILED && 'Nhận máu thất bại'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    {req.status === STATUS.PENDING ? (
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleAcceptClick(req)}
                          className="text-green-600 hover:text-green-900 bg-green-100 hover:bg-green-200 px-3 py-1 rounded-md text-xs"
                        >
                          Chấp nhận yêu cầu
                        </button>
                        <button
                          onClick={() => handleRejectClick(req)}
                          className="text-red-600 hover:text-red-900 bg-red-100 hover:bg-red-200 px-3 py-1 rounded-md text-xs"
                        >
                          Từ chối yêu cầu
                        </button>
                      </div>
                    ) : isRequestProcessed(req) ? (
                      <button
                        onClick={() => handleViewDetail(req)}
                        className="text-blue-600 hover:text-blue-900 bg-blue-100 hover:bg-blue-200 px-3 py-1 rounded-md text-xs flex items-center gap-1"
                      >
                        <FaEye className="text-xs" />
                        Chi tiết
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Accept Request Modal */}
      <AcceptRequestModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onConfirm={() => handleAccept(selectedRequest?.request_id)}
        onCreateEmergency={() => {
          setModalOpen(false);
          onTriggerEmergencyEvent();
        }}
        requestAmount={selectedRequest?.units_required || 0}
        stockAmount={stockAmount}
        bloodType={bloodGroupMap[selectedRequest?.blood_group_id] || selectedRequest?.blood_group_id}
        bloodComponent={selectedRequest?.component_type}
      />

      {/* Reject Request Modal */}
      <RejectRequestModal
        isOpen={rejectModalOpen}
        onClose={() => setRejectModalOpen(false)}
        onConfirm={(reason) => handleReject(requestToReject?.request_id, reason)}
        request={requestToReject}
      />

      {/* Detail Modal */}
      <RequestDetailModal
        isOpen={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        request={selectedRequestForDetail}
      />
    </div>
  );
};

export default BloodRequestsPanel; 