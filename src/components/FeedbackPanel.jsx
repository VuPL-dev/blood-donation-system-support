import { useEffect, useState } from 'react';
import axios from '../utils/axiosConfig';
import { FaCheck, FaSpinner, FaEye, FaTrash } from 'react-icons/fa';

function previewContent(content, wordCount = 12) {
  if (!content) return '';
  const words = content.split(' ');
  if (words.length <= wordCount) return content;
  return words.slice(0, wordCount).join(' ') + '...';
}

const DEFAULT_REPLY = '';

const FeedbackPanel = () => {
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [detail, setDetail] = useState(null);
  const [reply, setReply] = useState(DEFAULT_REPLY);
  const [replying, setReplying] = useState(false);

  useEffect(() => {
    fetchFeedbacks();
  }, []);

  const fetchFeedbacks = async (query = '') => {
    setLoading(true);
    setError('');
    try {
      let url = '/donation-feedback';
      if (query) url += `?q=${encodeURIComponent(query)}`;
      const res = await axios.get(url);
      setFeedbacks(res.data);
    } catch (err) {
      setError('Không thể tải danh sách phản hồi');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = e => {
    e.preventDefault();
    fetchFeedbacks(search);
  };

  const handleMarkRead = async (fb) => {
    if (fb.status === 'new') {
      try {
        await axios.put(`/donation-feedback/${fb.feedback_id}`, { status: 'read' });
        fetchFeedbacks(search);
      } catch {}
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-xl p-8">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-blue-600">Phản hồi người dùng</h2>
      </div>
      <form className="flex gap-2 mb-4" onSubmit={handleSearch}>
        <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Tìm kiếm theo nội dung, người gửi..." className="px-3 py-2 border rounded flex-1" />
        <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded">Tìm kiếm</button>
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
                <th className="px-6 py-4">ID</th>
                <th className="px-6 py-4">Người gửi</th>
                <th className="px-6 py-4">Nội dung</th>
                <th className="px-6 py-4">Ngày gửi</th>
                {/* <th className="px-6 py-4">Hành động</th> */}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {feedbacks.map(fb => (
                <tr key={fb.feedback_id} className="cursor-pointer hover:bg-blue-50 transition" onClick={() => { setDetail(fb); handleMarkRead(fb); }}>
                  <td className="px-6 py-4">{fb.feedback_id}</td>
                  <td className="px-6 py-4">{fb.sender_name || fb.user_id}</td>
                  <td className="px-6 py-4" title={fb.content}>{previewContent(fb.content, 12)}</td>
                  <td className="px-6 py-4">{fb.created_at?.slice(0,10)}</td>
                  {/* Không còn cột hành động */}
                </tr>
              ))}
            </tbody>
          </table>
          {feedbacks.length === 0 && (
            <div className="text-gray-500 text-center py-4">Không có phản hồi nào.</div>
          )}
        </div>
      )}
      {/* Modal chi tiết phản hồi */}
      {detail && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-3xl p-8 w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-bold">Chi tiết phản hồi</h3>
              <button onClick={() => setDetail(null)} className="text-gray-500 hover:text-gray-700 text-2xl" aria-label="Đóng modal">×</button>
            </div>
            <div className="mb-4">
              <div className="mb-2"><b>Người gửi:</b> {detail.sender_name || detail.user_id}</div>
              <div className="mb-2"><b>Ngày gửi:</b> {detail.created_at?.slice(0,10)}</div>
              <div className="mb-2"><b>Nội dung:</b></div>
              <div className="bg-gray-50 border rounded p-3 mb-4 whitespace-pre-line">{detail.content}</div>
            </div>
            <div className="flex justify-end gap-4 mt-6">
              <button onClick={() => setDetail(null)} className="bg-gray-300 px-6 py-3 rounded-xl text-lg font-bold">Đóng</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FeedbackPanel; 