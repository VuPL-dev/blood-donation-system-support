import axios from 'axios';

// Using relative URL since we're using Vite's proxy
const API_URL = '/api';

// Helper function to get auth token
const getAuthToken = () => {
  return localStorage.getItem('token');
};

// Create axios instance with default config
const axiosInstance = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add request interceptor to add auth token
axiosInstance.interceptors.request.use(
  (config) => {
    const token = getAuthToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export const blogService = {
  getAllArticles: async () => {
    try {
      const response = await axiosInstance.get('/articles');
      return response.data;
    } catch (error) {
      console.error('Error fetching articles:', error);
      throw error;
    }
  },

  getArticleById: async (id) => {
    try {
      const response = await axiosInstance.get(`/articles/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching article:', error);
      throw error;
    }
  },

  // Add to favorites
  addToFavorites: async (articleId) => {
    try {
      const response = await axiosInstance.post('/favorites', { article_id: articleId });
      return response.data;
    } catch (error) {
      console.error('Error adding to favorites:', error);
      throw error;
    }
  },

  // Get user's favorite blogs
  getFavoriteBlogs: async () => {
    try {
      const response = await axiosInstance.get('/favorites');
      return response.data.favorites;
    } catch (error) {
      console.error('Error fetching favorite blogs:', error);
      throw error;
    }
  },

  // Search favorite blogs by title
  searchFavoriteBlogs: async (title) => {
    try {
      const response = await axiosInstance.get(`/favorites/search?title=${encodeURIComponent(title)}`);
      return response.data.favorites;
    } catch (error) {
      console.error('Error searching favorite blogs:', error);
      throw error;
    }
  },

  // Remove from favorites
  removeFromFavorites: async (favoriteId) => {
    try {
      const response = await axiosInstance.delete(`/favorites/delete/${favoriteId}`);
      return response.data;
    } catch (error) {
      console.error('Error removing from favorites:', error);
      throw error;
    }
  },

  // Check if a blog is in favorites
  isFavorite: async (articleId) => {
    try {
      const favorites = await blogService.getFavoriteBlogs();
      return favorites.some(fav => fav.article_id === articleId);
    } catch (error) {
      return false;
    }
  },

  // Create new article
  createArticle: async (formData) => {
    try {
      const response = await axiosInstance.post('/articles', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      return response.data;
    } catch (error) {
      console.error('Error creating article:', error);
      throw error;
    }
  },

  // Update article
  updateArticle: async (id, formData) => {
    try {
      const response = await axiosInstance.put(`/articles/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      return response.data;
    } catch (error) {
      console.error('Error updating article:', error);
      throw error;
    }
  },

  // Delete article
  deleteArticle: async (id) => {
    try {
      const response = await axiosInstance.delete(`/articles/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting article:', error);
      throw error;
    }
  },

  // Search articles by title
  searchArticlesByTitle: async (title) => {
    try {
      const response = await axiosInstance.get(`/articles/search?title=${encodeURIComponent(title)}`);
      return response.data;
    } catch (error) {
      console.error('Error searching articles:', error);
      throw error;
    }
  }
}; 