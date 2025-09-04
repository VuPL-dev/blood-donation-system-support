import { useEffect, useState } from 'react';
import axios from '../utils/axiosConfig';
import { FaPlus, FaEdit, FaTrash, FaSpinner } from 'react-icons/fa';
import { FaEye } from 'react-icons/fa';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const initialForm = {
  lab_test_id: '',
  blood_group_id: '',
  component_type: '',
  status: '',
  collection_date: '',
  expiry_date: '',
  quantity: '',
  event_id: ''
};

const BloodUnitsPanel = () => {
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [editId, setEditId] = useState(null);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [filter, setFilter] = useState({ id: '', group: '', status: '', component: '' });
  const [componentTypes, setComponentTypes] = useState([]);
  // Tab state
  const [activeTab, setActiveTab] = useState('units'); // 'units' | 'labtests'
  // Lab test pass state
  const [labTests, setLabTests] = useState([]);
  const [labTestLoading, setLabTestLoading] = useState(false);
  const [labTestError, setLabTestError] = useState('');
  const bloodGroups = [
    { value: '', label: 'Tất cả' },
    { value: 'A+', label: 'A+' },
    { value: 'A-', label: 'A-' },
    { value: 'B+', label: 'B+' },
    { value: 'B-', label: 'B-' },
    { value: 'AB+', label: 'AB+' },
    { value: 'AB-', label: 'AB-' },
    { value: 'O+', label: 'O+' },
    { value: 'O-', label: 'O-' },
  ];

  const componentTypeOptions = [
    { value: 'Red Blood Cells', label: 'Red Blood Cells (Hồng cầu)' },
    { value: 'Plasma', label: 'Plasma (Huyết tương)' },
    { value: 'Platelets', label: 'Platelets (Tiểu cầu)' },
    { value: 'Whole Blood', label: 'Whole Blood (Máu toàn phần)' },
  ];

  const bloodGroupMap = {
    '1': 'A+', '2': 'A-', '3': 'B+', '4': 'B-', '5': 'AB+', '6': 'AB-', '7': 'O+', '8': 'O-',
    'A+': '1', 'A-': '2', 'B+': '3', 'B-': '4', 'AB+': '5', 'AB-': '6', 'O+': '7', 'O-': '8'
  };

  const [showDetailModal, setShowDetailModal] = useState(false);
  const [detailLabTest, setDetailLabTest] = useState(null);
  const [detailUnits, setDetailUnits] = useState([]);

  useEffect(() => {
    fetchUnits();
    // Lấy component types từ API
    axios.get('/blood-units/component-types')
      .then(res => setComponentTypes(res.data.valid_component_types || []))
      .catch(() => setComponentTypes([]));
  }, []);

  // Fetch lab test pass
  const fetchLabTests = async () => {
    setLabTestLoading(true);
    setLabTestError('');
    try {
      const res = await axios.get('/labtest/pass');
      setLabTests(res.data);
    } catch (err) {
      setLabTestError('Không thể tải danh sách mẫu máu đạt yêu cầu');
    } finally {
      setLabTestLoading(false);
    }
  };

  // Khi chuyển tab sang labtests, fetch nếu chưa có
  useEffect(() => {
    if (activeTab === 'labtests' && labTests.length === 0 && !labTestLoading) {
      fetchLabTests();
    }
  }, [activeTab]);

  const fetchUnits = async (params = {}) => {
    setLoading(true);
    setError('');
    try {
      let url = '/blood-units';
      // Convert ký hiệu nhóm máu sang ID nếu có
      let groupId = params.group ? (bloodGroupMap[params.group] || params.group) : '';
      // Nếu có cả group và component, gọi API search
      if (groupId && params.component) {
        url = `/blood-units/search?blood_group_id=${encodeURIComponent(groupId)}&component_type=${encodeURIComponent(params.component)}`;
      } else if (groupId && !params.component) {
        // Chỉ filter theo group (nhóm máu)
        url = `/blood-units/search-by-group?blood_group_id=${encodeURIComponent(groupId)}`;
      } else if (params.component && !groupId) {
        // Nếu chỉ filter theo component_type
        url = `/blood-units/by-component/${encodeURIComponent(params.component)}`;
      } else if (params.status && !params.id && !groupId && !params.component) {
        // Nếu chỉ filter theo status
        url = `/blood-units/search-by-status?status=${encodeURIComponent(params.status)}`;
      } else {
        const query = [];
        if (params.id) query.push(`id=${params.id}`);
        if (params.group) query.push(`group=${params.group}`);
        if (params.status) query.push(`status=${params.status}`);
        if (params.component) query.push(`component=${params.component}`);
        if (query.length) url += '?' + query.join('&');
      }
      const res = await axios.get(url);
      setUnits(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError('Không thể tải danh sách đơn vị máu');
    } finally {
      setLoading(false);
    }
  };

  const handleFilter = e => {
    e.preventDefault();
    fetchUnits(filter);
  };

  const handleReset = () => {
    setFilter({ id: '', group: '', status: '', component: '' });
    fetchUnits();
  };

  // Sửa openCreateModal để nhận thêm maxQuantity (remaining)
  const openCreateModal = (labTestId, maxQuantity) => {
    if (labTestId) {
      const lab = labTests.find(l => String(l.lab_test_id) === String(labTestId));
      // Tính lại remaining
      const used = units.filter(u => String(u.lab_test_id) === String(labTestId)).reduce((sum, u) => sum + (Number(u.quantity) || 0), 0);
      const total = Number(lab?.units_collected) || 0;
      const remaining = typeof maxQuantity === 'number' ? maxQuantity : (total - used);
      // Lấy các component_type đã tạo
      const usedTypes = units.filter(u => String(u.lab_test_id) === String(labTestId)).map(u => u.component_type);
      // Lọc các loại còn lại
      const availableTypes = componentTypeOptions.filter(opt => !usedTypes.includes(opt.value));
      setForm({
        ...initialForm,
        lab_test_id: labTestId,
        status: '0',
        collection_date: lab?.test_date?.slice(0, 10) || '',
        quantity: remaining > 0 ? remaining : '',
        blood_group_id: lab?.group_name && lab?.rh_factor ? '' : '',
        event_id: lab?.event_id || '',
        maxQuantity: remaining > 0 ? remaining : 1,
        availableTypes,
      });
    } else {
      setForm({ ...initialForm, status: '0', availableTypes: componentTypeOptions });
    }
    setEditId(null);
    setShowModal(true);
    setFormError('');
  };

  const openEditModal = (unit) => {
    setForm({ ...unit });
    setEditId(unit.blood_unit_id);
    setShowModal(true);
    setFormError('');
  };

  const handleFormChange = e => {
    const { name, value } = e.target;
    // Nếu chọn component_type thì tự động tính expiry_date
    if (name === 'component_type' && form.collection_date) {
      let expiry = '';
      const colDate = new Date(form.collection_date);
      if (value === 'Whole Blood') {
        colDate.setDate(colDate.getDate() + 35);
        expiry = colDate.toISOString().slice(0, 10);
      } else if (value === 'Red Blood Cells') {
        colDate.setDate(colDate.getDate() + 42);
        expiry = colDate.toISOString().slice(0, 10);
      } else if (value === 'Platelets') {
        colDate.setDate(colDate.getDate() + 7);
        expiry = colDate.toISOString().slice(0, 10);
      } else if (value === 'Plasma') {
        colDate.setFullYear(colDate.getFullYear() + 1);
        expiry = colDate.toISOString().slice(0, 10);
      }
      setForm(f => ({ ...f, [name]: value, expiry_date: expiry }));
    } else {
      setForm(f => ({ ...f, [name]: value }));
    }
  };

  const handleFormSubmit = async e => {
    e.preventDefault();
    setFormLoading(true);
    setFormError('');
    try {
      if (editId) {
        await axios.put(`/blood-units/${editId}`, form);
      } else if (activeTab === 'labtests') {
        // Tạo mới từ labtest pass: chỉ gửi lab_test_id và status
        await axios.post('/blood-units', {
          lab_test_id: form.lab_test_id,
          status: 0,
          collection_date: form.collection_date 
        });
      } else {
        await axios.post('/blood-units', form);
      }
      setShowModal(false);
      if (activeTab === 'labtests') {
        setActiveTab('units');
        fetchUnits();
        toast.success(`Đã tự động chia máu từ mẫu xét nghiệm ${form.lab_test_id}.`);
      } else {
        fetchUnits();
        toast.success('Cập nhật thành công đơn vị máu.');
      }
    } catch (err) {
      setFormError(err.response?.data?.error || 'Lưu đơn vị máu thất bại');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (blood_unit_id) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa đơn vị máu này?')) return;
    try {
      await axios.delete(`/blood-units/${blood_unit_id}`);
      fetchUnits();
    } catch (err) {
      alert('Xóa đơn vị máu thất bại!');
    }
  };

  // Hàm so sánh để sort units
  function sortBloodUnits(a, b) {
    // Đơn vị máu còn hạn (status=0) lên trước hết hạn (status=1)
    if (a.status !== b.status) {
      return a.status - b.status;
    }
    // Nếu đều còn hạn, ưu tiên expiry_date gần nhất
    if (a.status === 0 && b.status === 0) {
      if (a.expiry_date && b.expiry_date) {
        return new Date(a.expiry_date) - new Date(b.expiry_date);
      }
      if (a.expiry_date) return -1;
      if (b.expiry_date) return 1;
      return 0;
    }
    // Nếu đều hết hạn, ưu tiên expiry_date cũ hơn lên trước
    if (a.status === 1 && b.status === 1) {
      if (a.expiry_date && b.expiry_date) {
        return new Date(a.expiry_date) - new Date(b.expiry_date);
      }
      if (a.expiry_date) return -1;
      if (b.expiry_date) return 1;
      return 0;
    }
    return 0;
  }

  // Hàm mở modal chi tiết đơn vị máu đã chia
  const openDetailModal = (labTest) => {
    setDetailLabTest(labTest);
    // Lấy các đơn vị máu đã chia từ units theo lab_test_id
    const unitsForLab = units.filter(u => String(u.lab_test_id) === String(labTest.lab_test_id));
    setDetailUnits(unitsForLab);
    setShowDetailModal(true);
  };

  return (
    <div className="bg-white rounded-2xl shadow-xl p-8">
      <ToastContainer position="top-right" autoClose={3000} hideProgressBar newestOnTop closeOnClick pauseOnFocusLoss draggable pauseOnHover />
      {/* Tabs */}
      <div className="flex gap-4 mb-6">
        <button
          className={`px-6 py-2 rounded-t-lg font-bold text-lg border-b-4 transition-colors ${activeTab === 'units' ? 'border-blue-600 text-blue-600 bg-blue-50' : 'border-transparent text-gray-600 bg-gray-100 hover:bg-blue-50'}`}
          onClick={() => setActiveTab('units')}
        >
          Đơn vị máu
        </button>
        <button
          className={`px-6 py-2 rounded-t-lg font-bold text-lg border-b-4 transition-colors ${activeTab === 'labtests' ? 'border-blue-600 text-blue-600 bg-blue-50' : 'border-transparent text-gray-600 bg-gray-100 hover:bg-blue-50'}`}
          onClick={() => setActiveTab('labtests')}
        >
          Mẫu máu đạt yêu cầu
        </button>
      </div>
      {/* Tab content */}
      {activeTab === 'units' && (
        <>
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-blue-600">Quản lý đơn vị máu</h2>
            {/* Đã xóa nút Thêm mới ở đây */}
          </div>
          <form className="flex flex-wrap gap-4 mb-4 items-end" onSubmit={handleFilter}>
            <div className="flex gap-2">
              <select value={filter.group} onChange={e => setFilter(s => ({ ...s, group: e.target.value }))} className="px-3 py-2 border rounded">
                {bloodGroups.map(bg => (
                  <option key={bg.value} value={bg.value}>{bg.label}</option>
                ))}
              </select>
              <select value={filter.component} onChange={e => setFilter(s => ({ ...s, component: e.target.value }))} className="px-3 py-2 border rounded">
                <option value="">Tất cả thành phần</option>
                {componentTypeOptions.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
              <select
                value={filter.status}
                onChange={e => setFilter(s => ({ ...s, status: e.target.value }))}
                className="px-3 py-2 border rounded"
              >
                <option value="">Tất cả trạng thái</option>
                <option value="0">Còn hạn</option>
                <option value="1">Hết hạn</option>
              </select>
              <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded">Lọc</button>
            </div>
            <button type="button" onClick={handleReset} className="ml-2 text-blue-600 underline bg-transparent border-none px-2 py-2">Đặt lại bộ lọc</button>
          </form>
          {error && <div className="bg-red-100 text-red-700 p-2 rounded mb-2">{error}</div>}
          {loading ? (
            <div className="flex justify-center items-center py-16">
              <FaSpinner className="animate-spin text-4xl text-blue-600" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 bg-white rounded-2xl shadow-xl overflow-hidden">
                <thead className="bg-blue-100 sticky top-0 z-10">
                  <tr>
                    {/* <th className="px-6 py-4">ID</th> */}
                    <th className="px-6 py-4">Lab Test ID</th>
                    <th className="px-6 py-4">Donor ID</th>
                    <th className="px-6 py-4">Nhóm máu</th>
                    <th className="px-6 py-4">Thành phần</th>
                    <th className="px-6 py-4">Trạng thái</th>
                    <th className="px-6 py-4">Ngày lấy</th>
                    <th className="px-6 py-4">Ngày hết hạn</th>
                    <th className="px-6 py-4">Số lượng (ml)</th>
                    <th className="px-6 py-4">Hành động</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {Array.isArray(units) && units.sort(sortBloodUnits).map(unit => (
                    <tr key={unit.blood_unit_id}>
                      {/* <td className="px-6 py-4">{unit.blood_unit_id}</td> */}
                      <td className="px-6 py-4">{unit.lab_test_id}</td>
                      <td className="px-6 py-4">{unit.donor_id}</td>
                      <td className="px-6 py-4">{bloodGroupMap[unit.blood_group_id] || unit.blood_group_id}</td>
                      <td className="px-6 py-4">{unit.component_type}</td>
                      <td className="px-6 py-4">
                        {unit.status === 0 ? (
                          <span className="inline-block px-3 py-1 rounded-full bg-green-100 text-green-700 text-xs font-semibold">Còn hạn</span>
                        ) : unit.status === 1 ? (
                          <span className="inline-block px-3 py-1 rounded-full bg-red-100 text-red-700 text-xs font-semibold">Hết hạn</span>
                        ) : unit.status}
                      </td>
                      <td className="px-6 py-4">{unit.collection_date?.slice(0,10)}</td>
                      <td className="px-6 py-4">{unit.expiry_date?.slice(0,10)}</td>
                      <td className="px-6 py-4">{unit.quantity}</td>
                      <td className="px-6 py-4 flex gap-2">
                        <button className="text-blue-600 hover:underline" onClick={() => openEditModal(unit)}><FaEdit /></button>
                        <button className="text-red-600 hover:underline" onClick={() => handleDelete(unit.blood_unit_id)}><FaTrash /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {units.length === 0 && (
                <div className="text-gray-500 text-center py-4">Không có đơn vị máu nào.</div>
              )}
            </div>
          )}
        </>
      )}
      {activeTab === 'labtests' && (
        <>
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-blue-600">Mẫu máu đạt yêu cầu (Lab Test Pass)</h2>
          </div>
          {labTestError && <div className="bg-red-100 text-red-700 p-2 rounded mb-2">{labTestError}</div>}
          {labTestLoading ? (
            <div className="flex justify-center items-center py-16">
              <FaSpinner className="animate-spin text-4xl text-blue-600" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 bg-white rounded-2xl shadow-xl overflow-hidden">
                <thead className="bg-blue-100 sticky top-0 z-10">
                  <tr>
                    <th className="px-6 py-4">Lab Test ID</th>
                    <th className="px-6 py-4">Donor</th>
                    <th className="px-6 py-4">Nhóm máu</th>
                    <th className="px-6 py-4">Ngày xét nghiệm</th>
                    <th className="px-6 py-4">Số lượng máu còn lại</th>
                    <th className="px-6 py-4">Sự kiện</th>
                    <th className="px-6 py-4">Hành động</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {labTests.map(test => {
                    // Tính tổng lượng máu đã nhập từ units
                    const used = units.filter(u => String(u.lab_test_id) === String(test.lab_test_id)).reduce((sum, u) => sum + (Number(u.quantity) || 0), 0);
                    const total = Number(test.units_collected) || 0;
                    const remaining = total - used;
                    const unitsForLab = units.filter(u => String(u.lab_test_id) === String(test.lab_test_id));
                    return (
                      <tr key={test.lab_test_id}>
                        <td className="px-6 py-4">{test.lab_test_id}</td>
                        <td className="px-6 py-4">{test.donor_name || test.full_name || test.user_id}</td>
                        <td className="px-6 py-4">{(test.group_name ? test.group_name : '') + (test.rh_factor ? test.rh_factor : '')}</td>
                        <td className="px-6 py-4">{test.test_date?.slice(0,10)}</td>
                        <td className="px-6 py-4">
                          {remaining > 0 ? (
                            <span className="inline-block px-2 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-semibold">{remaining} / {total} ml</span>
                          ) : (
                            <span className="inline-block px-2 py-1 rounded-full bg-green-100 text-green-700 text-xs font-semibold">Đã nhập đủ</span>
                          )}
                        </td>
                        <td className="px-6 py-4">{test.event_name || ''}</td>
                        <td className="px-6 py-4 flex gap-2">
                          {remaining > 0 && (
                            <button
                              className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-xl text-base font-bold shadow hover:bg-blue-700 transition"
                              onClick={() => openCreateModal(test.lab_test_id, remaining)}
                            >
                              <FaPlus /> Thêm mới đơn vị máu
                            </button>
                          )}
                          <button
                            className="flex items-center gap-2 bg-gray-200 text-blue-700 px-4 py-2 rounded-xl text-base font-bold shadow hover:bg-blue-100 transition"
                            onClick={() => openDetailModal(test)}
                          >
                            <FaEye /> Xem thêm
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {labTests.length === 0 && (
                <div className="text-gray-500 text-center py-4">Không có mẫu máu đạt yêu cầu nào.</div>
              )}
            </div>
          )}
        </>
      )}
      {/* Modal tạo/sửa đơn vị máu */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-3xl p-8 w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-bold">{editId ? 'Cập nhật đơn vị máu' : 'Thêm đơn vị máu mới'}</h3>
              <button onClick={() => setShowModal(false)} className="text-gray-500 hover:text-gray-700 text-2xl" aria-label="Đóng modal">×</button>
            </div>
            <form onSubmit={handleFormSubmit} className="space-y-4">
              {/* Nếu là thêm mới từ labtest pass thì chỉ cho chọn lab_test_id, các trường khác tự động */}
              {activeTab === 'labtests' && !editId ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-base font-medium text-gray-700 mb-1">Mã xét nghiệm máu (lab_test_id)</label>
                    <input type="text" name="lab_test_id" value={form.lab_test_id} disabled className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-gray-100 text-lg shadow-sm" />
                  </div>
                  <div>
                    <label className="block text-base font-medium text-gray-700 mb-1">Trạng thái</label>
                    <input type="text" value="Còn hạn" disabled className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-gray-100 text-lg shadow-sm" />
                  </div>
                  <div className="col-span-2 text-gray-500 text-sm mt-2">
                    Hệ thống sẽ tự động chia máu thành 3 thành phần với ngày hết hạn phù hợp.
                  </div>
                </div>
              ) : editId ? (
                // Chỉnh sửa: chỉ cho đổi trạng thái từ 0 -> 1, các trường khác disable
                <>
                  <div>
                    <label className="block text-base font-medium text-gray-700 mb-1">Mã xét nghiệm máu (lab_test_id)</label>
                    <input type="text" name="lab_test_id" value={form.lab_test_id} disabled className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-gray-100 text-lg shadow-sm" />
                  </div>
                  <div>
                    <label className="block text-base font-medium text-gray-700 mb-1">Nhóm máu</label>
                    <input type="text" name="blood_group_id" value={form.blood_group_id} disabled className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-gray-100 text-lg shadow-sm" />
                  </div>
                  <div>
                    <label className="block text-base font-medium text-gray-700 mb-1">Thành phần máu</label>
                    <input type="text" name="component_type" value={form.component_type} disabled className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-gray-100 text-lg shadow-sm" />
                  </div>
                  <div>
                    <label className="block text-base font-medium text-gray-700 mb-1">Trạng thái</label>
                    <select name="status" value={form.status} onChange={handleFormChange}
                      disabled={form.status === '1'}
                      required
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-lg shadow-sm">
                      <option value="0">Còn hạn</option>
                      <option value="1">Hết hạn</option>
                    </select>
                    {form.status === '1' && <div className="text-gray-500 text-sm mt-1">Không thể chuyển về trạng thái "Còn hạn"</div>}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-base font-medium text-gray-700 mb-1">Ngày lấy</label>
                      <input type="date" name="collection_date" value={form.collection_date} disabled className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-gray-100 text-lg shadow-sm" />
                    </div>
                    <div>
                      <label className="block text-base font-medium text-gray-700 mb-1">Ngày hết hạn</label>
                      <input type="date" name="expiry_date" value={form.expiry_date} disabled className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-gray-100 text-lg shadow-sm" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-base font-medium text-gray-700 mb-1">Số lượng (ml)</label>
                    <input type="number" name="quantity" value={form.quantity} disabled className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-gray-100 text-lg shadow-sm" />
                  </div>
                  <div>
                    <label className="block text-base font-medium text-gray-700 mb-1">ID sự kiện (nếu có)</label>
                    <input type="text" name="event_id" value={form.event_id} disabled className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-gray-100 text-lg shadow-sm" />
                  </div>
                </>
              ) : (
                // Trường hợp thêm mới thủ công (nếu có)
                <>
                  <div>
                    <label className="block text-base font-medium text-gray-700 mb-1">Mã xét nghiệm máu (lab_test_id)</label>
                    <input type="text" name="lab_test_id" value={form.lab_test_id} onChange={handleFormChange} required className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-lg shadow-sm" />
                  </div>
                  <div>
                    <label className="block text-base font-medium text-gray-700 mb-1">Nhóm máu</label>
                    <select name="blood_group_id" value={form.blood_group_id} onChange={handleFormChange} className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-lg shadow-sm">
                      <option value="">Tự động theo xét nghiệm</option>
                      {bloodGroups.filter(bg => bg.value).map(bg => (
                        <option key={bg.value} value={bg.value}>{bg.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-base font-medium text-gray-700 mb-1">Thành phần máu</label>
                    <select name="component_type" value={form.component_type} onChange={handleFormChange} required className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-lg shadow-sm">
                      <option value="">Chọn thành phần</option>
                      {componentTypeOptions.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-base font-medium text-gray-700 mb-1">Trạng thái</label>
                    <select name="status" value={form.status} onChange={handleFormChange} required className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-lg shadow-sm">
                      <option value="">Chọn trạng thái</option>
                      <option value="1">Đã kiểm tra (pass)</option>
                      <option value="0">Còn hạn</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-base font-medium text-gray-700 mb-1">Ngày lấy</label>
                      <input type="date" name="collection_date" value={form.collection_date} onChange={handleFormChange} required className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-lg shadow-sm" />
                    </div>
                    <div>
                      <label className="block text-base font-medium text-gray-700 mb-1">Ngày hết hạn</label>
                      <input type="date" name="expiry_date" value={form.expiry_date} onChange={handleFormChange} required className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-lg shadow-sm" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-base font-medium text-gray-700 mb-1">Số lượng (ml)</label>
                    <input type="number" name="quantity" value={form.quantity} onChange={handleFormChange} required min="1" className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-lg shadow-sm" />
                  </div>
                  <div>
                    <label className="block text-base font-medium text-gray-700 mb-1">ID sự kiện (nếu có)</label>
                    <input type="text" name="event_id" value={form.event_id} onChange={handleFormChange} className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-lg shadow-sm" />
                  </div>
                </>
              )}
              {formError && <div className="bg-red-100 text-red-700 p-2 rounded mb-2">{formError}</div>}
              <div className="flex justify-end gap-4">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors">Hủy</button>
                <button type="submit" disabled={formLoading || (form.availableTypes && form.availableTypes.length === 0)} className={`px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors ${(formLoading || (form.availableTypes && form.availableTypes.length === 0)) ? 'opacity-50 cursor-not-allowed' : ''}`}>{formLoading ? 'Đang lưu...' : 'Lưu'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modal xem chi tiết đơn vị máu đã chia */}
      {showDetailModal && detailLabTest && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-3xl p-8 w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-bold">Chi tiết đơn vị máu</h3>
              <button onClick={() => setShowDetailModal(false)} className="text-gray-500 hover:text-gray-700 text-2xl" aria-label="Đóng modal">×</button>
            </div>
            <div className="mb-4">
              <div className="mb-2"><span className="font-semibold">Tên người hiến máu:</span> {detailLabTest.donor_name || detailLabTest.full_name || detailLabTest.user_id}</div>
              <div className="mb-2"><span className="font-semibold">Lab Test ID:</span> {detailLabTest.lab_test_id}</div>
              <div className="mb-2"><span className="font-semibold">Ngày xét nghiệm:</span> {detailLabTest.test_date?.slice(0,10)}</div>
            </div>
            <div>
              <h4 className="font-semibold mb-2">Danh sách thành phần máu</h4>
              {detailUnits.length > 0 ? (
                <table className="min-w-full divide-y divide-gray-200 bg-white rounded-xl overflow-hidden">
                  <thead className="bg-blue-100">
                    <tr>
                      <th className="px-4 py-2">Thành phần</th>
                      <th className="px-4 py-2">Số lượng (ml)</th>
                      <th className="px-4 py-2">Ngày hết hạn</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {detailUnits.map(unit => (
                      <tr key={unit.blood_unit_id}>
                        <td className="px-4 py-2">{unit.component_type}</td>
                        <td className="px-4 py-2">{unit.quantity}</td>
                        <td className="px-4 py-2">{unit.expiry_date?.slice(0,10)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="text-gray-500 text-center py-4">Chưa có đơn vị máu nào được tạo từ mẫu này.</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BloodUnitsPanel; 