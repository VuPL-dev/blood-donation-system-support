import React, { useState, useEffect } from "react";
import axios from "../utils/axiosConfig";
import { FaTint } from 'react-icons/fa';

const BLOOD_GROUPS = [
  { id: 1, label: "A+" },
  { id: 2, label: "A-" },
  { id: 3, label: "B+" },
  { id: 4, label: "B-" },
  { id: 5, label: "AB+" },
  { id: 6, label: "AB-" },
  { id: 7, label: "O+" },
  { id: 8, label: "O-" },
];

const COMPONENT_TYPES = [
  'Plasma',
  'Red Blood Cells',
  'Platelets',
];

// Blood component minimum limits based on the table
const COMPONENT_MIN_LIMITS = {
  'Plasma': 200,
  'Red Blood Cells': 250,
  'Platelets': 200,
};

const URGENCY_LEVELS = [
  { value: 1, label: "Bình thường" },
  { value: 2, label: "Khẩn cấp" },
];

const HEALTH_STATUS_OPTIONS = [
  { value: '', label: '-- Vui lòng chọn lý do --' },
  { value: 'illness', label: 'Bệnh / Ốm' },
  { value: 'injury', label: 'Chấn thương' },
  { value: 'checkup', label: 'Khám sức khỏe định kỳ' },
  { value: 'symptoms', label: 'Có triệu chứng nghi ngờ (sốt, ho, mệt mỏi...)' },
  { value: 'emergency', label: 'Trường hợp khẩn cấp' },
  { value: 'other', label: 'Khác' },
];

const defaultRequestData = (member) => ({
  user_id: member?.user_id || "",
  blood_group_id: member?.blood_group_id || "",
  component_type: "",
  units_required: 1,
  urgency_level: 1,
  note: "",
});

// Thêm hàm lấy yêu cầu máu gần nhất của bệnh nhân
const fetchLatestBloodRequest = async (user_id) => {
  try {
    const res = await axios.get(`/blood-requests?user_id=${user_id}`);
    // Giả sử API trả về mảng, lấy yêu cầu mới nhất
    return res.data && res.data.length > 0 ? res.data[0] : null;
  } catch {
    return null;
  }
};

const TransfusionPanel = () => {
  const [events, setEvents] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [units, setUnits] = useState('');
  const [updateLoading, setUpdateLoading] = useState(false);
  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);
  const [latestRequest, setLatestRequest] = useState(null);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [healthStatus, setHealthStatus] = useState('');
  const [weight, setWeight] = useState('');
  const [healthUpdateLoading, setHealthUpdateLoading] = useState(false);
  const [healthUpdateSuccess, setHealthUpdateSuccess] = useState('');
  const [healthUpdateError, setHealthUpdateError] = useState('');
  // State cho form tạo blood request
  const [bloodRequestForm, setBloodRequestForm] = useState(null);
  const [bloodRequestLoading, setBloodRequestLoading] = useState(false);
  const [bloodRequestError, setBloodRequestError] = useState('');
  const [bloodRequestSuccess, setBloodRequestSuccess] = useState('');

  useEffect(() => {
    setLoading(true);
    axios.get('/donation-events')
      .then(res => setEvents(res.data))
      .catch(() => setError('Không thể tải danh sách sự kiện'))
      .finally(() => setLoading(false));
  }, []);

  const handleSelectEvent = (event) => {
    setSelectedEvent(event);
    setPatients([]);
    setSelectedPatient(null);
    setError('');
    setSuccess('');
    setLoading(true);
    axios.get(`/event-registrations/${event.event_id}`)
      .then(res => setPatients(res.data.filter(r => r.checkin_status === 1)))
      .catch(() => setError('Không thể tải danh sách bệnh nhân đã check-in'))
      .finally(() => setLoading(false));
  };

  // Khi chọn bệnh nhân, lấy yêu cầu máu gần nhất
  const handleSelectPatient = async (patient) => {
    setSelectedPatient(patient);
    setUnits(patient.units_collected || '');
    setError('');
    setSuccess('');
    setLatestRequest(null);
    const req = await fetchLatestBloodRequest(patient.user_id);
    setLatestRequest(req);
  };

  const handleTransfuse = async () => {
    if (!units || isNaN(units) || Number(units) <= 0) {
      setError('Vui lòng nhập số lượng máu hợp lệ');
      return;
    }
    setUpdateLoading(true);
    setError('');
    setSuccess('');
    try {
      await axios.put(`/event-registrations/${selectedPatient.registration_event_id}`, { units_collected: Number(units) });
      setSuccess('Cập nhật trạng thái truyền máu thành công!');
      // Refresh patients list
      if (selectedEvent) handleSelectEvent(selectedEvent);
      setSelectedPatient(null);
      setUnits('');
    } catch (err) {
      setError(err.response?.data?.message || 'Cập nhật thất bại');
    } finally {
      setUpdateLoading(false);
    }
  };

  // Mở modal tạo yêu cầu máu nâng cao cho bệnh nhân đã chọn
  const handleOpenModal = (patient) => {
    setSelectedMember({
      user_id: patient.user_id,
      full_name: patient.full_name,
      blood_group_id: patient.blood_group_id
    });
    setHealthStatus(patient.health_status || '');
    setWeight(patient.weight || '');
    setHealthUpdateSuccess('');
    setHealthUpdateError('');
    setShowModal(true);
  };

  // Tìm kiếm member
  const handleSearchMember = async () => {
    if (!searchKeyword.trim()) return;
    try {
      const res = await axios.get(`/blood-requests/search/members?keyword=${encodeURIComponent(searchKeyword)}`);
      setSearchResults(res.data);
    } catch {
      setSearchResults([]);
    }
  };

  // Khi chọn member từ search
  const handleSelectSearchedMember = (member) => {
    setSelectedMember(member);
    setHealthStatus(member.health_status || '');
    setWeight(member.weight || '');
    setHealthUpdateSuccess('');
    setHealthUpdateError('');
    setShowModal(false);
  };

  // Cập nhật health status và weight cho member
  const handleUpdateHealthStatus = async () => {
    if (!selectedMember) return;
    if (!healthStatus || !weight) {
      setHealthUpdateError('Vui lòng chọn lý do và nhập cân nặng');
      return;
    }
    setHealthUpdateLoading(true);
    setHealthUpdateError('');
    setHealthUpdateSuccess('');
    try {
      await axios.patch(`/accounts/${selectedMember.user_id}/health-status`, {
        health_status: healthStatus,
        weight: weight
      });
      setHealthUpdateSuccess('Cập nhật thông tin sức khỏe thành công!');
    } catch (err) {
      setHealthUpdateError(err.response?.data?.error || 'Cập nhật thất bại');
    } finally {
      setHealthUpdateLoading(false);
    }
  };

  // Khi mở form tạo blood request
  const handleOpenBloodRequestForm = () => {
    setBloodRequestForm({
      user_id: selectedMember?.user_id || '',
      blood_group_id: selectedMember?.blood_group_id || '',
      component_type: '',
      units_required: 1,
      urgency_level: 1,
      notes: '',
    });
    setBloodRequestError('');
    setBloodRequestSuccess('');
  };

  // Khi đóng form
  const handleCloseBloodRequestForm = () => {
    setBloodRequestForm(null);
    setBloodRequestError('');
    setBloodRequestSuccess('');
  };

  // Xử lý thay đổi form
  const handleBloodRequestChange = (e) => {
    const { name, value } = e.target;
    
    if (name === 'units_required') {
      // Allow any input during typing, validation will happen on blur
      setBloodRequestForm((prev) => ({ ...prev, [name]: value }));
    } else if (name === 'component_type') {
      // When component type changes, reset quantity to minimum for that component
      const minLimit = COMPONENT_MIN_LIMITS[value];
      const newQuantity = minLimit || 10;
      setBloodRequestForm((prev) => ({ 
        ...prev, 
        [name]: value,
        units_required: newQuantity 
      }));
    } else {
      setBloodRequestForm((prev) => ({ 
        ...prev, 
        [name]: name === 'urgency_level' ? Number(value) : value 
      }));
    }
  };

  // Xử lý khi rời khỏi input số lượng
  const handleQuantityBlur = () => {
    const selectedComponent = bloodRequestForm?.component_type;
    let currentValue = bloodRequestForm?.units_required;
    
    // If empty or invalid, set to minimum
    if (!currentValue || currentValue === '' || isNaN(Number(currentValue))) {
      const minLimit = selectedComponent && COMPONENT_MIN_LIMITS[selectedComponent] ? COMPONENT_MIN_LIMITS[selectedComponent] : 10;
      setBloodRequestForm((prev) => ({ ...prev, units_required: minLimit }));
      return;
    }
    
    let numValue = Number(currentValue);
    
    // If the value is less than minimum, set to minimum
    if (selectedComponent && COMPONENT_MIN_LIMITS[selectedComponent]) {
      const minLimit = COMPONENT_MIN_LIMITS[selectedComponent];
      if (numValue < minLimit) {
        setBloodRequestForm((prev) => ({ ...prev, units_required: minLimit }));
        return;
      }
    } else {
      // Default minimum is 10
      if (numValue < 10) {
        setBloodRequestForm((prev) => ({ ...prev, units_required: 10 }));
        return;
      }
    }
    
    // Round to nearest 10
    numValue = Math.round(numValue / 10) * 10;
    setBloodRequestForm((prev) => ({ ...prev, units_required: numValue }));
  };

  // Submit tạo blood request
  const handleSubmitBloodRequest = async (e) => {
    e.preventDefault();
    setBloodRequestLoading(true);
    setBloodRequestError('');
    setBloodRequestSuccess('');
    try {
      await axios.post('/blood-requests', {
        user_id: selectedMember?.user_id,
        blood_group_id: selectedMember?.blood_group_id,
        component_type: bloodRequestForm.component_type,
        units_required: bloodRequestForm.units_required,
        urgency_level: bloodRequestForm.urgency_level,
        notes: bloodRequestForm.notes,
      });
      setBloodRequestSuccess('Tạo yêu cầu máu thành công!');
      setTimeout(() => {
        handleCloseBloodRequestForm();
      }, 1000);
    } catch (err) {
      setBloodRequestError(err.response?.data?.error || 'Không thể tạo yêu cầu máu');
    } finally {
      setBloodRequestLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-xl p-8">
      <h2 className="text-2xl font-bold flex items-center gap-2 mb-6 text-blue-700">
        <FaTint /> Giao diện truyền máu
      </h2>
      {error && <div className="bg-red-50 text-red-700 p-2 rounded mb-2">{error}</div>}
      {success && <div className="bg-blue-100 text-blue-700 p-2 rounded mb-2">{success}</div>}
      <div className="mb-8 p-4 bg-blue-50 rounded-xl border border-blue-200">
        <div className="font-semibold mb-2">Tìm kiếm thành viên</div>
        <div className="flex items-center mb-2 gap-2">
          <input
            type="text"
            placeholder="Nhập CCCD hoặc tên thành viên"
            className="border rounded px-2 py-1 flex-1"
            value={searchKeyword}
            onChange={e => setSearchKeyword(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') handleSearchMember(); }}
          />
          <button className="bg-blue-500 text-white px-3 py-1 rounded" onClick={handleSearchMember}>Tìm kiếm</button>
        </div>
        {searchResults.length > 0 && !selectedMember && (
          <div className="mb-2 bg-white border rounded p-2 max-h-40 overflow-y-auto">
            {searchResults.map(m => (
              <div key={m.user_id} className="flex justify-between items-center py-1 border-b last:border-b-0">
                <span>{m.full_name} ({m.user_id})</span>
                <button className="text-blue-600 underline" onClick={() => handleSelectSearchedMember(m)}>Chọn</button>
              </div>
            ))}
          </div>
        )}
        {selectedMember && (
          <div className="mb-2 p-2 bg-blue-100 rounded">
            <div>Thành viên: <b>{selectedMember.full_name}</b> ({selectedMember.user_id})</div>
            <button className="text-red-500 underline text-sm mt-1" onClick={() => setSelectedMember(null)}>Chọn lại</button>
          </div>
        )}
        {/* Form cập nhật health status và weight */}
        {selectedMember && (
          <div className="mb-2 p-2 bg-gray-50 rounded">
            <div className="mb-2 font-semibold">Cập nhật thông tin sức khỏe</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="reason" className="block mb-1">Chọn lý do:</label>
                <select
                  id="reason"
                  name="reason"
                  value={healthStatus}
                  onChange={e => setHealthStatus(e.target.value)}
                  className="w-full px-3 py-2 border rounded"
                  required
                >
                  {HEALTH_STATUS_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block mb-1">Cân nặng (kg):</label>
                <input
                  type="number"
                  value={weight}
                  onChange={e => setWeight(e.target.value)}
                  placeholder="Nhập cân nặng"
                  className="w-full px-3 py-2 border rounded"
                  required
                />
              </div>
            </div>
            <div className="flex gap-2 mt-3">
              <button
                className="bg-blue-600 text-white px-4 py-2 rounded"
                onClick={handleUpdateHealthStatus}
                disabled={healthUpdateLoading}
              >
                {healthUpdateLoading ? 'Đang cập nhật...' : 'Lưu thông tin'}
              </button>
            </div>
            {healthUpdateError && <div className="text-red-500 mt-2">{healthUpdateError}</div>}
            {healthUpdateSuccess && <div className="text-blue-600 mt-2">{healthUpdateSuccess}</div>}
          </div>
        )}
        {/* Chỉ cho phép tạo blood request khi đã cập nhật thành công */}
        {selectedMember && healthUpdateSuccess && !bloodRequestForm && (
          <button className="ml-2 bg-blue-600 text-white px-3 py-1 rounded" onClick={handleOpenBloodRequestForm}>Tạo yêu cầu máu</button>
        )}
        {/* Form tạo blood request trực tiếp */}
        {bloodRequestForm && (
          <div className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-50">
            <div className="bg-white p-8 rounded-xl shadow-lg w-full max-w-lg">
              <h2 className="text-2xl font-bold mb-6 text-center">Tạo yêu cầu máu cho {selectedMember?.full_name || selectedMember?.user_id}</h2>
              <form onSubmit={handleSubmitBloodRequest} className="space-y-5">
                <input type="hidden" name="user_id" value={bloodRequestForm.user_id} />
                <div className="flex flex-col gap-1">
                  <label className="font-semibold">Nhóm máu</label>
                  <select name="blood_group_id" value={bloodRequestForm.blood_group_id} onChange={handleBloodRequestChange} className="input px-3 py-2 border rounded" required>
                    <option value="">Chọn nhóm máu</option>
                    {BLOOD_GROUPS.map(bg => (
                      <option key={bg.id} value={bg.id}>{bg.label}</option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-semibold">Thành phần máu</label>
                  <select name="component_type" value={bloodRequestForm.component_type} onChange={handleBloodRequestChange} className="input px-3 py-2 border rounded" required>
                    <option value="">Chọn thành phần</option>
                    {COMPONENT_TYPES.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-semibold">Số lượng (ml)</label>
                  <input 
                    type="number" 
                    name="units_required" 
                    step="10"
                    min={bloodRequestForm.component_type && COMPONENT_MIN_LIMITS[bloodRequestForm.component_type] ? COMPONENT_MIN_LIMITS[bloodRequestForm.component_type] : 10}
                    value={bloodRequestForm.units_required} 
                    onChange={handleBloodRequestChange} 
                    onBlur={handleQuantityBlur}
                    className="input px-3 py-2 border rounded" 
                    required 
                  />
                  {bloodRequestForm.component_type && COMPONENT_MIN_LIMITS[bloodRequestForm.component_type] && (
                    <div className="text-sm text-gray-600">
                      Tối thiểu: {COMPONENT_MIN_LIMITS[bloodRequestForm.component_type]} ml
                    </div>
                  )}
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-semibold">Mức độ khẩn cấp</label>
                  <select name="urgency_level" value={bloodRequestForm.urgency_level} onChange={handleBloodRequestChange} className="input px-3 py-2 border rounded" required>
                    {URGENCY_LEVELS.map(level => (
                      <option key={level.value} value={level.value}>{level.label}</option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-4 justify-center mt-6">
                  <button type="submit" disabled={bloodRequestLoading} className="btn btn-primary bg-blue-600 text-white px-6 py-2 rounded font-semibold shadow">Lưu</button>
                  <button type="button" onClick={handleCloseBloodRequestForm} className="btn btn-secondary bg-gray-300 text-gray-800 px-6 py-2 rounded font-semibold shadow">Hủy</button>
                </div>
                {bloodRequestError && <div className="text-red-500 text-center mt-2">{bloodRequestError}</div>}
                {bloodRequestSuccess && <div className="text-green-500 text-center mt-2">{bloodRequestSuccess}</div>}
              </form>
            </div>
          </div>
        )}
      </div>
      {loading && <div>Đang tải...</div>}
      {selectedEvent && (
        <div className="mb-6">
          <div className="mb-2 font-semibold">Chọn bệnh nhân đã check-in:</div>
          <div className="space-y-2">
            {patients.length === 0 && <div>Chưa có bệnh nhân nào đã check-in.</div>}
            {patients.map(p => (
              <div key={p.registration_event_id} className="flex items-center justify-between bg-blue-50 rounded-lg px-4 py-2">
                <span>{p.full_name}</span>
                <button className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition" onClick={() => handleSelectPatient(p)}>Chọn</button>
              </div>
            ))}
          </div>
        </div>
      )}
      {selectedPatient && (
        <div className="mb-4 p-4 bg-blue-50 rounded-xl">
          <div className="mb-2 font-semibold">Bệnh nhân: {selectedPatient.full_name}</div>
          {/* Logic hiển thị theo trạng thái yêu cầu máu */}
          {!latestRequest || latestRequest.status === 1 ? (
            // Chưa có yêu cầu máu hoặc đã bị từ chối
            <button className="bg-blue-600 text-white px-4 py-2 rounded" onClick={() => handleOpenModal(selectedPatient)}>
              Tạo yêu cầu máu
            </button>
          ) : latestRequest.status === 0 ? (
            // Đang chờ duyệt
            <div className="text-blue-700 font-semibold">Yêu cầu máu đang chờ duyệt bởi quản lý.</div>
          ) : latestRequest.status === 2 ? (
            // Đã được duyệt, cho phép truyền máu
            <>
              <div className="mb-2 text-blue-700 font-semibold">Yêu cầu máu đã được duyệt. Có thể tiến hành truyền máu.</div>
              <input
                type="number"
                min="1"
                placeholder="Số lượng máu (ml) đã truyền"
                className="border rounded px-3 py-2 mr-2"
                value={units}
                onChange={e => setUnits(e.target.value)}
              />
              <button className="bg-blue-600 text-white px-4 py-2 rounded mr-2" onClick={handleTransfuse} disabled={updateLoading}>{updateLoading ? 'Đang cập nhật...' : 'Đã truyền xong'}</button>
              <button className="bg-gray-400 text-white px-4 py-2 rounded" onClick={() => setSelectedPatient(null)}>Hủy</button>
            </>
          ) : (
            // Các trạng thái khác
            <div className="text-gray-700">Trạng thái yêu cầu máu: {latestRequest.status}</div>
          )}
        </div>
      )}
    </div>
  );
};

export default TransfusionPanel; 