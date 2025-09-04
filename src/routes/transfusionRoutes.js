const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middlewares/authMiddleware');
const transfusionController = require('../controllers/transfusionController');

// Tạo truyền máu
router.post('/', authenticate, authorize(['staff']), transfusionController.createTransfusion);

// Danh sách truyền máu
router.get('/', authenticate, authorize(['staff']), transfusionController.getAllTransfusions);

// Xoá truyền máu
router.delete('/:id', authenticate, authorize(['staff']), transfusionController.deleteTransfusionById);

// Cập nhật trạng thái truyền máu
router.put('/status', authenticate, authorize(['staff']), transfusionController.updateTransfusionStatus);

module.exports = router;
