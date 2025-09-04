const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middlewares/authMiddleware');
const roleChangeController = require('../controllers/roleChangeController');

// Gửi yêu cầu đổi quyền
router.post('/request', authenticate, authorize(['member']), roleChangeController.requestRoleChange);

// Xem trạng thái yêu cầu của tôi
router.get('/my-request', authenticate, roleChangeController.getMyRoleChangeRequestStatus);

// Admin: Xem tất cả yêu cầu
router.get('/', authenticate, authorize(['admin']), roleChangeController.getAllRoleChangeRequests);

// Admin: Duyệt yêu cầu
router.patch('/:id/approve', authenticate, authorize(['admin']), roleChangeController.approveRoleChangeByRequestId);

// Admin: Từ chối yêu cầu
router.patch('/:id/reject', authenticate, authorize(['admin']), roleChangeController.rejectRoleChange);

module.exports = router;
