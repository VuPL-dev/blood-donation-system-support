import { useState, useEffect } from 'react';
import axios from '../utils/axiosConfig';
import { FaVial, FaSearch, FaUser, FaFlask } from 'react-icons/fa';
import PropTypes from 'prop-types';

const BLOOD_GROUPS = [
  { id: 1, label: 'A+' },
  { id: 2, label: 'A-' },
  { id: 3, label: 'B+' },
  { id: 4, label: 'B-' },
  { id: 5, label: 'AB+' },
  { id: 6, label: 'AB-' },
  { id: 7, label: 'O+' },
  { id: 8, label: 'O-' },
];

// Hàm formatDate cho dd/mm/yyyy
const formatDate = (ymd) => {
  if (!ymd) return '';
  const [y, m, d] = ymd.split('-');
  if (!y || !m || !d) return '';
  return `${d.padStart(2, '0')}/${m.padStart(2, '0')}/${y}`;
};

const LabTestPanel = ({ selectedMember, onDone }) => {
  // Step 1: Event selection
  const [events, setEvents] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState(null);
  // Step 2: Member selection
  const [registrations, setRegistrations] = useState([]);
  const [selectedMemberLocal, setSelectedMemberLocal] = useState(null);
  // Step 3: Lab Test Form
  const [labTestForm, setLabTestForm] = useState({
    test_date: '',
    hiv_result: '',
    hbv_result: '',
    hcv_result: '',
    syphilis_result: '',
    malaria_result: '',
    hemoglobin: '',
    hematocrit: '',
    nat_result: '',
    notes: '',
    blood_units: ''
  });
  const [bloodGroupId, setBloodGroupId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [currentStep, setCurrentStep] = useState(1);
  const [labtests, setLabtests] = useState([]);
  const [editingLabTest, setEditingLabTest] = useState(null); // Để lưu labtest đang sửa

  // Load events on mount
  useEffect(() => {
    setLoading(true);
    axios.get('/donation-events')
      .then(res => {
        // Sắp xếp theo ngày gần nhất
        const sorted = [...res.data].sort((a, b) => new Date(b.donation_date) - new Date(a.donation_date));
        setEvents(sorted);
      })
      .catch(() => setError('Không thể tải danh sách sự kiện'))
      .finally(() => setLoading(false));
  }, []);

  // Khi chọn sự kiện, lấy thêm danh sách labtest
  const handleSelectEvent = async (event) => {
    setSelectedEvent(event);
    setRegistrations([]);
    setSelectedMemberLocal(null);
    setCurrentStep(2);
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const regsRes = await axios.get(`/event-registrations/${event.event_id}`);
      setRegistrations(regsRes.data.filter(r => r.checkin_status === 1));
      // Lấy danh sách labtest của sự kiện
      const labsRes = await axios.get(`/labtest?event_id=${event.event_id}`);
      setLabtests(labsRes.data || []);
    } catch {
      setError('Không thể tải danh sách đăng ký hoặc labtest');
    } finally {
      setLoading(false);
    }
  };

  // Khi chọn member, sang bước nhập xét nghiệm
  const handleSelectMember = (member) => {
    setSelectedMemberLocal(member);
    setCurrentStep(3);
    setError('');
    setSuccess('');
    setLabTestForm(form => ({
      ...form,
      test_date: new Date().toISOString().slice(0, 10)
    }));
    setBloodGroupId(member.blood_group_id || '');
  };

  // Xử lý nhập form xét nghiệm
  const handleLabTestChange = (e) => {
    setLabTestForm({ ...labTestForm, [e.target.name]: e.target.value });
  };

  // Tạo lab test
  const handleCreateLabTest = async (e) => {
    e.preventDefault();
    if (!selectedMemberLocal) return;
    if (!bloodGroupId) {
      setError('Vui lòng chọn nhóm máu');
      setLoading(false);
      return;
    }
    // Kiểm tra lượng máu thu hợp lệ (250-500ml)
    const bloodUnits = Number(labTestForm.blood_units);
    if (labTestForm.blood_units && (bloodUnits < 250 || bloodUnits > 500)) {
      setError('Lượng máu phải nằm trong khoảng từ 250 đến 500ml.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const status_result_blood = determineTestResultStatus();
      const selectedBloodGroup = BLOOD_GROUPS.find(bg => String(bg.id) === String(bloodGroupId));
      const labTestData = {
        user_id: selectedMemberLocal.donor_id,
        blood_group: selectedBloodGroup ? selectedBloodGroup.label : '',
        test_date: labTestForm.test_date,
        hiv_result: labTestForm.hiv_result,
        hbv_result: labTestForm.hbv_result,
        hcv_result: labTestForm.hcv_result,
        syphilis_result: labTestForm.syphilis_result,
        malaria_result: labTestForm.malaria_result,
        hemoglobin: labTestForm.hemoglobin,
        hematocrit: labTestForm.hematocrit,
        nat_result: labTestForm.nat_result,
        notes: labTestForm.notes,
        status_result_blood,
        blood_units: labTestForm.blood_units,
        event_id: selectedEvent?.event_id
      };
      if (editingLabTest) {
        // Gọi API update
        await axios.put(`/labtest/${editingLabTest.lab_test_id}`, labTestData);
        setSuccess('Cập nhật kết quả xét nghiệm thành công');
      } else {
        // Gọi API tạo mới
        await axios.post('/labtest', labTestData);
        setSuccess('Tạo kết quả xét nghiệm thành công');
      }
      // Reset lại form và reload
      setLabTestForm({
        test_date: '',
        hiv_result: '',
        hbv_result: '',
        hcv_result: '',
        syphilis_result: '',
        malaria_result: '',
        hemoglobin: '',
        hematocrit: '',
        nat_result: '',
        notes: '',
        blood_units: ''
      });
      setCurrentStep(1);
      setSelectedEvent(null);
      setSelectedMemberLocal(null);
      setRegistrations([]);
      setEditingLabTest(null);
    } catch (err) {
      setError(err.response?.data?.error || 'Tạo/cập nhật kết quả xét nghiệm thất bại');
    } finally {
      setLoading(false);
    }
  };

  const determineTestResultStatus = () => {
    const hasFailResults = [
      labTestForm.hiv_result,
      labTestForm.hbv_result,
      labTestForm.hcv_result,
      labTestForm.syphilis_result,
      labTestForm.malaria_result
    ].some(result => result && result === 'Dương tính');
    return hasFailResults ? 'fail' : 'pass';
  };

  // Reset workflow
  const handleReset = () => {
    setSelectedEvent(null);
    setRegistrations([]);
    setSelectedMemberLocal(null);
    setLabTestForm({
      test_date: '',
      hiv_result: '',
      hbv_result: '',
      hcv_result: '',
      syphilis_result: '',
      malaria_result: '',
      hemoglobin: '',
      hematocrit: '',
      nat_result: '',
      notes: '',
      blood_units: ''
    });
    setCurrentStep(1);
    setError('');
    setSuccess('');
    setEditingLabTest(null);
  };

  // Xử lý khi bấm "Cập nhật xét nghiệm"
  const handleUpdateLabTest = (member, labTest) => {
    setSelectedMemberLocal(member);
    setEditingLabTest(labTest);
    setCurrentStep(3);
    setLabTestForm({
      test_date: labTest.test_date,
      hiv_result: labTest.hiv_result,
      hbv_result: labTest.hbv_result,
      hcv_result: labTest.hcv_result,
      syphilis_result: labTest.syphilis_result,
      malaria_result: labTest.malaria_result,
      hemoglobin: labTest.hemoglobin,
      hematocrit: labTest.hematocrit,
      nat_result: labTest.nat_result,
      notes: labTest.notes,
      blood_units: labTest.blood_units
    });
    setBloodGroupId(member.blood_group_id || '');
  };

  // UI
  return (
    <div className="bg-white rounded-2xl shadow-xl p-8">
      <h2 className="text-2xl font-bold flex items-center gap-2 mb-6 text-blue-700">
        <FaVial /> Quy trình xét nghiệm máu - Staff
      </h2>
      {error && <div className="bg-red-50 text-red-700 p-3 rounded mb-4">{error}</div>}
      {success && <div className="bg-blue-100 text-blue-700 p-3 rounded mb-4">{success}</div>}
      {currentStep === 1 && (
        <div className="mb-6">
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
      )}
      {currentStep === 2 && selectedEvent && (
        <div className="mb-6">
          <h3 className="text-lg font-semibold mb-2">Danh sách người đã check-in sự kiện: <span className="text-blue-600">{selectedEvent.event_name}</span></h3>
          {registrations.length === 0 && <div>Chưa có ai check-in sự kiện này.</div>}
          <div className="space-y-2">
            {registrations.map(reg => {
              const labTest = labtests.find(lab => lab.user_id === reg.donor_id);
              return (
                <div key={reg.registration_event_id} className="flex items-center justify-between bg-gray-50 rounded-lg px-4 py-2">
                  <span>{reg.full_name}</span>
                  {labTest ? (
                    <button
                      className="bg-yellow-600 text-white px-4 py-2 rounded hover:bg-yellow-700"
                      onClick={() => handleUpdateLabTest(reg, labTest)}
                    >
                      Cập nhật xét nghiệm
                    </button>
                  ) : (
                    <button
                      className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
                      onClick={() => handleSelectMember(reg)}
                    >
                      Chọn để xét nghiệm
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          <button className="mt-4 bg-gray-500 text-white px-4 py-2 rounded" onClick={handleReset}>Quay lại chọn sự kiện</button>
        </div>
      )}
      {currentStep === 3 && selectedMemberLocal && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <FaFlask /> Nhập kết quả xét nghiệm máu
          </h3>
          <div className="bg-gray-50 p-4 rounded mb-4">
            <h4 className="font-medium mb-2">Thông tin thành viên:</h4>
            <p><strong>Tên:</strong> {selectedMemberLocal.full_name}</p>
            <p><strong>CCCD:</strong> {selectedMemberLocal.user_id}</p>
            <p><strong>Email:</strong> {selectedMemberLocal.email || 'Chưa cập nhật'}</p>
            <p><strong>Nhóm máu:</strong> {selectedMemberLocal.blood_group_id || 'Chưa cập nhật'}</p>
            <p><strong>Trạng thái sức khỏe:</strong> {selectedMemberLocal.health_status || 'Chưa cập nhật'}</p>
            <p><strong>Cân nặng:</strong> {selectedMemberLocal.weight ? `${selectedMemberLocal.weight} kg` : 'Chưa cập nhật'}</p>
          </div>
          <form onSubmit={handleCreateLabTest} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Nhóm máu</label>
                <select
                  value={bloodGroupId}
                  onChange={e => setBloodGroupId(e.target.value)}
                  className="w-full px-4 py-2 border rounded"
                  required
                >
                  <option value="">Chọn nhóm máu</option>
                  {BLOOD_GROUPS.map(bg => (
                    <option key={bg.id} value={bg.id}>{bg.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Ngày xét nghiệm *</label>
                <input
                  name="test_date"
                  value={labTestForm.test_date}
                  onChange={handleLabTestChange}
                  type="date"
                  required
                  className="w-full px-4 py-2 border rounded"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Lượng máu thu (ml)</label>
                <input
                  name="blood_units"
                  value={labTestForm.blood_units}
                  onChange={handleLabTestChange}
                  type="number"
                  step={10}
                  placeholder="Ví dụ: 350"
                  className="w-full px-4 py-2 border rounded"
                />
              </div>
              {/* Các trường kết quả xét nghiệm như cũ */}
              {/* HIV Result */}
              <div>
                <label className="block text-sm font-medium mb-1">Kết quả HIV</label>
                <div className="flex gap-4">
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="hiv_result"
                      value="Âm tính"
                      checked={labTestForm.hiv_result === 'Âm tính'}
                      onChange={handleLabTestChange}
                    />
                    <span className="ml-2">Âm tính</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="hiv_result"
                      value="Dương tính"
                      checked={labTestForm.hiv_result === 'Dương tính'}
                      onChange={handleLabTestChange}
                    />
                    <span className="ml-2">Dương tính</span>
                  </label>
                </div>
              </div>
              {/* HBV Result */}
              <div>
                <label className="block text-sm font-medium mb-1">Kết quả HBV</label>
                <div className="flex gap-4">
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="hbv_result"
                      value="Âm tính"
                      checked={labTestForm.hbv_result === 'Âm tính'}
                      onChange={handleLabTestChange}
                    />
                    <span className="ml-2">Âm tính</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="hbv_result"
                      value="Dương tính"
                      checked={labTestForm.hbv_result === 'Dương tính'}
                      onChange={handleLabTestChange}
                    />
                    <span className="ml-2">Dương tính</span>
                  </label>
                </div>
              </div>
              {/* HCV Result */}
              <div>
                <label className="block text-sm font-medium mb-1">Kết quả HCV</label>
                <div className="flex gap-4">
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="hcv_result"
                      value="Âm tính"
                      checked={labTestForm.hcv_result === 'Âm tính'}
                      onChange={handleLabTestChange}
                    />
                    <span className="ml-2">Âm tính</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="hcv_result"
                      value="Dương tính"
                      checked={labTestForm.hcv_result === 'Dương tính'}
                      onChange={handleLabTestChange}
                    />
                    <span className="ml-2">Dương tính</span>
                  </label>
                </div>
              </div>
              {/* Syphilis Result */}
              <div>
                <label className="block text-sm font-medium mb-1">Kết quả Giang mai</label>
                <div className="flex gap-4">
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="syphilis_result"
                      value="Âm tính"
                      checked={labTestForm.syphilis_result === 'Âm tính'}
                      onChange={handleLabTestChange}
                    />
                    <span className="ml-2">Âm tính</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="syphilis_result"
                      value="Dương tính"
                      checked={labTestForm.syphilis_result === 'Dương tính'}
                      onChange={handleLabTestChange}
                    />
                    <span className="ml-2">Dương tính</span>
                  </label>
                </div>
              </div>
              {/* Malaria Result */}
              <div>
                <label className="block text-sm font-medium mb-1">Kết quả Sốt rét</label>
                <div className="flex gap-4">
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="malaria_result"
                      value="Âm tính"
                      checked={labTestForm.malaria_result === 'Âm tính'}
                      onChange={handleLabTestChange}
                    />
                    <span className="ml-2">Âm tính</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="malaria_result"
                      value="Dương tính"
                      checked={labTestForm.malaria_result === 'Dương tính'}
                      onChange={handleLabTestChange}
                    />
                    <span className="ml-2">Dương tính</span>
                  </label>
                </div>
              </div>
              {/* NAT Result */}
              <div>
                <label className="block text-sm font-medium mb-1">Kết quả NAT</label>
                <div className="flex gap-4">
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="nat_result"
                      value="Âm tính"
                      checked={labTestForm.nat_result === 'Âm tính'}
                      onChange={handleLabTestChange}
                    />
                    <span className="ml-2">Âm tính</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="nat_result"
                      value="Dương tính"
                      checked={labTestForm.nat_result === 'Dương tính'}
                      onChange={handleLabTestChange}
                    />
                    <span className="ml-2">Dương tính</span>
                  </label>
                </div>
              </div>
              {/* Hemoglobin */}
              <div>
                <label className="block text-sm font-medium mb-1">Hemoglobin (g/dL)</label>
                <input
                  name="hemoglobin"
                  value={labTestForm.hemoglobin}
                  onChange={handleLabTestChange}
                  type="number"
                  step="0.1"
                  placeholder="Ví dụ: 14.5"
                  className="w-full px-4 py-2 border rounded"
                />
              </div>
              {/* Hematocrit */}
              <div>
                <label className="block text-sm font-medium mb-1">Hematocrit (%)</label>
                <input
                  name="hematocrit"
                  value={labTestForm.hematocrit}
                  onChange={handleLabTestChange}
                  type="number"
                  step="0.1"
                  placeholder="Ví dụ: 42.5"
                  className="w-full px-4 py-2 border rounded"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Ghi chú</label>
              <textarea
                name="notes"
                value={labTestForm.notes}
                onChange={handleLabTestChange}
                placeholder="Ghi chú bổ sung về kết quả xét nghiệm..."
                rows="3"
                className="w-full px-4 py-2 border rounded"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? 'Đang tạo...' : 'Tạo kết quả xét nghiệm'}
            </button>
            <button
              type="button"
              onClick={() => setCurrentStep(2)}
              className="bg-gray-500 text-white px-4 py-2 rounded ml-2"
            >
              Quay lại danh sách check-in
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

LabTestPanel.propTypes = {
  selectedMember: PropTypes.object,
  onDone: PropTypes.func,
};

export default LabTestPanel; 