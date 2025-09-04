const express = require('express');
const router = express.Router();
const blogFavoritesController = require('../controllers/blogFavoritesController');
const { authenticate } = require('../middlewares/authMiddleware');

// Tìm theo title
router.get('/search', authenticate, blogFavoritesController.getFavoriteByTitle);

// Xóa favorite
router.delete('/delete/:id', authenticate, blogFavoritesController.deleteFavoriteById);

// Thêm favorite
router.post('/', authenticate, blogFavoritesController.addFavorite);

// Lấy danh sách favorite
router.get('/', authenticate, blogFavoritesController.getFavoriteBlogsByUserId);

module.exports = router;
