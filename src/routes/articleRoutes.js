const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const articleController = require('../controllers/articleController');
const { authenticate, authorize } = require('../middlewares/authMiddleware');

// Cấu hình upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

// Công khai
router.get('/search', articleController.searchArticlesByTitle);
router.get('/:id', articleController.getArticleById);
router.get('/', articleController.getArticles);

// Thêm bài
router.post(
  '/',
  authenticate,
  authorize(['manager']),
  upload.single('image'),
  articleController.createArticle
);

// Sửa bài
router.put(
  '/:id',
  authenticate,
  authorize(['manager']),
  upload.single('image'),
  articleController.updateArticle
);

// Xóa bài
router.delete(
  '/:id',
  authenticate,
  authorize(['manager']),
  articleController.deleteArticle
);

module.exports = router;
