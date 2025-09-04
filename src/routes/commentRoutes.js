const express = require('express');
const router = express.Router();
const commentController = require('../controllers/commentController');
const { authenticate, authorize } = require('../middlewares/authMiddleware');

// Thêm comment
router.post('/', authenticate, commentController.createComment);

// Lấy comment theo bài
router.get('/:articleId', commentController.getCommentsByArticleId);

// Sửa comment
router.put('/:commentId', authenticate, commentController.updateComment);

// Xóa comment
router.delete('/:commentId', authenticate, commentController.deleteComment);

module.exports = router;
