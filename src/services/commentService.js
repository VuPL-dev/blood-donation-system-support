import axios from 'axios';

const API_URL = '';

export const commentService = {
  getComments: async (articleId) => {
    try {
      const response = await axios.get(`${API_URL}/articles/${articleId}/comments`);
      return response.data;
    } catch (error) {
      console.error('Error fetching comments:', error);
      throw error;
    }
  },

  addComment: async (articleId, comment) => {
    try {
      const response = await axios.post(`${API_URL}/articles/${articleId}/comments`, comment);
      return response.data;
    } catch (error) {
      console.error('Error adding comment:', error);
      throw error;
    }
  },

  addReply: async (articleId, content, parent_comment_id) => {
    try {
      const response = await axios.post(`${API_URL}/articles/${articleId}/comments`, {
        content,
        parent_comment_id
      });
      return response.data;
    } catch (error) {
      console.error('Error adding reply:', error);
      throw error;
    }
  },

  deleteComment: async (commentId) => {
    try {
      const response = await axios.delete(`/comments/${commentId}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting comment:', error);
      throw error;
    }
  },

  updateComment: async (commentId, content) => {
    try {
      const response = await axios.put(`/comments/${commentId}`, { content });
      return response.data;
    } catch (error) {
      console.error('Error updating comment:', error);
      throw error;
    }
  }
}; 