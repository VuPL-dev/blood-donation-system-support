import React, { useEffect, useState, useRef } from 'react';
import { blogService } from '../services/blogService';
import { FaPlus, FaEdit, FaTrash, FaSearch, FaSave, FaTimes, FaEye } from 'react-icons/fa';
import { formatDateDMY } from '../utils/axiosConfig';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';

const initialForm = {
  title: '',
  content: '',
  category: '',
  author: '',
  image: null,
};

const CATEGORY_OPTIONS = [
  { value: 'Volunteering', label: 'Tình nguyện' },
  { value: 'Health', label: 'Sức khỏe' },
  { value: 'Community', label: 'Cộng đồng' },
  { value: 'Youth', label: 'Thanh thiếu niên' },
  { value: 'Technology', label: 'Công nghệ' },
];

const DEFAULT_BLOG_IMAGE = 'https://via.placeholder.com/200x200?text=No+Image';

const BlogManagementPanel = () => {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [imagePreview, setImagePreview] = useState(null);
  const [editId, setEditId] = useState(null);
  const [searchTitle, setSearchTitle] = useState('');
  const [detailArticle, setDetailArticle] = useState(null);
  // Ref for ReactQuill to avoid findDOMNode deprecation warning
  const quillRef = useRef(null);

  // Helper to get image url
  function getImageUrl(url) {
    if (!url) return DEFAULT_BLOG_IMAGE;
    if (url.startsWith('/uploads')) return `http://localhost:3000${url}`;
    return url;
  }

  const fetchArticles = async (title = '') => {
    setLoading(true);
    setError('');
    try {
      let data;
      if (title) {
        data = await blogService.searchArticlesByTitle(title);
      } else {
        data = await blogService.getAllArticles();
      }
      setArticles(data);
    } catch (err) {
      setError('Không thể tải bài viết');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchArticles();
  }, []);

  const openCreateModal = () => {
    setForm(initialForm);
    setEditId(null);
    setShowModal(true);
  };

  const openEditModal = (article) => {
    setForm({
      title: article.title,
      content: article.content,
      category: article.category,
      author: article.author,
      image: null,
    });
    setEditId(article.article_id);
    setShowModal(true);
  };

  const handleFormChange = (e) => {
    const { name, value, files } = e.target;
    if (name === 'image') {
      setForm((f) => ({ ...f, image: files[0] }));
      setImagePreview(files[0] ? URL.createObjectURL(files[0]) : null);
    } else {
      setForm((f) => ({ ...f, [name]: value }));
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('title', form.title);
      formData.append('content', form.content);
      formData.append('category', form.category);
      formData.append('author', form.author);
      if (form.image) formData.append('image', form.image);
      if (editId) {
        await blogService.updateArticle(editId, formData);
      } else {
        await blogService.createArticle(formData);
      }
      setShowModal(false);
      fetchArticles();
    } catch (err) {
      setError('Lỗi khi lưu bài viết');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Bạn có chắc muốn xóa bài viết này?')) return;
    setLoading(true);
    setError('');
    try {
      await blogService.deleteArticle(id);
      fetchArticles();
    } catch (err) {
      setError('Lỗi khi xóa bài viết');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchArticles(searchTitle);
  };

  const handleReset = () => {
    setSearchTitle('');
    fetchArticles();
  };

  return (
    <div className="bg-white rounded-2xl shadow-xl p-8">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-blue-600">Quản lý Blog</h2>
        <button onClick={openCreateModal} className="flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-xl text-lg font-bold shadow hover:bg-blue-700 transition">
          <FaPlus /> Tạo bài viết mới
        </button>
      </div>
      <form className="flex flex-wrap gap-4 mb-4 items-end" onSubmit={handleSearch}>
        <input type="text" value={searchTitle} onChange={e => setSearchTitle(e.target.value)} placeholder="Tìm theo tiêu đề" className="px-3 py-2 border rounded" />
        <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded flex items-center gap-2"><FaSearch />Tìm kiếm</button>
        <button type="button" onClick={handleReset} className="bg-gray-300 px-4 py-2 rounded">Đặt lại</button>
      </form>
      {error && <div className="bg-red-100 text-red-700 p-2 rounded mb-2">{error}</div>}
      {loading ? (
        <div className="flex justify-center items-center py-16">
          <span className="animate-spin text-4xl text-blue-600">⏳</span>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 bg-white rounded-2xl shadow-xl overflow-hidden">
            <thead className="bg-blue-100 sticky top-0 z-10">
              <tr>
                <th className="px-6 py-4">ID</th>
                <th className="px-6 py-4">Tiêu đề</th>
                <th className="px-6 py-4">Tác giả</th>
                <th className="px-6 py-4">Thể loại</th>
                <th className="px-6 py-4">Ngày tạo</th>
                {/* <th className="px-6 py-4">Hình ảnh</th> */}
                <th className="px-6 py-4">Hành động</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {articles.map(article => (
                <tr key={article.article_id}>
                  <td className="px-6 py-4">{article.article_id}</td>
                  <td className="px-6 py-4">
                    <button className="text-blue-700 hover:underline font-semibold" onClick={() => setDetailArticle(article)}>{article.title}</button>
                  </td>
                  <td className="px-6 py-4">{article.author}</td>
                  <td className="px-6 py-4">{article.category}</td>
                  <td className="px-6 py-4">{formatDateDMY(article.created_at)}</td>
                  {/* <td className="px-6 py-4">
                    {article.image_url ? (
                      <img src={getImageUrl(article.image_url)} alt="Ảnh" className="w-16 h-16 object-cover rounded" />
                    ) : (
                      <img src={DEFAULT_BLOG_IMAGE} alt="No" className="w-16 h-16 object-cover rounded" />
                    )}
                  </td> */}
                  <td className="px-6 py-4 flex gap-2">
                    <button className="text-blue-600 hover:underline" onClick={() => setDetailArticle(article)} title="Xem chi tiết"><FaEye /></button>
                    <button className="text-red-600 hover:underline" onClick={() => handleDelete(article.article_id)}><FaTrash /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {articles.length === 0 && (
            <div className="text-gray-500 text-center py-4">Không có bài viết nào.</div>
          )}
        </div>
      )}
      {/* Modal xem chi tiết bài viết */}
      {detailArticle && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-3xl p-8 w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-bold">Chi tiết bài viết</h3>
              <button onClick={() => setDetailArticle(null)} className="text-gray-500 hover:text-gray-700 text-2xl" aria-label="Đóng modal">×</button>
            </div>
            <div className="flex flex-col md:flex-row gap-6 mb-6">
              <img src={getImageUrl(detailArticle.image_url)} alt="Ảnh" className="w-40 h-40 object-cover rounded border shadow" />
              <div className="flex-1">
                <div className="text-2xl font-bold text-blue-700 mb-2">{detailArticle.title}</div>
                <div className="mb-2 text-gray-600">Tác giả: <b>{detailArticle.author}</b></div>
                <div className="mb-2 text-gray-600">Thể loại: <b>{detailArticle.category}</b></div>
                <div className="mb-2 text-gray-600">Ngày tạo: <b>{formatDateDMY(detailArticle.created_at)}</b></div>
              </div>
            </div>
            <div className="prose max-w-none mb-6" dangerouslySetInnerHTML={{ __html: detailArticle.content }} />
            <div className="flex justify-end gap-4 mt-6">
              <button onClick={() => { setDetailArticle(null); openEditModal(detailArticle); }} className="bg-blue-600 text-white px-6 py-3 rounded-xl text-lg font-bold flex items-center gap-2"><FaEdit />Chỉnh sửa</button>
              <button onClick={() => setDetailArticle(null)} className="bg-gray-300 px-6 py-3 rounded-xl text-lg font-bold">Đóng</button>
            </div>
          </div>
        </div>
      )}
      {/* Modal tạo/sửa bài viết */}
      {showModal && (
        // Đảm bảo không mở đồng thời 2 modal
        !detailArticle &&
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-3xl p-8 w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-bold">{editId ? 'Cập nhật bài viết' : 'Tạo bài viết mới'}</h3>
              <button onClick={() => setShowModal(false)} className="text-gray-500 hover:text-gray-700 text-2xl" aria-label="Đóng modal">×</button>
            </div>
            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div>
                <label className="block text-base font-medium text-gray-700 mb-1">Tiêu đề</label>
                <input type="text" name="title" value={form.title} onChange={handleFormChange} required className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-lg shadow-sm" />
              </div>
              <div>
                <label className="block text-base font-medium text-gray-700 mb-1">Nội dung</label>
                <ReactQuill
                  ref={quillRef}
                  theme="snow"
                  value={form.content || ''}
                  onChange={val => setForm(f => ({ ...f, content: val }))}
                  className="bg-white"
                  style={{ minHeight: 120 }}
                />
              </div>
              <div>
                <label className="block text-base font-medium text-gray-700 mb-1">Thể loại</label>
                <select
                  name="category"
                  value={form.category}
                  onChange={handleFormChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-lg shadow-sm"
                  required
                >
                  <option value="">Chọn thể loại</option>
                  {CATEGORY_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-base font-medium text-gray-700 mb-1">Tác giả</label>
                <input type="text" name="author" value={form.author} onChange={handleFormChange} className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-lg shadow-sm" />
              </div>
              <div>
                <label className="block text-base font-medium text-gray-700 mb-1">Hình ảnh</label>
                <label className="block w-full cursor-pointer bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 px-4 py-3 rounded-xl text-center font-medium transition mb-2">
                  <input type="file" name="image" accept="image/*" onChange={handleFormChange} className="hidden" />
                  Chọn ảnh cho bài viết
                </label>
                {imagePreview && (
                  <div className="mt-2 flex flex-col items-center">
                    <span className="text-sm text-gray-500 mb-1">Xem trước:</span>
                    <img src={imagePreview} alt="Preview" className="w-40 h-40 object-cover rounded shadow border" />
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-4 mt-6">
                <button type="button" onClick={() => setShowModal(false)} className="bg-gray-300 px-6 py-3 rounded-xl text-lg font-bold">Hủy</button>
                <button type="submit" className="bg-blue-600 text-white px-8 py-3 rounded-xl text-lg font-bold flex items-center gap-2"><FaSave />Lưu</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default BlogManagementPanel; 