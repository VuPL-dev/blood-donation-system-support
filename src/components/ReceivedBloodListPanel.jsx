import { useEffect, useState } from 'react';
import { getBloodRequests, updateBloodRequestStatus, markReceived, markFailed } from '../services/bloodRequestService';
import TransfusionPanel from './TransfusionPanel';
import FailureReasonModal from './FailureReasonModal';

const bloodGroupMap = {
  '1': 'A+', '2': 'A−', '3': 'B+', '4': 'B−', '5': 'AB+', '6': 'AB−', '7': 'O+', '8': 'O−',
  'A+': 'A+', 'A-': 'A−', 'B+': 'B+', 'B-': 'B−', 'AB+': 'AB+', 'AB-': 'AB−', 'O+': 'O+', 'O-': 'O−'
};

const STATUS = {
  PENDING: 0, // Pending approval
  APPROVED: 1, // Approved
  REJECTED: 2, // Rejected
  RECEIVED: 3, // Blood collection completed
  FAILED: 4 // Blood collection failed
};

const ReceivedBloodListPanel = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [rowLoading, setRowLoading] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');
  const [showTransfusion, setShowTransfusion] = useState(false);
  const [showFailureModal, setShowFailureModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);

  const fetchRequests = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getBloodRequests();
      let data = Array.isArray(res.data) ? res.data : (res.data && Array.isArray(res.data.requests) ? res.data.requests : []);
      setRequests(data.filter(r => r.status === STATUS.APPROVED));
    } catch (err) {
      setError('Không thể tải danh sách yêu cầu nhận máu');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleUpdateStatus = async (request_id, status) => {
    if (status === STATUS.FAILED) {
      // Show failure reason modal instead of direct confirmation
      const request = requests.find(r => r.request_id === request_id);
      setSelectedRequest(request);
      setShowFailureModal(true);
      return;
    }

    let confirmMsg = '';
    let successMsgText = '';
  
    if (status === STATUS.RECEIVED) {
      confirmMsg = 'Bạn có chắc chắn muốn xác nhận nhận máu thành công?';
      successMsgText = 'Đã xác nhận nhận máu thành công.';
    } else {
      alert('Trạng thái không hợp lệ!');
      return;
    }
  
    if (!window.confirm(confirmMsg)) return;
  
    setRowLoading(request_id);
    try {
      await markReceived(request_id);
      setSuccessMsg(successMsgText);
      setRequests(prev => prev.filter(r => r.request_id !== request_id));
      setTimeout(() => setSuccessMsg(''), 2500);
    } catch (err) {
      alert('Cập nhật trạng thái thất bại!');
    } finally {
      setRowLoading(null);
    }
  };

  const handleFailureConfirm = async (fail_reason) => {
    if (!selectedRequest) return;

    setRowLoading(selectedRequest.request_id);
    try {
      await markFailed(selectedRequest.request_id, fail_reason);
      setSuccessMsg('Đã xác nhận nhận máu thất bại.');
      setRequests(prev => prev.filter(r => r.request_id !== selectedRequest.request_id));
      setTimeout(() => setSuccessMsg(''), 2500);
      setShowFailureModal(false);
      setSelectedRequest(null);
    } catch (err) {
      alert('Cập nhật trạng thái thất bại!');
    } finally {
      setRowLoading(null);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-xl p-8">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-blue-700">Danh sách nhận máu đã được duyệt</h2>
        <button
          className="bg-blue-500 hover:bg-blue-600 text-white font-semibold px-4 py-2 rounded shadow transition"
          onClick={() => setShowTransfusion(true)}
        >
          Giao diện truyền máu
        </button>
      </div>
      {showTransfusion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
          <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-3xl w-full relative">
            <button
              className="absolute top-2 right-2 text-gray-500 hover:text-red-600 text-2xl font-bold"
              onClick={() => setShowTransfusion(false)}
              aria-label="Đóng"
            >
              ×
            </button>
            <TransfusionPanel />
          </div>
        </div>
      )}
      {error && <div className="bg-red-50 text-red-700 p-2 rounded mb-2">{error}</div>}
      {successMsg && <div className="bg-blue-100 text-blue-700 p-2 rounded mb-2">{successMsg}</div>}
      {loading ? (
        <div className="flex justify-center items-center py-16">
          <span className="text-lg text-green-600 animate-pulse">Đang tải...</span>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 bg-white rounded-2xl shadow-xl overflow-hidden">
            <thead className="bg-blue-100 sticky top-0 z-10">
              <tr>
                <th className="px-6 py-4">ID</th>
                <th className="px-6 py-4">Tên người nhận</th>
                <th className="px-6 py-4">Nhóm máu</th>
                <th className="px-6 py-4">Thành phần</th>
                <th className="px-6 py-4">Số lượng (ml)</th>
                <th className="px-6 py-4">Mức độ khẩn cấp</th>
                <th className="px-6 py-4">Trạng thái</th>
                <th className="px-6 py-4">Hành động</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {requests.map(req => (
                <tr key={req.request_id}>
                  <td className="px-6 py-4">{req.request_id}</td>
                  <td className="px-6 py-4">{req.full_name}</td>
                  <td className="px-6 py-4">{bloodGroupMap[req.blood_group_id] || req.blood_group_id}</td>
                  <td className="px-6 py-4">{req.component_type}</td>
                  <td className="px-6 py-4">{req.units_required}</td>
                  <td className="px-6 py-4">
                    {req.urgency_text === 'Khẩn cấp' || req.urgency_level === 2 ? (
                      <span className="inline-block px-3 py-1 rounded-full bg-red-100 text-red-700 text-xs font-semibold">Khẩn cấp</span>
                    ) : (
                      <span className="inline-block px-3 py-1 rounded-full bg-green-100 text-green-700 text-xs font-semibold">Bình thường</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    {req.status === STATUS.APPROVED && (
                      <span className="inline-block px-3 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-semibold">Đã được chấp nhận</span>
                    )}
                    {req.status === STATUS.REJECTED && (
                      <span className="inline-block px-3 py-1 rounded-full bg-red-100 text-red-700 text-xs font-semibold">Đã bị từ chối</span>
                    )}
                    {req.status === STATUS.RECEIVED && (
                      <span className="inline-block px-3 py-1 rounded-full bg-green-100 text-green-700 text-xs font-semibold">Nhận máu thành công</span>
                    )}
                    {req.status === STATUS.FAILED && (
                      <span className="inline-block px-3 py-1 rounded-full bg-gray-200 text-gray-700 text-xs font-semibold">Nhận máu thất bại</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    {rowLoading === req.request_id ? (
                      <span className="text-blue-500 animate-pulse">Đang cập nhật...</span>
                    ) : (
                      <>
                        <button
                          className="bg-blue-500 text-white px-3 py-1 rounded hover:bg-blue-600 mr-2"
                          onClick={() => handleUpdateStatus(req.request_id, STATUS.RECEIVED)}
                        >
                          Nhận máu thành công
                        </button>
                        <button
                          className="bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600"
                          onClick={() => handleUpdateStatus(req.request_id, STATUS.FAILED)}
                        >
                          Nhận máu thất bại
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {requests.length === 0 && (
            <div className="text-gray-500 text-center py-4">Không có yêu cầu nhận máu nào đã được duyệt.</div>
          )}
        </div>
      )}

      <FailureReasonModal
        isOpen={showFailureModal}
        onClose={() => {
          setShowFailureModal(false);
          setSelectedRequest(null);
        }}
        onConfirm={handleFailureConfirm}
        request={selectedRequest}
        loading={rowLoading === selectedRequest?.request_id}
      />
    </div>
  );
};

export default ReceivedBloodListPanel; 