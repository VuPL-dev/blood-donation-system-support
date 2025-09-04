const express = require('express');
const router = express.Router();
const donationFeedbackController = require('../controllers/donationFeedbackController');
const { authenticate, authorize } = require('../middlewares/authMiddleware');

// Gửi feedback
router.post('/:event_id', authenticate, authorize('member'), donationFeedbackController.createFeedback);

// Lấy danh sách feedback theo event_id
router.get('/event/:event_id',authenticate, authorize('manager'), donationFeedbackController.getFeedbackByEvent);

// Lấy feedback của tôi
router.get('/my', authenticate, donationFeedbackController.getMyFeedback);

// Lấy tất cả feedback
router.get('/', authenticate, authorize('manager'), donationFeedbackController.getAllFeedback);

module.exports = router;
