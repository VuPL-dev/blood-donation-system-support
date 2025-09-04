import { useEffect, useState } from 'react';
import axios from '../utils/axiosConfig';
import { FaCalendarCheck } from 'react-icons/fa';
import PropTypes from 'prop-types';

// Hàm formatDate cho dd/mm/yyyy
const formatDate = (ymd) => {
  if (!ymd) return '';
  const [y, m, d] = ymd.split('-');
  if (!y || !m || !d) return '';
  return `${d.padStart(2, '0')}/${m.padStart(2, '0')}/${y}`;
};

const CheckinPanel = ({ onCheckinSuccess }) => {
  const [events, setEvents] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [checkinLoading, setCheckinLoading] = useState('');
  const [success, setSuccess] = useState('');
  const [checkedInMember, setCheckedInMember] = useState(null);
  const [healthStatus, setHealthStatus] = useState('');
  const [weight, setWeight] = useState('');
  const [bloodUnits, setBloodUnits] = useState('');
  const [updateLoading, setUpdateLoading] = useState(false);
  const [updateError, setUpdateError] = useState('');
  const [updateSuccess, setUpdateSuccess] = useState('');

  useEffect(() => {
    setLoading(true);
    axios.get('/donation-events')
      .then(res => setEvents(res.data))
      .catch(() => setError('Không thể tải danh sách sự kiện'))
      .finally(() => setLoading(false));
  }, []);

  const handleSelectEvent = (event) => {
    setSelectedEvent(event);
    setRegistrations([]);
    setError('');
    setSuccess('');
    setLoading(true);
    axios.get(`/event-registrations/${event.event_id}`)
      .then(res => setRegistrations(res.data))
      .catch(() => setError('Không thể tải danh sách đăng ký'))
      .finally(() => setLoading(false));
  };

  const handleCheckin = (registration_event_id) => {
    setCheckinLoading(registration_event_id);
    setError('');
    setSuccess('');
    axios.put(`/event-registrations/${registration_event_id}`, { checkin_status: 1 })
      .then(() => {
        setSuccess('Check-in thành công!');
        // Refresh registrations
        if (selectedEvent) handleSelectEvent(selectedEvent);
        // Lấy member vừa check-in
        const member = registrations.find(r => r.registration_event_id === registration_event_id);
        if (member) {
          setCheckedInMember(member);
          setHealthStatus(member.health_status || '');
          setWeight(member.weight || '');
          setBloodUnits('');
        }
        // Gọi callback nếu có
        if (typeof onCheckinSuccess === 'function') {
          const member = registrations.find(r => r.registration_event_id === registration_event_id);
          if (member) onCheckinSuccess(member);
        }
      })
      .catch(err => {
        setError(err.response?.data?.message || 'Check-in thất bại');
      })
      .finally(() => setCheckinLoading(''));
  };

  // --- Logic cập nhật thông tin sức khỏe ---
  const handleUpdateMember = async () => {
    if (!checkedInMember) return;
    setUpdateLoading(true);
    setUpdateError('');
    setUpdateSuccess('');
    try {
      const res = await updateHealthAndWeight(checkedInMember, healthStatus, weight);
      // Đã bỏ updateBloodUnitsIfNeeded và bloodUnits
      if (res && res.success) {
        setUpdateSuccess(res.message || 'Cập nhật thông tin thành viên thành công!');
      } else if (res && res.error) {
        setUpdateError(res.error);
        return;
      } else {
        setUpdateSuccess('Cập nhật thông tin thành viên thành công!');
      }
    } catch (err) {
      setUpdateError(
        err.response?.data?.error ||
        err.response?.data?.message ||
        err.message ||
        'Cập nhật thất bại'
      );
    } finally {
      setUpdateLoading(false);
    }
  };

  const updateHealthAndWeight = async function (selectedMember, healthStatus, weight) {
    if (healthStatus || weight) {
      return await axios.patch(`/accounts/${selectedMember.donor_id || selectedMember.user_id}/health-status`, {
        health_status: healthStatus,
        weight: weight
      }).then(res => res.data);
    }
  };

  // Xóa các hàm updateBloodUnitsIfNeeded, shouldUpdateBloodUnits, updateBloodUnits và state bloodUnits

  return (
    <div className="bg-white rounded-2xl shadow-xl p-8">
      <h2 className="text-2xl font-bold flex items-center gap-2 mb-6 text-blue-700">
        <FaCalendarCheck /> Lịch sự kiện & Check-in
      </h2>
      {error && <div className="bg-red-50 text-red-700 p-2 rounded mb-2">{error}</div>}
      {success && <div className="bg-blue-100 text-blue-700 p-2 rounded mb-2">{success}</div>}
      {updateError && <div className="bg-red-50 text-red-700 p-2 rounded mb-2">{updateError}</div>}
      {updateSuccess && <div className="bg-blue-100 text-blue-700 p-2 rounded mb-2">{updateSuccess}</div>}
      <div className="mb-4">
        <label className="font-semibold mr-2">Chọn sự kiện:</label>
        <select
          className="border rounded px-3 py-2"
          onChange={e => {
            const ev = events.find(ev => String(ev.event_id) === e.target.value);
            if (ev) handleSelectEvent(ev);
          }}
          value={selectedEvent?.event_id ? String(selectedEvent.event_id) : ''}
        >
          <option value="">-- Chọn sự kiện --</option>
          {events.map(ev => (
            <option key={ev.event_id} value={String(ev.event_id)}>
              {ev.event_name} ({formatDate(ev.donation_date)})
            </option>
          ))}
        </select>
      </div>
      {loading && <div>Đang tải...</div>}
      {selectedEvent && !checkedInMember && (
        <div className="space-y-3">
          {registrations.length === 0 && <div>Chưa có ai đăng ký sự kiện này.</div>}
          {registrations.map(reg => (
            <div key={reg.registration_event_id} className="flex items-center justify-between bg-blue-50 rounded-lg px-4 py-3">
              <span>{reg.full_name}</span>
              {reg.checkin_status === 1 ? (
                <span className="text-blue-600 font-semibold">
                  Đã check-in
                </span>
              ) : (
                <button
                  className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition disabled:opacity-50"
                  onClick={() => handleCheckin(reg.registration_event_id)}
                  disabled={!!checkinLoading}
                >
                  {checkinLoading === reg.registration_event_id ? 'Đang check-in...' : 'Check-in'}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      {/* Form cập nhật thông tin sức khỏe sau khi check-in */}
      {checkedInMember && (
        <div className="mt-8 bg-blue-50 p-4 rounded">
          <h4 className="font-medium mb-2">Cập nhật thông tin thành viên vừa check-in: <span className="text-blue-600">{checkedInMember.full_name}</span></h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Trạng thái sức khỏe</label>
              <input
                type="text"
                value={healthStatus}
                onChange={e => setHealthStatus(e.target.value)}
                placeholder="Ví dụ: Tốt, Không tốt"
                className="w-full px-3 py-2 border rounded"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Cân nặng (kg)</label>
              <input
                type="number"
                value={weight}
                onChange={e => setWeight(e.target.value)}
                placeholder="Ví dụ: 65"
                className="w-full px-3 py-2 border rounded"
              />
            </div>
            {/* Đã xóa trường nhập Lượng máu thu (ml) */}
          </div>
          <div className="flex gap-2 mt-4">
            <button
              onClick={handleUpdateMember}
              disabled={updateLoading}
              className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
            >
              {updateLoading ? 'Đang cập nhật...' : 'Lưu thông tin máu'}
            </button>
            <button
              onClick={() => setCheckedInMember(null)}
              className="bg-gray-600 text-white px-6 py-2 rounded hover:bg-gray-700"
            >
              Quay lại danh sách check-in
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

CheckinPanel.propTypes = {
  onCheckinSuccess: PropTypes.func,
};

export default CheckinPanel; 