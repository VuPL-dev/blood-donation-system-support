import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { blogService } from '../services/blogService';
import { useAuth } from '../context/AuthContext';
import { FaHeart } from 'react-icons/fa';
import Comment from '../components/Comment';
import { commentService } from '../services/commentService';
import { formatDateDMY } from '../utils/axiosConfig';

const ArticleDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [article, setArticle] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isFavorite, setIsFavorite] = useState(false);
  const [favoriteId, setFavoriteId] = useState(null);

  useEffect(() => {
    const fetchArticle = async () => {
      try {
        const data = await blogService.getArticleById(id);
        setArticle(data);
        const res = await fetch(`/api/comments/${id}`);
        const commentData = await res.json();
        // Normalize comment id
        const normalizedComments = Array.isArray(commentData)
          ? commentData.map(c => ({ ...c, id: c.id || c.comment_id }))
          : [];
        setComments(normalizedComments);
        setLoading(false);
      } catch (err) {
        setError('Failed to fetch article. Please try again later.');
        setComments([]);
        setLoading(false);
      }
    };
    fetchArticle();
  }, [id]);

  useEffect(() => {
    const checkFavorite = async () => {
      if (user && article) {
        const favs = await blogService.getFavoriteBlogs();
        const fav = favs.find(f => f.article_id === article.article_id);
        setIsFavorite(!!fav);
        setFavoriteId(fav ? fav.favorite_id : null);
      }
    };
    checkFavorite();
  }, [user, article]);

  // Refactor: extract comment fetching logic
  const fetchComments = async (articleId) => {
    try {
      const res = await fetch(`/api/comments/${articleId}`);
      const commentData = await res.json();
      // Normalize comment id
      const normalizedComments = Array.isArray(commentData)
        ? commentData.map(c => ({ ...c, id: c.id || c.comment_id }))
        : [];
      setComments(normalizedComments);
    } catch (err) {
      setComments([]);
    }
  };

  // Update fetchArticle to use fetchComments
  const fetchArticle = async () => {
    try {
      const data = await blogService.getArticleById(id);
      setArticle(data);
      await fetchComments(id);
      setLoading(false);
    } catch (err) {
      setError('Failed to fetch article. Please try again later.');
      setComments([]);
      setLoading(false);
    }
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!user || !article) return;
    if (!newComment.trim()) return;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          article_id: article.article_id, 
          content: newComment
        })
      });
      if (!res.ok) {
        const errMsg = await res.text();
        throw new Error(errMsg || 'Failed to post comment');
      }
      setNewComment('');
      // Reload comments from backend
      await fetchComments(article.article_id);
    } catch (err) {
      console.error('Comment submit error:', err);
      alert(`Gửi bình luận thất bại! Lỗi: ${err.message}`);
    }
  };

  const handleToggleFavorite = async () => {
    if (isFavorite && favoriteId) {
      // Unsave
      try {
        await blogService.removeFromFavorites(favoriteId);
        setIsFavorite(false);
        setFavoriteId(null);
      } catch (err) {
        alert('Không thể bỏ lưu blog yêu thích. Vui lòng thử lại.');
      }
    } else {
      // Save
      try {
        const res = await blogService.addToFavorites(article.article_id);
        setIsFavorite(true);
        setFavoriteId(res.favorite_id);
        alert('Đã thêm vào blog yêu thích!');
      } catch (err) {
        if (err.response && err.response.status === 409) {
          setIsFavorite(true);
          alert('Blog này đã có trong danh sách yêu thích!');
        } else {
          alert('Không thể thêm vào blog yêu thích. Vui lòng thử lại.');
        }
      }
    }
  };

  // Add handlers for delete and edit
  const handleDeleteComment = async (commentId) => {
    if (!window.confirm('Bạn có chắc muốn xóa bình luận này?')) return;
    try {
      await commentService.deleteComment(commentId);
      // Reload comments from backend
      await fetchComments(article.article_id);
    } catch (err) {
      alert('Xóa bình luận thất bại!');
    }
  };

  const handleEditComment = async (commentId, newContent) => {
    try {
      await commentService.updateComment(commentId, newContent);
      // Reload comments from backend
      await fetchComments(article.article_id);
    } catch (err) {
      alert('Cập nhật bình luận thất bại!');
    }
  };

  // Helper: build nested comment tree
  const buildCommentTree = (comments) => {
    const map = {};
    comments.forEach(c => { map[c.id] = { ...c, replies: [] }; });
    const roots = [];
    comments.forEach(c => {
      if (c.parent_comment_id) {
        if (map[c.parent_comment_id]) {
          map[c.parent_comment_id].replies.push(map[c.id]);
        }
      } else {
        roots.push(map[c.id]);
      }
    });
    return roots;
  };

  const handleReply = async (parentComment, replyContent) => {
    if (!user || !article) return;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          article_id: article.article_id,
          content: replyContent,
          parent_comment_id: parentComment.id
        })
      });
      if (!res.ok) {
        const errMsg = await res.text();
        throw new Error(errMsg || 'Failed to post reply');
      }
      // Reload comments from backend
      await fetchComments(article.article_id);
    } catch (err) {
      alert('Gửi phản hồi thất bại!');
    }
  };

  // Recursive render for nested comments
  const renderComments = (commentList) =>
    commentList.map(comment => (
      <Comment
        key={comment.id}
        comment={comment}
        onDelete={handleDeleteComment}
        onEdit={handleEditComment}
        onReply={handleReply}
      >
        {comment.replies && comment.replies.length > 0 && (
          <div className="ml-8 mt-2">
            {renderComments(comment.replies)}
          </div>
        )}
      </Comment>
    ));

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
          <h2 className="text-xl font-semibold mb-2">Error</h2>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-center">
          <h2 className="text-xl font-semibold mb-2">Article Not Found</h2>
          <Link to="/blog" className="text-red-600 hover:text-red-700">
            Return to Blog
          </Link>
        </div>
      </div>
    );
  }

  // Hero background (nếu có ảnh)
  const heroBg = article.image ? `/uploads/${article.image}` : null;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <div
        className="relative py-20 flex items-center min-h-[320px] bg-center bg-cover mb-12"
        style={heroBg ? {
          backgroundImage: `linear-gradient(rgba(220,38,38,0.85),rgba(239,68,68,0.7)), url('${heroBg}')`,
        } : { background: 'linear-gradient(rgba(220,38,38,0.85),rgba(239,68,68,0.7))' }}
        aria-label="Ảnh đại diện bài viết"
      >
        <div className="container mx-auto px-4 text-left">
          <Link to="/blog" className="inline-block mb-4 text-white/80 hover:text-white text-lg">← Quay lại Tin tức</Link>
          <h1 className="text-4xl md:text-5xl font-extrabold text-white mb-4 drop-shadow-lg">{article.title}</h1>
          <div className="flex items-center text-white/90 text-lg gap-4 mb-2">
            <span>{formatDateDMY(article.created_at)}</span>
            {article.author && <><span>•</span><span>Tác giả: {article.author}</span></>}
          </div>
          {user && (
            <button
              onClick={handleToggleFavorite}
              className={`flex items-center mt-2 mb-4 px-4 py-2 rounded-lg font-medium transition-colors ${isFavorite ? 'bg-red-200 text-red-600 hover:bg-red-300' : 'bg-red-100 text-red-600 hover:bg-red-200'}`}
              title={isFavorite ? 'Bỏ lưu blog yêu thích' : 'Lưu vào blog yêu thích'}
            >
              <FaHeart className="mr-2" /> {isFavorite ? 'Đã Lưu' : 'Lưu Yêu Thích'}
            </button>
          )}
        </div>
      </div>
      {/* Nội dung bài viết */}
      <div className="container mx-auto px-4">
        <article className="max-w-3xl mx-auto bg-white rounded-3xl shadow-xl p-8 md:p-12 mb-12">
          <div className="prose prose-lg max-w-none mb-8 text-gray-800">
            {article.content}
          </div>
        </article>
        {/* Comments Section */}
        <div className="max-w-3xl mx-auto bg-white rounded-3xl shadow-xl p-8 md:p-12 mb-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Bình luận ({comments.length})</h2>
          {/* Comment Form */}
          {user ? (
            <form onSubmit={handleCommentSubmit} className="mb-8">
              <div className="flex gap-2">
                <textarea
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Viết bình luận..."
                  className="flex-1 p-4 text-base border border-red-100 rounded-2xl shadow focus:outline-none focus:ring-2 focus:ring-red-500"
                  rows="2"
                ></textarea>
                <button
                  type="submit"
                  className="px-6 py-2 text-base text-white bg-red-600 hover:bg-red-700 rounded-2xl shadow font-bold transition-colors"
                >
                  Gửi
                </button>
              </div>
            </form>
          ) : (
            <p className="text-base text-gray-600 mb-8">
              <Link to="/login" className="text-red-600 hover:text-red-700 font-semibold underline">Đăng nhập</Link> để bình luận.
            </p>
          )}
          {/* Comments List */}
          <div className="space-y-4">
            {Array.isArray(comments) && comments.length > 0 ? (
              renderComments(buildCommentTree(comments))
            ) : (
              <p className="text-base text-gray-500">Chưa có bình luận nào. Hãy là người đầu tiên bình luận!</p>
            )}
          </div>
        </div>
        {/* (Tuỳ chọn) Bài viết liên quan */}
        {/* <div className="max-w-3xl mx-auto mb-12">
          <h3 className="text-xl font-bold mb-4">Bài viết liên quan</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            ...
          </div>
        </div> */}
      </div>
    </div>
  );
};

export default ArticleDetail; 