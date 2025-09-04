const { authenticate } = require('../middlewares/authMiddleware');
const express = require('express');
const router = express.Router();
const profileController = require('../controllers/profileController');

// Lấy profile
router.get('/', authenticate, profileController.getProfile);

// Cập nhật profile
router.put('/', authenticate, profileController.updateProfile);

// Xóa field profile
router.delete('/', authenticate, profileController.deleteProfileFields);

module.exports = router;
