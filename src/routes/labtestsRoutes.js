const express = require('express');
const router = express.Router();
const labtestsController = require('../controllers/labtestsController');
const { authenticate, authorize } = require('../middlewares/authMiddleware');

// Labtest của tôi
router.get('/me', authenticate, labtestsController.getMyLabTests);

// Tổng máu toàn bộ
router.get('/event/:event_id/units', authenticate, authorize([ 'manager']), labtestsController.getTotalBloodUnitsByEvent);

// Tổng máu chưa labtest
router.get('/event/:event_id/unlab', authenticate, authorize([ 'manager']), labtestsController.getTotalUnlabtestedBloodUnitsByEvent);

// Danh sách theo sự kiện + trạng thái
router.get('/event/:event_id/:status', authenticate, authorize(['manager']), labtestsController.getDonorsByEventAndLabTestStatus);

// Tổng máu sự kiện khẩn cấp
router.get('/urgent/:event_id/:status', authenticate, authorize(['staff', 'manager']), labtestsController.getTotalBloodUnitsByUrgentEventAndStatus);

// Danh sách theo trạng thái
router.get('/:status', authenticate, authorize(['staff', 'manager']), labtestsController.getDonorsByLabTestStatus);

// Thêm labtest
router.post('/', authenticate, authorize(['staff']), labtestsController.addLabTest);

// Labtest theo user
router.get('/:user_id', authenticate, authorize(['staff']), labtestsController.getLabTestsByUser);

// Cập nhật labtest
router.put('/:lab_test_id', authenticate, authorize(['staff']), labtestsController.updateLabTest);

// Danh sách labtest
router.get('/', authenticate, authorize(['staff', 'manager']), labtestsController.getlabtest);

module.exports = router;
