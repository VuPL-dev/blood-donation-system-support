import { useEffect, useState, useRef } from 'react';
import axios from '../utils/axiosConfig';
import { FaPlus, FaEdit, FaTrash, FaSpinner, FaSearch, FaEye } from 'react-icons/fa';
import { FaMapMarkerAlt, FaCalendarAlt, FaUser, FaInfoCircle, FaTint } from 'react-icons/fa';
import { format } from 'date-fns';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import Select from 'react-select';

const initialForm = {
  event_name: '',
  donation_date: '',
  registration_deadline: '',
  end_date: '',
  location: '',
  content: '',
  is_urgent: 0,
  max_donor_count: '',
  blood_group_id: '',
  sponsor_ids: [],
  image: null,
};

const BLOOD_GROUP_OPTIONS = [
  { value: 1, label: 'O+' },
  { value: 2, label: 'O-' },
  { value: 3, label: 'A+' },
  { value: 4, label: 'A-' },
  { value: 5, label: 'B+' },
  { value: 6, label: 'B-' },
  { value: 7, label: 'AB+' },
  { value: 8, label: 'AB-' },
];

// Helper for date formatting
function formatDateDisplay(dateStr) {
  if (!dateStr) return '--';
  const d = new Date(dateStr);
  if (isNaN(d.getTime()) || d.getFullYear() < 1971) return '--';
  return format(d, 'dd/MM/yyyy');
}

// Helper to get full image URL and fallback
const DEFAULT_EVENT_IMAGE = 'https://via.placeholder.com/400x200?text=No+Image';
function getImageUrl(url) {
  if (!url) return DEFAULT_EVENT_IMAGE;
  if (url.startsWith('/uploads')) return `http://localhost:3000${url}`;
  return url;
}

const EventsPanel = ({ openCreateModal, setOpenCreateModal }) => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [editId, setEditId] = useState(null);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [sponsors, setSponsors] = useState([]);
  const [searchId, setSearchId] = useState('');
  const [searchResult, setSearchResult] = useState(null);
  const [searchError, setSearchError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [activeTab, setActiveTab] = useState('events'); // 'events' | 'sponsors'
  // Sponsor management states
  const [sponsorModalOpen, setSponsorModalOpen] = useState(false);
  const [sponsorForm, setSponsorForm] = useState({ name: '', address: '', sponsored_content: '' });
  const [sponsorFormError, setSponsorFormError] = useState('');
  const [sponsorFormLoading, setSponsorFormLoading] = useState(false);
  const [sponsorEditId, setSponsorEditId] = useState(null);
  const [sponsorDetail, setSponsorDetail] = useState(null);
  // For event modal quick add
  const [quickAddSponsor, setQuickAddSponsor] = useState(false);
  // Add state for field errors
  const [fieldErrors, setFieldErrors] = useState({});
  const [imagePreview, setImagePreview] = useState(null);
  const [detailModal, setDetailModal] = useState(null); // event object for detail modal
  const [checkinCount, setCheckinCount] = useState(0);
  const [checkinLoading, setCheckinLoading] = useState(false);
  // Filter & Pagination states
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterStart, setFilterStart] = useState('');
  const [filterEnd, setFilterEnd] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;
  // Multi-step wizard state
  const [formStep, setFormStep] = useState(0); // 0: basic, 1: detail
  // Ref for ReactQuill to avoid findDOMNode deprecation warning
  const quillRef = useRef(null);

  useEffect(() => {
    fetchEvents();
  }, []);

  // Open create modal if requested from parent (emergency event)
  useEffect(() => {
    if (openCreateModal) {
      openCreateModalHandler();
      if (typeof setOpenCreateModal === 'function') setOpenCreateModal(false);
    }
    // eslint-disable-next-line
  }, [openCreateModal]);

  const openCreateModalHandler = () => {
    setForm(initialForm);
    setEditId(null);
    setShowModal(true);
    setFormError('');
    setFieldErrors({});
    setImagePreview(null);
    fetchSponsors();
    setFormStep(0);
  };

  const fetchEvents = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axios.get('/donation-events');
      setEvents(res.data);
    } catch (err) {
      setError('Không thể tải danh sách sự kiện');
    } finally {
      setLoading(false);
    }
  };

  const fetchSponsors = async () => {
    try {
      const res = await axios.get('/sponsors');
      setSponsors(res.data);
    } catch (err) {
      setSponsors([]);
    }
  };

  const parseDate = (dmy) => {
    if (!dmy) return '';
    const [d, m, y] = dmy.split('/');
    if (!d || !m || !y) return '';
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  };

  const formatDate = (ymd) => {
    if (!ymd) return '';
    const [y, m, d] = ymd.split('-');
    if (!y || !m || !d) return '';
    return `${d.padStart(2, '0')}/${m.padStart(2, '0')}/${y}`;
  };

  const openDetailModal = async (event) => {
    setDetailModal(event);
    setCheckinLoading(true);
    setCheckinCount(0);
    try {
      const res = await axios.get(`/event-registrations/${event.event_id}`);
      const checkedIn = res.data.filter(r => r.checkin_status === 1).length;
      setCheckinCount(checkedIn);
    } catch {
      setCheckinCount(0);
    } finally {
      setCheckinLoading(false);
    }
  };
  const closeDetailModal = () => setDetailModal(null);

  const openEditModal = (event) => {
    setForm({
      ...event,
      donation_date: formatDate(event.donation_date),
      registration_deadline: formatDate(event.registration_deadline),
      end_date: formatDate(event.end_date || ''),
      location: event.location || '',
      sponsor_ids: event.sponsors ? event.sponsors.map(s => s.sponsor_id) : [],
      image: null,
      image_url: event.image_url || '', // <-- thêm dòng này
    });
    setEditId(event.event_id);
    setShowModal(true);
    setFormError('');
    setFieldErrors({});
    setImagePreview(event.image_url || null);
    fetchSponsors();
    setFormStep(0);
  };

  const handleFormChange = e => {
    const { name, value, type, files, options } = e.target;
    if (type === 'file') {
      setForm(f => ({ ...f, image: files[0] }));
      setImagePreview(files[0] ? URL.createObjectURL(files[0]) : null);
    } else if (name === 'sponsor_ids') {
      setForm(f => ({ ...f, sponsor_ids: [Number(value)] }));
    } else {
      setForm(f => ({ ...f, [name]: value }));
    }
  };

  // Step validation
  function validateStep(step) {
    const errors = {};
    if (step === 0) {
    if (!form.event_name) errors.event_name = 'Bắt buộc';
    if (!form.registration_deadline) errors.registration_deadline = 'Bắt buộc';
    if (!form.donation_date) errors.donation_date = 'Bắt buộc';
    if (!form.end_date) errors.end_date = 'Bắt buộc';
    if (!form.location) errors.location = 'Bắt buộc';
    // Validate date logic
    const toDate = (str) => {
        if (!str) return null;
      const [d, m, y] = str.split('/').map(Number);
      return new Date(y, m - 1, d);
    };
    const reg = toDate(form.registration_deadline);
    const start = toDate(form.donation_date);
    const end = toDate(form.end_date);
    if (reg && start && reg > start) errors.registration_deadline = 'Hạn đăng ký phải trước hoặc bằng ngày bắt đầu';
    if (start && end && end < start) errors.end_date = 'Ngày kết thúc phải sau hoặc bằng ngày bắt đầu';
    } else if (step === 1) {
    if (form.is_urgent && !form.max_donor_count) errors.max_donor_count = 'Bắt buộc';
    if (form.is_urgent && !form.blood_group_id) errors.blood_group_id = 'Bắt buộc';
      if (!form.content || form.content === '<p><br></p>') errors.content = 'Bắt buộc';
    }
    return errors;
  }

  const handleFormSubmit = async e => {
    e.preventDefault();
    // Validate all steps before submit
    const errors0 = validateStep(0);
    const errors1 = validateStep(1);
    const errors = { ...errors0, ...errors1 };
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setFormStep(errors0 && Object.keys(errors0).length > 0 ? 0 : 1);
      return;
    }
    setFormLoading(true);
    setFormError('');
    try {
      if (editId) {
        // Luôn dùng FormData
        const dataToSend = new FormData();
        dataToSend.append('event_name', form.event_name);
        dataToSend.append('donation_date', parseDate(form.donation_date));
        dataToSend.append('registration_deadline', parseDate(form.registration_deadline));
        dataToSend.append('end_date', parseDate(form.end_date));
        dataToSend.append('location', form.location);
        dataToSend.append('content', form.content);
        dataToSend.append('is_urgent', form.is_urgent);
        if (form.is_urgent) {
          dataToSend.append('max_donor_count', form.max_donor_count);
          dataToSend.append('blood_group_id', form.blood_group_id);
        }
        dataToSend.append('sponsor_ids', JSON.stringify(form.sponsor_ids || []));
        // Nếu có ảnh mới thì append, không thì bỏ qua
        if (form.image) {
          dataToSend.append('image', form.image);
        }
        // Luôn gửi image_url nếu có (kể cả không có ảnh mới)
        if (form.image_url) {
          dataToSend.append('image_url', form.image_url);
        }
        await axios.put(`/donation-events/${editId}`, dataToSend, { headers: { 'Content-Type': 'multipart/form-data' } });
      } else {
        // Create FormData for new event
        const dataToSend = new FormData();
        dataToSend.append('event_name', form.event_name);
        dataToSend.append('donation_date', parseDate(form.donation_date));
        dataToSend.append('registration_deadline', parseDate(form.registration_deadline));
        dataToSend.append('end_date', parseDate(form.end_date));
        dataToSend.append('location', form.location);
        dataToSend.append('content', form.content);
        dataToSend.append('is_urgent', form.is_urgent);
        if (form.is_urgent) {
          dataToSend.append('max_donor_count', form.max_donor_count);
          dataToSend.append('blood_group_id', form.blood_group_id);
        }
        dataToSend.append('sponsor_ids', JSON.stringify(form.sponsor_ids || []));
        if (form.image) {
          dataToSend.append('image', form.image);
        }
        const res = await axios.post('/donation-events', dataToSend, form.image ? { headers: { 'Content-Type': 'multipart/form-data' } } : {});
        // Show detail modal for new event
        if (res.data && res.data.event_id) {
          const eventRes = await axios.get(`/donation-events/${res.data.event_id}`);
          setDetailModal(eventRes.data);
        }
      }
      setShowModal(false);
      fetchEvents();
    } catch (err) {
      setFormError(err.response?.data?.error || 'Lưu sự kiện thất bại');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (event_id) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa sự kiện này?')) return;
    try {
      await axios.delete(`/donation-events/${event_id}`);
      fetchEvents();
    } catch (err) {
      alert('Xóa sự kiện thất bại!');
    }
  };

  const handleSearch = async () => {
    setSearchLoading(true);
    setSearchError('');
    setIsSearching(true);
    try {
      const res = await axios.get(`/donation-events/events/search?name=${encodeURIComponent(searchTerm)}`);
      // Kết quả trả về có thể là 1 object hoặc 1 mảng
      setSearchResults(Array.isArray(res.data) ? res.data : [res.data]);
    } catch (err) {
      setSearchError(err.response?.data?.error || 'Không tìm thấy sự kiện');
      setSearchResults([]); // Đảm bảo searchResults là mảng rỗng khi không có kết quả
    } finally {
      setSearchLoading(false);
    }
  };

  // Sponsor CRUD
  const openSponsorModal = (sponsor = null, quickAdd = false) => {
    setSponsorForm(sponsor ? { ...sponsor } : { name: '', address: '', sponsored_content: '' });
    setSponsorEditId(sponsor ? sponsor.sponsor_id : null);
    setSponsorFormError('');
    setSponsorModalOpen(true);
    setQuickAddSponsor(!!quickAdd);
  };

  const closeSponsorModal = () => {
    setSponsorModalOpen(false);
    setSponsorEditId(null);
    setSponsorForm({ name: '', address: '', sponsored_content: '' });
    setSponsorFormError('');
    setQuickAddSponsor(false);
  };

  const handleSponsorFormChange = e => {
    const { name, value } = e.target;
    setSponsorForm(f => ({ ...f, [name]: value }));
  };

  const handleSponsorFormSubmit = async e => {
    e.preventDefault();
    setSponsorFormLoading(true);
    setSponsorFormError('');
    try {
      if (sponsorEditId) {
        await axios.put(`/sponsors/${sponsorEditId}`, sponsorForm);
      } else {
        const res = await axios.post('/sponsors', sponsorForm);
        // If quick add, select the new sponsor in event modal
        if (quickAddSponsor && res.data.sponsor_id) {
          setForm(f => ({ ...f, sponsor_ids: [...(f.sponsor_ids || []), res.data.sponsor_id] }));
        }
      }
      closeSponsorModal();
      fetchSponsors();
    } catch (err) {
      setSponsorFormError(err.response?.data?.error || 'Lưu nhà tài trợ thất bại');
    } finally {
      setSponsorFormLoading(false);
    }
  };

  const handleSponsorDelete = async (id) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa nhà tài trợ này?')) return;
    try {
      await axios.delete(`/sponsors/${id}`);
      fetchSponsors();
    } catch (err) {
      alert('Xóa nhà tài trợ thất bại!');
    }
  };

  const handleSponsorDetail = async (id) => {
    try {
      const res = await axios.get(`/sponsors/${id}`);
      setSponsorDetail(res.data);
    } catch (err) {
      setSponsorDetail(null);
    }
  };

  // Filtered and paginated events
  const filteredEvents = events
    .filter(ev => {
      if (filterStatus === 'urgent') return ev.is_urgent;
      if (filterStatus === 'normal') return !ev.is_urgent;
      return true;
    })
    .filter(ev => {
      if (filterStart) {
        const d = new Date(ev.donation_date);
        if (isNaN(d.getTime()) || d < new Date(filterStart)) return false;
      }
      if (filterEnd) {
        const d = new Date(ev.donation_date);
        if (isNaN(d.getTime()) || d > new Date(filterEnd)) return false;
      }
      return true;
    });

  // Kết quả hiển thị: nếu có searchTerm và searchResults, ưu tiên searchResults, nếu search lỗi thì dùng filteredEvents
  const displayEvents = (searchTerm && searchResults.length > 0) ? searchResults : filteredEvents;
  const totalPages = Math.ceil(displayEvents.length / pageSize);
  const paginatedEvents = displayEvents.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div className="bg-white rounded-2xl shadow-xl p-8">
      {/* Tabs */}
      <div className="flex gap-4 mb-6">
        <button
          className={`px-6 py-2 rounded-t-lg font-bold text-lg border-b-4 transition-colors ${activeTab === 'events' ? 'border-blue-600 text-blue-600 bg-blue-50' : 'border-transparent text-gray-600 bg-gray-100 hover:bg-blue-50'}`}
          onClick={() => setActiveTab('events')}
        >
          Quản lý sự kiện
        </button>
        <button
          className={`px-6 py-2 rounded-t-lg font-bold text-lg border-b-4 transition-colors ${activeTab === 'sponsors' ? 'border-blue-600 text-blue-600 bg-blue-50' : 'border-transparent text-gray-600 bg-gray-100 hover:bg-blue-50'}`}
          onClick={() => { setActiveTab('sponsors'); fetchSponsors(); }}
        >
          Quản lý Nhà tài trợ
        </button>
      </div>
      {/* Tab content */}
      {activeTab === 'events' && (
        <>
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-blue-600">Quản lý sự kiện</h2>
            <button onClick={openCreateModalHandler} className="flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-xl text-lg font-bold shadow hover:bg-blue-700 transition">
              <FaPlus /> Tạo sự kiện mới
            </button>
          </div>
          {/* Bộ lọc nâng cao */}
          <div className="flex flex-wrap gap-4 mb-4 items-end">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Trạng thái</label>
              <select value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setCurrentPage(1); }} className="px-3 py-2 border rounded">
                <option value="all">Tất cả</option>
                <option value="urgent">Khẩn cấp</option>
                <option value="normal">Bình thường</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Từ ngày</label>
              <input type="date" value={filterStart} onChange={e => { setFilterStart(e.target.value); setCurrentPage(1); }} className="px-3 py-2 border rounded" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Đến ngày</label>
              <input type="date" value={filterEnd} onChange={e => { setFilterEnd(e.target.value); setCurrentPage(1); }} className="px-3 py-2 border rounded" />
            </div>
            <button
              type="button"
              className="bg-gray-200 text-gray-700 px-3 py-2 rounded h-10 mt-5"
              onClick={() => { setFilterStatus('all'); setFilterStart(''); setFilterEnd(''); setCurrentPage(1); }}
            >
              Đặt lại bộ lọc
            </button>
          </div>
          {/* Thanh tìm kiếm */}
          <div className="flex gap-2 mb-4">
            <input
              type="text"
              placeholder="Tìm kiếm sự kiện theo tên..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="px-4 py-2 border rounded w-full max-w-xs"
            />
            <button
              onClick={handleSearch}
              className="bg-blue-500 text-white px-4 py-2 rounded flex items-center gap-2"
              disabled={searchLoading}
            >
              <FaSearch /> {searchLoading ? 'Đang tìm...' : 'Tìm kiếm'}
            </button>
            {searchTerm && (
              <button
                onClick={() => { setSearchTerm(''); setSearchResults([]); setSearchError(''); setIsSearching(false); fetchEvents(); }}
                className="bg-gray-200 text-gray-700 px-3 py-2 rounded"
              >
                Xóa tìm kiếm
              </button>
            )}
          </div>
          {searchError && <div className="bg-red-100 text-red-700 p-2 rounded mb-2">{searchError}</div>}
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
                    <th className="px-6 py-4">Tên sự kiện</th>
                    <th className="px-6 py-4">Ngày tạo</th>
                    <th className="px-6 py-4">Hạn đăng ký</th>
                    <th className="px-6 py-4">Ngày bắt đầu</th>
                    <th className="px-6 py-4">Ngày kết thúc</th>
                    <th className="px-6 py-4">Trạng thái khẩn cấp</th>
                    <th className="px-6 py-4">Hành động</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {paginatedEvents.map(ev => (
                    <tr key={ev.event_id}>
                      <td className="px-6 py-4">{ev.event_name}</td>
                      <td className="px-6 py-4">{formatDateDisplay(ev.created_at)}</td>
                      <td className="px-6 py-4">{formatDateDisplay(ev.registration_deadline)}</td>
                      <td className="px-6 py-4">{formatDateDisplay(ev.donation_date)}</td>
                      <td className="px-6 py-4">{formatDateDisplay(ev.end_date)}</td>
                      <td className="px-6 py-4">
                        {ev.is_urgent ? (
                          <span className="inline-block px-3 py-1 rounded-full bg-red-100 text-red-700 text-xs font-semibold">Khẩn cấp</span>
                        ) : (
                          <span className="inline-block px-3 py-1 rounded-full bg-green-100 text-green-700 text-xs font-semibold">Bình thường</span>
                        )}
                      </td>
                      <td className="px-6 py-4 flex gap-4">
                        <button className="text-blue-600 hover:underline" style={{marginRight: 8}} onClick={() => openDetailModal(ev)}><FaEye size={18} /></button>
                        <button className="text-red-600 hover:underline" style={{marginLeft: 8}} onClick={() => handleDelete(ev.event_id)}><FaTrash size={18} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                {paginatedEvents.length === 0 && (
                  <tr><td colSpan={7} className="text-gray-500 text-center py-4">Không có sự kiện nào.</td></tr>
                )}
              </table>
              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex justify-center items-center gap-2 mt-6">
                  <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className="px-3 py-1 rounded bg-gray-100 text-gray-700 hover:bg-gray-200 disabled:opacity-50">&lt;</button>
                  {[...Array(totalPages)].map((_, i) => (
                    <button key={i} onClick={() => setCurrentPage(i + 1)} className={`px-3 py-1 rounded ${currentPage === i + 1 ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>{i + 1}</button>
                  ))}
                  <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="px-3 py-1 rounded bg-gray-100 text-gray-700 hover:bg-gray-200 disabled:opacity-50">&gt;</button>
                </div>
              )}
            </div>
          )}
          {/* Modal tạo/sửa sự kiện */}
          {showModal && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white rounded-3xl p-8 w-full max-w-2xl max-h-[95vh] overflow-y-auto shadow-2xl">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-2xl font-bold">{editId ? 'Cập nhật sự kiện' : 'Tạo sự kiện mới'}</h3>
                  <button onClick={() => setShowModal(false)} className="text-gray-500 hover:text-gray-700 text-2xl" aria-label="Đóng modal">×</button>
                </div>
                <form onSubmit={handleFormSubmit} className="space-y-4">
                  {/* Stepper */}
                  <div className="flex items-center justify-center gap-4 mb-6">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${formStep === 0 ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'}`}>1</div>
                    <div className="h-1 w-12 bg-gray-300 rounded" />
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${formStep === 1 ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'}`}>2</div>
                  </div>
                  {/* Step 1: Basic Info */}
                  {formStep === 0 && (
                    <>
                  <div>
                    <label className="block text-base font-medium text-gray-700 mb-1">Tên sự kiện <span className="text-red-500">*</span></label>
                    <input type="text" name="event_name" value={form.event_name} onChange={handleFormChange} required className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-lg shadow-sm" />
                    {fieldErrors.event_name && <p className="text-red-500 text-sm mt-1">{fieldErrors.event_name}</p>}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-base font-medium text-gray-700 mb-1">Hạn đăng ký <span className="text-red-500">*</span></label>
                      <input
                        type="date"
                        name="registration_deadline"
                        value={form.registration_deadline ? parseDate(form.registration_deadline) : ''}
                        onChange={e => setForm(f => ({ ...f, registration_deadline: formatDate(e.target.value) }))}
                        required
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-lg shadow-sm"
                      />
                      {fieldErrors.registration_deadline && <p className="text-red-500 text-sm mt-1">{fieldErrors.registration_deadline}</p>}
                    </div>
                    <div>
                      <label className="block text-base font-medium text-gray-700 mb-1">Ngày bắt đầu sự kiện <span className="text-red-500">*</span></label>
                      <input
                        type="date"
                        name="donation_date"
                        value={form.donation_date ? parseDate(form.donation_date) : ''}
                        onChange={e => setForm(f => ({ ...f, donation_date: formatDate(e.target.value) }))}
                        required
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-lg shadow-sm"
                      />
                      {fieldErrors.donation_date && <p className="text-red-500 text-sm mt-1">{fieldErrors.donation_date}</p>}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-base font-medium text-gray-700 mb-1">Ngày kết thúc sự kiện <span className="text-red-500">*</span></label>
                      <input
                        type="date"
                        name="end_date"
                        value={form.end_date ? parseDate(form.end_date) : ''}
                        onChange={e => setForm(f => ({ ...f, end_date: formatDate(e.target.value) }))}
                        required
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-lg shadow-sm"
                      />
                      {fieldErrors.end_date && <p className="text-red-500 text-sm mt-1">{fieldErrors.end_date}</p>}
                    </div>
                    <div>
                      <label className="block text-base font-medium text-gray-700 mb-1">Địa điểm <span className="text-red-500">*</span></label>
                      <select name="location" value={form.location} onChange={handleFormChange} required className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-lg shadow-sm">
                        <option value="">-- Chọn địa điểm hiến máu trong cơ sở --</option>
                        <option value="main_hall">Sảnh chính bệnh viện</option>
                        <option value="conference_room_2">Hội trường lớn tầng 2</option>
                        <option value="conference_room_3">Hội trường lớn tầng 3</option>
                        <option value="conference_room_4">Hội trường lớn tầng 4</option>
                        <option value="conference_room_5">Hội trường lớn tầng 5</option>
                        <option value="general_checkup">Khu khám sức khỏe tổng quát</option>
                        <option value="inpatient_lobby_a">Sảnh A</option>
                        <option value="inpatient_lobby_b">Sảnh B</option>
                        <option value="hematology">Sảnh khoa Huyết học – Truyền máu</option>
                        <option value="union_room">Phòng sinh hoạt công đoàn</option>
                        <option value="outdoor_yard">Sân bệnh viện có mái che</option>
                      </select>
                      {fieldErrors.location && <p className="text-red-500 text-sm mt-1">{fieldErrors.location}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <label className="block text-base font-medium text-gray-700 mb-1">Khẩn cấp <span className="text-red-500">*</span></label>
                    <input type="checkbox" name="is_urgent" checked={!!form.is_urgent} onChange={e => setForm(f => ({ ...f, is_urgent: e.target.checked ? 1 : 0 }))} />
                    {form.is_urgent ? (
                      <>
                        <input type="number" name="max_donor_count" value={form.max_donor_count} onChange={handleFormChange} placeholder="Tổng số máu yêu cầu" className="px-3 py-2 border rounded" />
                        <select name="blood_group_id" value={form.blood_group_id} onChange={handleFormChange} className="px-3 py-2 border rounded" required>
                          <option value="">Chọn nhóm máu</option>
                          {BLOOD_GROUP_OPTIONS.map(opt => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                          ))}
                        </select>
                        {fieldErrors.max_donor_count && <p className="text-red-500 text-sm mt-1">{fieldErrors.max_donor_count}</p>}
                        {fieldErrors.blood_group_id && <p className="text-red-500 text-sm mt-1">{fieldErrors.blood_group_id}</p>}
                      </>
                    ) : null}
                  </div>
                      <div className="flex justify-end gap-4 mt-6">
                        <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors">Hủy</button>
                        <button type="button" onClick={() => {
                          const errors = validateStep(0);
                          setFieldErrors(errors);
                          if (Object.keys(errors).length === 0) setFormStep(1);
                        }} className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors">Tiếp tục</button>
                      </div>
                    </>
                  )}
                  {/* Step 2: Detail */}
                  {formStep === 1 && (
                    <>
                      <div>
                        <label className="block text-base font-medium text-gray-700 mb-1">Nhà tài trợ <span className="text-red-500">*</span></label>
                        <Select
                          isMulti
                          name="sponsor_ids"
                          options={sponsors.map(s => ({ value: s.sponsor_id, label: s.name }))}
                          value={sponsors.filter(s => form.sponsor_ids.includes(s.sponsor_id)).map(s => ({ value: s.sponsor_id, label: s.name }))}
                          onChange={selected => setForm(f => ({ ...f, sponsor_ids: selected ? selected.map(opt => opt.value) : [] }))}
                          placeholder="Chọn nhà tài trợ..."
                          classNamePrefix="react-select"
                        />
                        <button type="button" onClick={() => openSponsorModal(null, true)} className="mt-2 px-3 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition-colors">+ Thêm nhà tài trợ mới</button>
                        {fieldErrors.sponsor_ids && <p className="text-red-500 text-sm mt-1">{fieldErrors.sponsor_ids}</p>}
                      </div>
                      <div>
                        <label className="block text-base font-medium text-gray-700 mb-1">Nội dung <span className="text-red-500">*</span></label>
                        <ReactQuill 
                          ref={quillRef}
                          theme="snow" 
                          value={form.content || ''} 
                          onChange={val => setForm(f => ({ ...f, content: val }))} 
                          className="bg-white" 
                        />
                        {fieldErrors.content && <p className="text-red-500 text-sm mt-1">{fieldErrors.content}</p>}
                      </div>
                      <div>
                        <label className="block text-base font-medium text-gray-700 mb-1">Ảnh sự kiện</label>
                        <input type="file" name="image" accept="image/*" onChange={handleFormChange} className="w-full" />
                        {imagePreview && (
                          <div className="mt-4">
                            <p className="text-sm font-medium text-gray-700">Ảnh đã chọn:</p>
                            <img src={imagePreview} alt="Ảnh sự kiện" className="w-full max-h-32 object-contain rounded" />
                          </div>
                        )}
                        {fieldErrors.image && <p className="text-red-500 text-sm mt-1">{fieldErrors.image}</p>}
                      </div>
                  {formError && <div className="bg-red-100 text-red-700 p-2 rounded mb-2">{formError}</div>}
                      <div className="flex justify-between gap-4 mt-6">
                        <button type="button" onClick={() => setFormStep(0)} className="px-4 py-2 text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors">Quay lại</button>
                    <button type="submit" disabled={formLoading} className={`px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors ${formLoading ? 'opacity-50 cursor-not-allowed' : ''}`}>{formLoading ? 'Đang lưu...' : 'Lưu'}</button>
                  </div>
                    </>
                  )}
                </form>
              </div>
            </div>
          )}
        </>
      )}
      {activeTab === 'sponsors' && (
        <div>
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-blue-600">Quản lý Nhà tài trợ</h2>
            <button onClick={() => openSponsorModal()} className="flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-xl text-lg font-bold shadow hover:bg-blue-700 transition">
              <FaPlus /> Thêm nhà tài trợ
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 bg-white rounded-2xl shadow-xl overflow-hidden">
              <thead className="bg-blue-100 sticky top-0 z-10">
                <tr>
                  <th className="px-6 py-4">Tên nhà tài trợ</th>
                  <th className="px-6 py-4">Địa chỉ</th>
                  <th className="px-6 py-4">Nội dung tài trợ</th>
                  <th className="px-6 py-4">Hành động</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {sponsors.map(s => (
                  <tr key={s.sponsor_id}>
                    <td className="px-6 py-4">{s.name}</td>
                    <td className="px-6 py-4">{s.address}</td>
                    <td className="px-6 py-4">{s.sponsored_content}</td>
                    <td className="px-6 py-4 flex gap-2">
                      <button className="text-blue-600 hover:underline" onClick={() => { handleSponsorDetail(s.sponsor_id); }}><FaEye /></button>
                      <button className="text-green-600 hover:underline" onClick={() => openSponsorModal(s)}><FaEdit /></button>
                      <button className="text-red-600 hover:underline" onClick={() => handleSponsorDelete(s.sponsor_id)}><FaTrash /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
              {sponsors.length === 0 && (
                <div className="text-gray-500 text-center py-4">Không có nhà tài trợ nào.</div>
              )}
            </table>
          </div>
          {/* Sponsor detail modal */}
          {sponsorDetail && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white rounded-3xl p-10 w-full max-w-lg max-h-[95vh] overflow-y-auto shadow-2xl">
                <div className="flex justify-between items-center mb-8">
                  <div className="flex items-center gap-3">
                    <FaUser className="text-blue-500 text-3xl" />
                    <h2 className="text-2xl font-extrabold text-blue-700">{sponsorDetail.name}</h2>
                  </div>
                  <button onClick={() => setSponsorDetail(null)} className="text-gray-500 hover:text-gray-700 text-3xl font-bold" aria-label="Đóng modal">×</button>
                </div>
                <div className="mb-6">
                  <div className="flex items-center gap-2 mb-2 text-gray-600"><FaMapMarkerAlt className="text-rose-400" /> <span className="font-semibold">Địa chỉ:</span> <span>{sponsorDetail.address}</span></div>
                  <div className="flex items-center gap-2 mb-2 text-gray-600"><FaInfoCircle className="text-blue-400" /> <span className="font-semibold">Nội dung tài trợ:</span> <span>{sponsorDetail.sponsored_content}</span></div>
                </div>
                <div className="flex justify-end mt-8">
                  <button onClick={() => setSponsorDetail(null)} className="px-4 py-2 text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors">Đóng</button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
      {/* Sponsor add/edit modal (used in both tabs and event modal) */}
      {sponsorModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-3xl p-8 w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-bold">{sponsorEditId ? 'Cập nhật Nhà tài trợ' : 'Thêm Nhà tài trợ mới'}</h3>
              <button onClick={closeSponsorModal} className="text-gray-500 hover:text-gray-700 text-2xl" aria-label="Đóng modal">×</button>
            </div>
            <form onSubmit={handleSponsorFormSubmit} className="space-y-4">
              <div>
                <label className="block text-base font-medium text-gray-700 mb-1">Tên nhà tài trợ <span className="text-red-500">*</span></label>
                <input type="text" name="name" value={sponsorForm.name} onChange={handleSponsorFormChange} required className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-lg shadow-sm" />
                {fieldErrors.name && <p className="text-red-500 text-sm mt-1">{fieldErrors.name}</p>}
              </div>
              <div>
                <label className="block text-base font-medium text-gray-700 mb-1">Địa chỉ <span className="text-red-500">*</span></label>
                <input type="text" name="address" value={sponsorForm.address} onChange={handleSponsorFormChange} className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-lg shadow-sm" />
                {fieldErrors.address && <p className="text-red-500 text-sm mt-1">{fieldErrors.address}</p>}
              </div>
              <div>
                <label className="block text-base font-medium text-gray-700 mb-1">Nội dung tài trợ <span className="text-red-500">*</span></label>
                <textarea name="sponsored_content" value={sponsorForm.sponsored_content} onChange={handleSponsorFormChange} className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-lg shadow-sm" rows={3} />
                {fieldErrors.sponsored_content && <p className="text-red-500 text-sm mt-1">{fieldErrors.sponsored_content}</p>}
              </div>
              {sponsorFormError && <div className="bg-red-100 text-red-700 p-2 rounded mb-2">{sponsorFormError}</div>}
              <div className="flex justify-end gap-4">
                <button type="button" onClick={closeSponsorModal} className="px-4 py-2 text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors">Hủy</button>
                <button type="submit" disabled={sponsorFormLoading} className={`px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors ${sponsorFormLoading ? 'opacity-50 cursor-not-allowed' : ''}`}>{sponsorFormLoading ? 'Đang lưu...' : 'Lưu'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Add event detail modal */}
      {detailModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-3xl p-10 w-full max-w-2xl max-h-[95vh] overflow-y-auto shadow-2xl">
            <div className="flex justify-between items-center mb-8">
              <div className="flex items-center gap-3">
                <FaInfoCircle className="text-blue-500 text-3xl" />
                <h2 className="text-3xl font-extrabold text-blue-700">{detailModal.event_name}</h2>
              </div>
              <button onClick={closeDetailModal} className="text-gray-500 hover:text-gray-700 text-3xl font-bold" aria-label="Đóng modal">×</button>
            </div>
            <img
              src={getImageUrl(detailModal.image_url)}
              alt="thumbnail"
              className="w-full max-h-60 object-contain rounded mb-6 border"
              onError={e => { e.target.onerror = null; e.target.src = DEFAULT_EVENT_IMAGE; }}
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div>
                <div className="flex items-center gap-2 mb-2 text-gray-600"><FaCalendarAlt className="text-blue-400" /> <span className="font-semibold">Ngày tạo:</span> <span>{formatDateDisplay(detailModal.created_at)}</span></div>
                <div className="flex items-center gap-2 mb-2 text-gray-600"><FaCalendarAlt className="text-blue-400" /> <span className="font-semibold">Hạn đăng ký:</span> <span>{formatDateDisplay(detailModal.registration_deadline)}</span></div>
                <div className="flex items-center gap-2 mb-2 text-gray-600"><FaCalendarAlt className="text-blue-400" /> <span className="font-semibold">Ngày bắt đầu:</span> <span>{formatDateDisplay(detailModal.donation_date)}</span></div>
                <div className="flex items-center gap-2 mb-2 text-gray-600"><FaCalendarAlt className="text-blue-400" /> <span className="font-semibold">Ngày kết thúc:</span> <span>{formatDateDisplay(detailModal.end_date)}</span></div>
                <div className="flex items-center gap-2 mb-2 text-gray-600"><FaMapMarkerAlt className="text-rose-400" /> <span className="font-semibold">Địa điểm:</span> <span>{detailModal.location}</span></div>
              </div>
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="font-semibold">Trạng thái:</span>
                  {detailModal.is_urgent ? (
                    <span className="inline-block px-3 py-1 rounded-full bg-red-100 text-red-700 text-xs font-semibold">Khẩn cấp</span>
                  ) : (
                    <span className="inline-block px-3 py-1 rounded-full bg-green-100 text-green-700 text-xs font-semibold">Bình thường</span>
                  )}
                </div>
                {detailModal.is_urgent && (
                  <div className="flex items-center gap-2 mb-2 text-gray-600"><FaTint className="text-red-400" /> <span className="font-semibold">Tổng số máu yêu cầu:</span> <span>{detailModal.max_donor_count} ml</span></div>
                )}
                <div className="flex items-center gap-2 mb-2 text-gray-600"><FaUser className="text-blue-400" /> <span className="font-semibold">Số người đã check-in:</span> <span>{checkinLoading ? 'Đang tải...' : checkinCount}</span></div>
              </div>
            </div>
            <div className="mb-6">
              <div className="font-semibold text-gray-700 mb-1 flex items-center gap-2"><FaInfoCircle className="text-blue-400" /> Nội dung sự kiện:</div>
              <div className="prose max-w-none" dangerouslySetInnerHTML={{ __html: detailModal.content }} />
            </div>
            <div className="flex justify-end gap-4 mt-8">
              <button onClick={() => { openEditModal(detailModal); closeDetailModal(); }} className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors">Cập nhật sự kiện</button>
              <button onClick={closeDetailModal} className="px-4 py-2 text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors">Đóng</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EventsPanel; 