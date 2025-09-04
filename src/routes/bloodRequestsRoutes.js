const express = require('express');
const router = express.Router();
const bloodRequestsController = require('../controllers/bloodRequestsController');
const { authenticate, authorize } = require('../middlewares/authMiddleware');
// Lấy danh sách thông báo của chính mình
router.get('/notifications', authenticate, authorize(['staff', 'manager', 'member']), bloodRequestsController.getMyNotifications);

// ---------------- STAFF ----------------
// Tìm kiếm thành viên
router.get('/search/members', authenticate, authorize(['staff']), bloodRequestsController.searchMembersForRequest);
router.get('/member/:cccd', authenticate, authorize(['staff']), bloodRequestsController.getMemberByCCCD);

// Tạo, cập nhật, xóa yêu cầu
router.post('/', authenticate, authorize(['staff']), bloodRequestsController.createRequest);
router.put('/:id', authenticate, authorize(['staff']), bloodRequestsController.updateRequest);
router.delete('/:id', authenticate, authorize(['staff']), bloodRequestsController.deleteRequest);

// Lấy danh sách tất cả yêu cầu hiến máu (staff và manager xem được)
router.get('/', authenticate, authorize(['staff', 'manager']), bloodRequestsController.getAllRequests);

// Trạng thái yêu cầu
router.put('/:id/received', authenticate, authorize(['staff']), bloodRequestsController.markReceived);
router.put('/:id/mark-failed', authenticate, authorize(['staff']), bloodRequestsController.markFailed);

// Cập nhật sức khỏe
router.patch('/health/:id', authenticate, authorize(['staff']), bloodRequestsController.updateHealthStatus);


// ---------------- MANAGER ----------------
// Cập nhật trạng thái yêu cầu (duyệt yêu cầu)
router.patch('/:id/status', authenticate, authorize(['manager']), bloodRequestsController.updateRequestStatusByManager);

// Lấy tất cả phản hồi từ member
router.get('/feedbacks', authenticate, authorize(['manager']), bloodRequestsController.getAllFeedbacks);

// ---------------- MEMBER ----------------
// Lấy danh sách yêu cầu hiến máu cá nhân
router.get('/my', authenticate, authorize(['member']), bloodRequestsController.getMyRequests);

// Tìm kiếm yêu cầu máu phù hợp
router.get('/search', authenticate, authorize(['member']), bloodRequestsController.searchBloodRequests);

// Lấy tất cả yêu cầu đã được duyệt
router.get('/all', authenticate, authorize(['member']), bloodRequestsController.getAllBloodRequests);

// Gửi phản hồi cho sự kiện hiến máu
router.post('/feedback', authenticate, authorize(['member']), bloodRequestsController.createFeedback);

// Xem các phản hồi cá nhân đã gửi
router.get('/my-feedbacks', authenticate, authorize(['member']), bloodRequestsController.getMyFeedbacks);

// Thống kê số lượng yêu cầu hiến máu
router.get('/stats-by-date', bloodRequestsController.getRequestStatsByDate);

module.exports = router;
