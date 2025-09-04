import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { blogService } from '../services/blogService';
import { useAuth } from '../context/AuthContext';
import ArticleCard from '../components/ArticleCard';
import { FaSearch, FaTrash } from 'react-icons/fa';

const FavoriteBlogs = () => {
  const [favoriteBlogs, setFavoriteBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      fetchFavoriteBlogs();
    }
  }, [user]);

  const fetchFavoriteBlogs = async () => {
    try {
      const data = await blogService.getFavoriteBlogs();
      setFavoriteBlogs(data);
      setLoading(false);
    } catch (err) {
      setError('Failed to fetch favorite blogs');
      setLoading(false);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchTerm.trim()) {
      fetchFavoriteBlogs();
      return;
    }

    try {
      const results = await blogService.searchFavoriteBlogs(searchTerm);
      setFavoriteBlogs(results);
    } catch (err) {
      setError('Failed to search favorite blogs');
    }
  };

  const handleRemoveFavorite = async (favoriteId) => {
    try {
      await blogService.removeFromFavorites(favoriteId);
      setFavoriteBlogs(favoriteBlogs.filter(blog => blog.favorite_id !== favoriteId));
    } catch (err) {
      console.error('Error removing favorite:', err);
      alert('Failed to remove from favorites');
    }
  };

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <h2 className="text-2xl font-semibold mb-4">Vui lòng đăng nhập</h2>
          <p className="text-gray-600 mb-4">Bạn cần đăng nhập để xem các blog yêu thích của mình.</p>
          <Link
            to="/login"
            className="inline-block bg-red-600 text-white px-6 py-2 rounded-lg hover:bg-red-700 transition-colors"
          >
            Đăng nhập
          </Link>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center text-red-600">
          <h2 className="text-2xl font-semibold mb-2">Lỗi</h2>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-gray-800 mb-6">Blog Yêu Thích Của Tôi</h1>
        <form onSubmit={handleSearch} className="max-w-md">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Tìm kiếm trong blog yêu thích..."
                className="w-full px-4 py-2 pl-10 border rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
              />
              <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            </div>
            <button
              type="submit"
              className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              Tìm kiếm
            </button>
          </div>
        </form>
      </div>

      {favoriteBlogs.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {favoriteBlogs.map((favorite) => (
            <div key={favorite.favorite_id} className="relative">
              <ArticleCard article={favorite} showDate isFavorite />
              <button
                onClick={() => handleRemoveFavorite(favorite.favorite_id)}
                className="absolute top-4 right-4 p-2 bg-white rounded-full shadow-md hover:bg-red-50 text-red-600 transition-colors"
                title="Xóa khỏi blog yêu thích"
              >
                <FaTrash />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center text-gray-600 mt-8">
          <p className="text-xl mb-4">Chưa có blog yêu thích nào</p>
          <Link
            to="/blog"
            className="inline-block bg-red-600 text-white px-6 py-2 rounded-lg hover:bg-red-700 transition-colors"
          >
            Xem các blog
          </Link>
        </div>
      )}
    </div>
  );
};

export default FavoriteBlogs; 