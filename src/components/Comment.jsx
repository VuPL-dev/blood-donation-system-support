import React from 'react';
import { useAuth } from '../context/AuthContext';
import { FaTrash, FaEdit, FaSave, FaTimes } from 'react-icons/fa';

const Comment = ({ comment, onDelete, onEdit, onReply, children }) => {
  const { user } = useAuth();
  const isAuthor = user && user.id === comment.user_id;
  const [isEditing, setIsEditing] = React.useState(false);
  const [editContent, setEditContent] = React.useState(comment.content);
  const [showReply, setShowReply] = React.useState(false);
  const [replyContent, setReplyContent] = React.useState("");

  const handleEditClick = () => {
    setIsEditing(true);
    setEditContent(comment.content);
  };

  const handleSaveClick = () => {
    if (editContent.trim() && editContent !== comment.content) {
      onEdit(comment.id, editContent);
    }
    setIsEditing(false);
  };

  const handleCancelClick = () => {
    setIsEditing(false);
    setEditContent(comment.content);
  };

  const handleReplyClick = () => {
    setShowReply((prev) => !prev);
    setReplyContent("");
  };

  const handleReplySubmit = (e) => {
    e.preventDefault();
    if (replyContent.trim()) {
      onReply(comment, replyContent);
      setReplyContent("");
      setShowReply(false);
    }
  };

  return (
    <div className="bg-white p-4 rounded-lg shadow-sm mb-4">
      <div className="flex justify-between items-start">
        <div style={{ width: "100%" }}>
          <div className="flex items-center mb-2">
            <div className="font-medium text-gray-800">{comment.user_name}</div>
            <span className="text-gray-500 text-sm ml-2">
              {new Date(comment.created_at).toLocaleDateString('vi-VN', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}
            </span>
          </div>
          {isEditing ? (
            <div className="flex flex-col gap-2">
              <textarea
                className="border rounded p-2 text-gray-700"
                value={editContent}
                onChange={e => setEditContent(e.target.value)}
                rows={2}
              />
              <div className="flex gap-2 mt-1">
                <button onClick={handleSaveClick} className="text-green-600 hover:text-green-800" title="Save"><FaSave /></button>
                <button onClick={handleCancelClick} className="text-gray-500 hover:text-gray-700" title="Cancel"><FaTimes /></button>
              </div>
            </div>
          ) : (
            <p className="text-gray-600">{comment.content}</p>
          )}
          {/* Trả lời button for non-author users, always show for all comments except author */}
          {user && !isAuthor && !isEditing && (
            <button
              onClick={handleReplyClick}
              className="text-blue-500 hover:underline text-sm mt-2"
              style={{ padding: 0, background: 'none', border: 'none' }}
            >
              Trả lời
            </button>
          )}
          {/* Reply input */}
          {showReply && (
            <form onSubmit={handleReplySubmit} className="mt-2 flex flex-col gap-2">
              <textarea
                className="border rounded p-2 text-gray-700"
                value={replyContent}
                onChange={e => setReplyContent(e.target.value)}
                rows={2}
                placeholder="Viết phản hồi..."
              />
              <div className="flex gap-2">
                <button type="submit" className="text-white bg-red-500 hover:bg-red-600 px-3 py-1 rounded text-sm">Gửi</button>
                <button type="button" onClick={handleReplyClick} className="text-gray-500 hover:text-gray-700 px-3 py-1 rounded text-sm">Hủy</button>
              </div>
            </form>
          )}
          {/* Render replies if any */}
          {children}
        </div>
        {isAuthor && !isEditing && (
          <div className="flex flex-col gap-2 items-end ml-2">
            <button
              onClick={handleEditClick}
              className="text-blue-500 hover:text-blue-700 transition-colors"
              title="Edit comment"
            >
              <FaEdit size={14} />
            </button>
            <button
              onClick={() => onDelete(comment.id)}
              className="text-red-500 hover:text-red-700 transition-colors"
              title="Delete comment"
            >
              <FaTrash size={14} />
            </button>
          </div>
        )}
        {isAuthor && isEditing && (
          <button
            onClick={handleCancelClick}
            className="text-gray-400 hover:text-gray-600 ml-2"
            title="Cancel edit"
          >
            <FaTimes size={14} />
          </button>
        )}
      </div>
    </div>
  );
};

export default Comment; 