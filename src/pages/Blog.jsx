import React, { useState, useEffect } from 'react';
import { blogService } from '../services/blogService';
import BlogSection from '../components/BlogSection';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const blogHeroBg = 'https://cdn.thuvienphapluat.vn/uploads/tintuc/2023/07/27/hien-mau-nhan-dao.jpeg';

const Blog = () => {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [favorites, setFavorites] = useState([]);
  const { user } = useAuth();
  const [searchTitle, setSearchTitle] = useState('');
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    const fetchArticles = async () => {
      try {
        const data = await blogService.getAllArticles();
        setArticles(data);
        setLoading(false);
      } catch (err) {
        setError('Không thể tải bài viết. Vui lòng thử lại sau.');
        setLoading(false);
      }
    };

    fetchArticles();
  }, []);

  useEffect(() => {
    const fetchFavorites = async () => {
      if (user) {
        const favs = await blogService.getFavoriteBlogs();
        setFavorites(favs.map(f => ({ article_id: f.article_id, favorite_id: f.favorite_id })));
      }
    };
    fetchFavorites();
  }, [user]);

  const handleToggleFavorite = async (articleId) => {
    const fav = favorites.find(f => f.article_id === articleId);
    if (fav) {
      // Unsave
      try {
        await blogService.removeFromFavorites(fav.favorite_id);
        setFavorites(prev => prev.filter(f => f.article_id !== articleId));
      } catch (err) {
        alert('Không thể bỏ lưu blog yêu thích. Vui lòng thử lại.');
      }
    } else {
      // Save
      try {
        const res = await blogService.addToFavorites(articleId);
        // The response may contain the new favorite_id
        setFavorites(prev => [...prev, { article_id: articleId, favorite_id: res.favorite_id }]);
        alert('Đã thêm vào blog yêu thích!');
      } catch (err) {
        if (err.response && err.response.status === 409) {
          alert('Blog này đã có trong danh sách yêu thích!');
        } else {
          alert('Không thể thêm vào blog yêu thích. Vui lòng thử lại.');
        }
      }
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    setSearching(true);
    setLoading(true);
    try {
      let data;
      if (!searchTitle.trim()) {
        data = await blogService.getAllArticles();
      } else {
        data = await blogService.searchArticlesByTitle(searchTitle.trim());
      }
      setArticles(data);
    } catch (err) {
      setError('Không thể tìm kiếm bài viết. Vui lòng thử lại.');
    } finally {
      setLoading(false);
      setSearching(false);
    }
  };

  const handleReset = async () => {
    setSearchTitle('');
    setLoading(true);
    try {
      const data = await blogService.getAllArticles();
      setArticles(data);
    } catch (err) {
      setError('Không thể tải bài viết. Vui lòng thử lại sau.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-red-600 text-center">
          <h2 className="text-xl font-semibold mb-2">Lỗi</h2>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Blog Hero Section */}
      <div
        className="relative py-20 flex items-center min-h-[320px] bg-center bg-cover mb-12"
        style={{
          backgroundImage: `linear-gradient(rgba(220,38,38,0.85),rgba(239,68,68,0.7)), url('${blogHeroBg}')`,
        }}
        aria-label="Tin tức hiến máu - banner"
      >
        <div className="container mx-auto px-4 text-left">
          <h1 className="text-5xl md:text-6xl font-extrabold text-white mb-4 drop-shadow-lg">Tin Tức & Chia Sẻ</h1>
          <p className="text-2xl text-white/90 max-w-2xl">Cập nhật các bài viết, câu chuyện, kiến thức và sự kiện mới nhất về hiến máu, cộng đồng và sức khỏe.</p>
          {/* Search Bar */}
          <form onSubmit={handleSearch} className="flex gap-2 w-full md:w-auto mt-6 mb-4">
            <input
              type="text"
              placeholder="Tìm kiếm bài viết theo tiêu đề..."
              value={searchTitle}
              onChange={e => setSearchTitle(e.target.value)}
              className="w-full md:w-80 px-4 py-2 border border-gray-300 rounded-l-lg focus:outline-none focus:ring-2 focus:ring-red-400"
            />
            <button
              type="submit"
              className="bg-red-600 text-white px-4 py-2 rounded-r-lg font-semibold hover:bg-red-700 transition"
              disabled={searching}
            >
              Tìm kiếm
            </button>
          </form>
          <Link
            to="/favorite-blogs"
            className="inline-block bg-white text-red-600 px-6 py-2 rounded-lg font-semibold shadow hover:bg-red-50 transition-colors"
          >
            Xem Blog Yêu Thích
          </Link>
        </div>
      </div>
      {/* Blog Section */}
      <BlogSection articles={articles} title="Bài Viết Về Hiến Máu" showSeeMore={false} onToggleFavorite={handleToggleFavorite} favorites={favorites} />
    </div>
  );
};

export default Blog; 