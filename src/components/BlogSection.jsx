import React from 'react';
import { Link } from 'react-router-dom';
import ArticleCard from './ArticleCard';

const BlogSection = ({ articles, limit, showSeeMore = false, title = "Bài Viết Về Hiến Máu", onAddFavorite, favorites = [], onToggleFavorite }) => {
  const displayedArticles = limit ? articles.slice(0, limit) : articles;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-4xl font-bold text-gray-800">
          {title}
        </h1>
        {showSeeMore && (
          <Link
            to="/blog"
            className="text-red-600 hover:text-red-700 font-medium flex items-center"
          >
            Xem tất cả <span className="ml-1">→</span>
          </Link>
        )}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {displayedArticles.map((article) => {
          const fav = favorites.find(f => f.article_id === article.article_id);
          return (
            <ArticleCard
              key={article.article_id}
              article={article}
              favorite={fav}
              onToggleFavorite={onToggleFavorite}
            />
          );
        })}
      </div>
      {displayedArticles.length === 0 && (
        <div className="text-center text-gray-600 mt-8">
          Chưa có bài viết nào.
        </div>
      )}
    </div>
  );
};

export default BlogSection; 