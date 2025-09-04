import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { managerService } from '../services/managerService';
import { staffService } from '../services/staffService';
import { getBloodRequests } from '../services/bloodRequestService';
import { blogService } from '../services/blogService';
import api from '../utils/axiosConfig';
import { useNavigate } from 'react-router-dom';
import { FaRegFolderOpen } from 'react-icons/fa';

// Empty state component
function EmptyState({ message }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: 160, color: '#94a3b8' }}>
      <FaRegFolderOpen size={48} style={{ marginBottom: 8 }} />
      <div style={{ fontSize: 16, fontWeight: 500 }}>{message}</div>
    </div>
  );
}

function MonthPicker({ value, onChange, style }) {
  const now = new Date();
  const [year, setYear] = useState(value.year);
  const [month, setMonth] = useState(value.month);
  const years = [];
  for (let y = now.getFullYear() + 1; y >= now.getFullYear() - 5; y--) years.push(y);
  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center', ...style }}>
      <select value={month} onChange={e => { setMonth(Number(e.target.value)); onChange({ month: Number(e.target.value), year }); }}>
        {[...Array(12)].map((_, i) => (
          <option key={i + 1} value={i + 1}>{String(i + 1).padStart(2, '0')}</option>
        ))}
      </select>
      <span>/</span>
      <select value={year} onChange={e => { setYear(Number(e.target.value)); onChange({ month, year: Number(e.target.value) }); }}>
        {years.map(y => <option key={y} value={y}>{y}</option>)}
      </select>
    </div>
  );
}

const chartCardStyle = {
  background: '#fff',
  borderRadius: 16,
  boxShadow: '0 2px 12px 0 rgba(60,72,88,0.07)',
  padding: 28,
  flex: 1,
  minWidth: 320,
  display: 'flex',
  flexDirection: 'column',
  margin: 8,
};

function ChartCard({ title, children, onMore }) {
  return (
    <div style={chartCardStyle}>
      <div style={{ fontWeight: 600, fontSize: 17, marginBottom: 14, color: '#1e293b' }}>{title}</div>
      <div style={{ flex: 1 }}>{children}</div>
      {onMore && (
        <button style={{ marginTop: 14, alignSelf: 'flex-end', background: '#4f8cff', color: '#fff', border: 'none', borderRadius: 8, padding: '7px 18px', cursor: 'pointer', fontWeight: 500, fontSize: 15 }} onClick={onMore}>
          Xem thêm
        </button>
      )}
    </div>
  );
}

function filterEventsByMonth(events, month, year) {
  return events.filter(ev => {
    if (!ev.donation_date) return false;
    const d = new Date(ev.donation_date);
    return d.getMonth() + 1 === month && d.getFullYear() === year;
  });
}

// 1. Sự kiện - Thống kê tổng số người tham gia các sự kiện trong tháng
function EventChart({ month }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const events = await managerService.getEvents();
        const filtered = filterEventsByMonth(events, month.month, month.year);
        const stats = await Promise.all(filtered.map(async (ev) => {
          const regs = await staffService.getEventRegistrations(ev.event_id);
          const registered = regs.filter(r => r.registration_status === 1).length;
          const checkedin = regs.filter(r => r.checkin_status === 1).length;
          return { name: ev.event_name, registered, checkedin };
        }));
        setData(stats);
      } catch (e) {
        setData([]);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [month]);
  if (loading) return <div>Đang tải...</div>;
  if (!data.length) return <EmptyState message={`Không có dữ liệu sự kiện trong tháng ${month.month}/${month.year}`} />;
  return (
    <ResponsiveContainer width="100%" height={180}>
      <BarChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="name" />
        <YAxis allowDecimals={false} />
        <Tooltip />
        <Bar dataKey="registered" name="Đã đăng ký" fill="#8884d8" />
        <Bar dataKey="checkedin" name="Đã check-in" fill="#4f8cff" />
      </BarChart>
    </ResponsiveContainer>
  );
}

// Tổng máu nhận được trong tháng (dashboard card)
function BloodChart({ month }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState({ total: 0, pass: 0, fail: 0 });

  useEffect(() => {
    const fetchEvents = async () => {
      setLoading(true);
      try {
        const allEvents = await managerService.getEvents();
        const filtered = filterEventsByMonth(allEvents, month.month, month.year);
        setEvents(filtered);
        // Tổng hợp máu từ tất cả sự kiện
        let total = 0, pass = 0, fail = 0;
        for (const ev of filtered) {
          const passRes = await api.get(`/labtest/event/${ev.event_id}/pass`);
          const failRes = await api.get(`/labtest/event/${ev.event_id}/fail`);
          pass += passRes.data.total_units || 0;
          fail += failRes.data.total_units || 0;
        }
        total = pass + fail;
        setSummary({ total, pass, fail, eventCount: filtered.length });
      } catch (e) {
        setSummary({ total: 0, pass: 0, fail: 0, eventCount: 0 });
      } finally {
        setLoading(false);
      }
    };
    fetchEvents();
  }, [month]);

  if (loading) return <div>Đang tải...</div>;
  if (!events.length) return <EmptyState message={`Không có sự kiện nào trong tháng ${month.month}/${month.year}`} />;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: 16 }}>
      <div style={{ fontSize: 18, fontWeight: 600, color: '#2563eb', marginBottom: 4 }}>Tổng máu nhận được trong tháng</div>
      <div style={{ fontSize: 40, fontWeight: 800, color: '#0ea5e9', marginBottom: 4 }}>{summary.total} ml</div>
      <div style={{ fontSize: 15, color: '#64748b', marginBottom: 2 }}>Từ {summary.eventCount} sự kiện trong tháng</div>
      <div style={{ fontSize: 15, color: '#64748b' }}>Đạt chuẩn: <b style={{ color: '#22c55e' }}>{summary.pass} ml</b> | Không đạt: <b style={{ color: '#ef4444' }}>{summary.fail} ml</b></div>
    </div>
  );
}

// 3. Yêu cầu máu - Thống kê yêu cầu máu trong tháng
function RequestChart({ month }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/blood-requests/stats-by-date?month=${month.month}&year=${month.year}`);
        setData(res.data || []);
      } catch (err) {
        console.error('Lỗi tải thống kê yêu cầu máu:', err);
        setData([]);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [month]);

  if (loading) return <div>Đang tải...</div>;
  if (!data.length) return <EmptyState message={`Không có yêu cầu máu nào trong tháng ${month.month}/${month.year}`} />;

  return (
    <ResponsiveContainer width="100%" height={180}>
      <BarChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="name" />
        <YAxis allowDecimals={false} />
        <Tooltip />
        <Bar dataKey="total" name="Tổng yêu cầu" fill="#8884d8" />
        <Bar dataKey="processed" name="Đã xử lý" fill="#4f8cff" />
        <Bar dataKey="pending" name="Chưa xử lý" fill="#ffb300" />
        <Bar dataKey="rejected" name="Bị từ chối" fill="#ff4d4f" />
      </BarChart>
    </ResponsiveContainer>
  );
}


// 4. Quản lý blog - Thống kê bình luận các blog trong tháng
function BlogChart({ month }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // TODO: Nếu backend có API lấy bình luận theo tháng/blog thì dùng, nếu không thì fetch từng blog và đếm bình luận
        const articles = await blogService.getAllArticles();
        // Giả sử mỗi article có id, title
        const stats = await Promise.all(
          articles.map(async (art) => {
            // TODO: Nếu có API lấy bình luận theo blog, dùng ở đây. Nếu không, bỏ qua hoặc trả về 0.
            // const comments = await api.get(`/articles/${art.id}/comments`);
            // const filtered = (comments.data || []).filter(c => {
            //   const d = new Date(c.created_at);
            //   return d.getMonth() + 1 === month.month && d.getFullYear() === month.year;
            // });
            // const commenters = new Set(filtered.map(c => c.user_id)).size;
            // return { name: art.title, commenters };
            return { name: art.title, commenters: 0 }; // TODO: thay bằng dữ liệu thực tế nếu có API
          })
        );
        setData(stats);
      } catch (e) {
        setData([]);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [month]);
  if (loading) return <div>Đang tải...</div>;
  if (!data.length) return <EmptyState message={`Không có bình luận blog nào trong tháng ${month.month}/${month.year}`} />;
  return (
    <ResponsiveContainer width="100%" height={180}>
      <BarChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="name" />
        <YAxis allowDecimals={false} />
        <Tooltip />
        <Bar dataKey="commenters" name="Người bình luận" fill="#4f8cff" />
      </BarChart>
    </ResponsiveContainer>
  );
}

// Biểu đồ chi tiết cho từng loại
function EventDetailChart({ month }) {
  // Hiển thị toàn bộ sự kiện trong tháng, có thể thêm phân tích sâu hơn
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const events = await managerService.getEvents();
        const filtered = filterEventsByMonth(events, month.month, month.year);
        const stats = await Promise.all(filtered.map(async (ev) => {
          const regs = await staffService.getEventRegistrations(ev.event_id);
          const registered = regs.filter(r => r.registration_status === 1).length;
          const checkedin = regs.filter(r => r.checkin_status === 1).length;
          return { name: ev.event_name, registered, checkedin };
        }));
        setData(stats);
      } catch (e) {
        setData([]);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [month]);
  if (loading) return <div>Đang tải...</div>;
  if (!data.length) return <EmptyState message={`Không có dữ liệu sự kiện trong tháng ${month.month}/${month.year}`} />;
  return (
    <ResponsiveContainer width="100%" height={Math.max(300, data.length * 40)}>
      <BarChart data={data} layout="vertical" margin={{ top: 20, right: 30, left: 60, bottom: 20 }}>
        <CartesianGrid strokeDasharray="3 3" />
        {/* Remove X axis */}
        {/* <XAxis type="number" allowDecimals={false} /> */}
        <YAxis type="category" dataKey="name" width={220} />
        <Tooltip />
        <Bar dataKey="registered" name="Đã đăng ký" fill="#8884d8" />
        <Bar dataKey="checkedin" name="Đã check-in" fill="#4f8cff" />
      </BarChart>
    </ResponsiveContainer>
  );
}

function BloodDetailChart({ month }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const events = await managerService.getEvents();
        const filtered = filterEventsByMonth(events, month.month, month.year);
        const stats = await Promise.all(filtered.map(async (ev) => {
          const pass = await api.get(`/labtest/event/${ev.event_id}/pass`);
          const fail = await api.get(`/labtest/event/${ev.event_id}/fail`);
          return {
            name: ev.event_name,
            pass: pass.data.total_units || 0,
            fail: fail.data.total_units || 0,
            total: (pass.data.total_units || 0) + (fail.data.total_units || 0),
          };
        }));
        setData(stats);
      } catch (e) {
        setData([]);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [month]);
  if (loading) return <div>Đang tải...</div>;
  if (!data.length) return <EmptyState message={`Không có dữ liệu máu trong tháng ${month.month}/${month.year}`} />;
  return (
    <ResponsiveContainer width="100%" height={360}>
      <BarChart data={data} margin={{ top: 20, right: 30, left: 30, bottom: 60 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="name" interval={0} angle={-20} textAnchor="end" />
        <YAxis label={{ value: 'Lượng máu (ml)', angle: -90, position: 'insideLeft', offset: 10 }} allowDecimals={false} />
        <Tooltip formatter={value => `${value} ml`} />
        <Bar dataKey="total" name="Tổng lượng máu" fill="#4f8cff" />
        <Bar dataKey="pass" name="Đạt chuẩn" fill="#22c55e" />
        <Bar dataKey="fail" name="Không đạt" fill="#ef4444" />
      </BarChart>
    </ResponsiveContainer>
  );
}

function RequestDetailChart({ month }) {
  // Hiển thị toàn bộ ngày trong tháng, nhiều cột trạng thái
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const res = await getBloodRequests();
        const requests = res.data || [];
        const filtered = requests.filter(r => {
          const d = new Date(r.created_at);
          return d.getMonth() + 1 === month.month && d.getFullYear() === month.year;
        });
        const group = {};
        filtered.forEach(r => {
          const d = new Date(r.created_at);
          const key = d.toLocaleDateString('vi-VN');
          if (!group[key]) group[key] = { name: key, total: 0, processed: 0, pending: 0, rejected: 0 };
          group[key].total++;
          if (r.status === 'processed') group[key].processed++;
          else if (r.status === 'pending') group[key].pending++;
          else if (r.status === 'rejected') group[key].rejected++;
        });
        setData(Object.values(group));
      } catch (e) {
        setData([]);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [month]);
  if (loading) return <div>Đang tải...</div>;
  if (!data.length) return <EmptyState message={`Không có yêu cầu máu nào trong tháng ${month.month}/${month.year}`} />;
  return (
    <ResponsiveContainer width="100%" height={Math.max(300, data.length * 40)}>
      <BarChart data={data} layout="vertical" margin={{ top: 20, right: 30, left: 60, bottom: 20 }}>
        <CartesianGrid strokeDasharray="3 3" />
        {/* Remove X axis */}
        {/* <XAxis type="number" allowDecimals={false} /> */}
        <YAxis type="category" dataKey="name" width={160} />
        <Tooltip />
        <Bar dataKey="total" name="Tổng yêu cầu" fill="#8884d8" />
        <Bar dataKey="processed" name="Đã xử lý" fill="#4f8cff" />
        <Bar dataKey="pending" name="Chưa xử lý" fill="#ffb300" />
        <Bar dataKey="rejected" name="Bị từ chối" fill="#ff4d4f" />
      </BarChart>
    </ResponsiveContainer>
  );
}

function BlogDetailChart({ month }) {
  // TODO: Nếu backend có API lấy bình luận theo tháng/blog thì dùng, nếu không thì fetch từng blog và đếm bình luận
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const articles = await blogService.getAllArticles();
        const stats = await Promise.all(
          articles.map(async (art) => {
            // TODO: Nếu có API lấy bình luận theo blog, dùng ở đây. Nếu không, bỏ qua hoặc trả về 0.
            // const comments = await api.get(`/articles/${art.id}/comments`);
            // const filtered = (comments.data || []).filter(c => {
            //   const d = new Date(c.created_at);
            //   return d.getMonth() + 1 === month.month && d.getFullYear() === month.year;
            // });
            // const commenters = new Set(filtered.map(c => c.user_id)).size;
            // return { name: art.title, commenters };
            return { name: art.title, commenters: 0 }; // TODO: thay bằng dữ liệu thực tế nếu có API
          })
        );
        setData(stats);
      } catch (e) {
        setData([]);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [month]);
  if (loading) return <div>Đang tải...</div>;
  if (!data.length) return <EmptyState message={`Không có bình luận blog nào trong tháng ${month.month}/${month.year}`} />;
  return (
    <ResponsiveContainer width="100%" height={320}>
      <BarChart data={data} margin={{ top: 20, right: 30, left: 30, bottom: 60 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="name" interval={0} angle={-20} textAnchor="end" tickFormatter={name => name.length > 18 ? name.slice(0, 18) + '…' : name} />
        <YAxis allowDecimals={false} />
        <Tooltip formatter={(value, name, props) => [`${value}`, props.payload.name]} />
        <Bar dataKey="commenters" name="Người bình luận" fill="#4f8cff" />
      </BarChart>
    </ResponsiveContainer>
  );
}

const OverviewPanel = () => {
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState({ month: now.getMonth() + 1, year: now.getFullYear() });
  const navigate = useNavigate();
  const [modalType, setModalType] = useState(null);

  const handleMore = (type) => setModalType(type);

  return (
    <div style={{ width: '100%', minHeight: 400, background: '#f6f8fa', borderRadius: 16, padding: 32 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
        <h1 style={{ fontWeight: 800, fontSize: 28, color: '#1e293b', margin: 0 }}>Tổng quan hệ thống theo tháng</h1>
        <MonthPicker value={selectedMonth} onChange={setSelectedMonth} style={{ marginBottom: 0 }} />
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, justifyContent: 'space-between' }}>
        <ChartCard title="Sự kiện – Thống kê tổng số người tham gia các sự kiện trong tháng" onMore={() => handleMore('event')}>
          <EventChart month={selectedMonth} />
        </ChartCard>
        <ChartCard title="Tổng máu nhận được trong tháng" onMore={() => handleMore('blood')}>
          <BloodChart month={selectedMonth} />
        </ChartCard>
        <ChartCard title="Yêu cầu máu – Thống kê yêu cầu máu trong tháng" onMore={() => handleMore('request')}>
          <RequestChart month={selectedMonth} />
        </ChartCard>
        <ChartCard title="Quản lý blog – Thống kê bình luận các blog trong tháng" onMore={() => handleMore('blog')}>
          <BlogChart month={selectedMonth} />
        </ChartCard>
      </div>
      {/* Modal chi tiết */}
      {modalType && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
        }}>
          <div style={{ background: '#fff', borderRadius: 18, padding: 40, minWidth: 540, minHeight: 340, position: 'relative', maxHeight: '92vh', overflowY: 'auto', boxShadow: '0 4px 32px 0 rgba(60,72,88,0.13)' }}>
            <button
              style={{ position: 'absolute', top: 16, right: 16, fontSize: 28, background: 'none', border: 'none', cursor: 'pointer', color: '#64748b', width: 44, height: 44, borderRadius: 22, transition: 'background 0.2s' }}
              onClick={() => setModalType(null)}
              aria-label="Đóng modal"
              onMouseOver={e => e.currentTarget.style.background='#f1f5f9'}
              onMouseOut={e => e.currentTarget.style.background='none'}
            >×</button>
            <h2 style={{ marginBottom: 32, fontWeight: 700, fontSize: 22, color: '#1e293b', textAlign: 'center' }}>
              {modalType === 'event' && 'Chi tiết sự kiện trong tháng'}
              {modalType === 'blood' && `Chi tiết máu nhận được - Tháng ${selectedMonth.month}/${selectedMonth.year}`}
              {modalType === 'request' && 'Chi tiết yêu cầu máu trong tháng'}
              {modalType === 'blog' && 'Chi tiết bình luận blog trong tháng'}
            </h2>
            <div>
              {modalType === 'event' && <EventDetailChart month={selectedMonth} />}
              {modalType === 'blood' && <BloodDetailChart month={selectedMonth} />}
              {modalType === 'request' && <RequestDetailChart month={selectedMonth} />}
              {modalType === 'blog' && <BlogDetailChart month={selectedMonth} />}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OverviewPanel; 
