import React from 'react';
import { Link } from 'react-router-dom';
import { FaUser } from 'react-icons/fa';
import { formatDateDMY } from '../utils/axiosConfig';

const DEFAULT_BLOG_IMAGE = 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80';
const getBlogImageUrl = (url) => {
  if (!url) return DEFAULT_BLOG_IMAGE;
  if (url.startsWith('/uploads')) return `http://localhost:3000${url}`;
  return url;
};

const ArticleCard = ({ article, onToggleFavorite, showDate, favorite }) => {
  const formattedDate = article.created_at ? formatDateDMY(article.created_at) : '';

  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300">
      {/* Hình ảnh blog */}
      {(article.image_url || article.image) && (
        <img
          src={getBlogImageUrl(article.image_url || article.image)}
          alt={article.title}
          className="w-full h-44 object-cover rounded-t-lg"
          style={{minHeight: '180px', background: '#f3f4f6'}}
          onError={e => { e.target.onerror = null; e.target.src = DEFAULT_BLOG_IMAGE; }}
        />
      )}
      <div className="p-6">
        <div className="flex items-center mb-4">
          <div className="flex items-center text-gray-600">
            <FaUser className="w-4 h-4 mr-2" />
            <span className="text-sm">{article.author || 'Ẩn danh'}</span>
          </div>
          <span className="mx-2 text-gray-400">•</span>
          {(showDate || article.created_at) && (
            <span className="text-sm text-gray-500">{formattedDate}</span>
          )}
          {article.category && (
            <>
              <span className="mx-2 text-gray-400">•</span>
              <span className="text-sm bg-red-100 text-red-600 px-3 py-1 rounded-full">
                {article.category}
              </span>
            </>
          )}
        </div>
        <Link to={`/blog/${article.article_id}`} className="block group">
          <h2 className="text-2xl font-semibold text-gray-800 mb-3 group-hover:text-red-600 transition-colors duration-200">
            {article.title}
          </h2>
          <p className="text-gray-600 mb-4 line-clamp-3">
            {article.description || article.content?.substring(0, 150)}
            {(article.description?.length > 150 || article.content?.length > 150) && '...'}
          </p>
        </Link>
        <div className="flex justify-between items-center mt-4">
          <Link
            to={`/blog/${article.article_id}`}
            className="text-red-600 hover:text-red-700 font-medium inline-flex items-center group"
          >
            Xem thêm
            <span className="ml-2 transform transition-transform group-hover:translate-x-1">→</span>
          </Link>
          {onToggleFavorite && (
            <button
              onClick={() => onToggleFavorite(article.article_id)}
              className={`ml-4 px-4 py-2 rounded-lg font-medium transition-colors ${favorite ? 'bg-red-200 text-red-600 hover:bg-red-300' : 'bg-red-100 text-red-600 hover:bg-red-200'}`}
              title={favorite ? 'Bỏ lưu blog yêu thích' : 'Lưu vào blog yêu thích'}
            >
              {favorite ? 'Đã Lưu' : 'Lưu Yêu Thích'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ArticleCard; 