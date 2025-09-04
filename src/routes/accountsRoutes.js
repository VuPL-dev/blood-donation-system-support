const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middlewares/authMiddleware');
const accountsController = require('../controllers/accountsController');

// Đổi quyền
router.patch('/:user_id/role', authenticate, authorize(['admin']), accountsController.updateUserRole);

// Tìm theo quyền
router.get('/search/by_role', authenticate, authorize(['admin', 'staff']), accountsController.searchUsersByRole);

// Tìm user
router.get('/search', authenticate, authorize(['admin', 'staff']), accountsController.searchUsers);

// Lấy danh sách các tài khoản chờ duyệt
router.get('/pending', authenticate, authorize(['admin']), accountsController.getPendingAccounts);

// Xóa user bằng cách cho tài khoản về chưa đước xác thực
router.delete('/:user_id', authenticate, authorize(['admin']), accountsController.deleteUser);

// Cập nhật sức khỏe
router.patch('/:user_id/health-status', authenticate, authorize(['staff']), accountsController.updateUserHealthStatus);

// Lấy all user
router.get('/', authenticate, authorize(['admin']), accountsController.getAllUsers);

// từ chối đăng kí tài khoản của staff và manager
router.post('/reject-account',authenticate, authorize(['admin']), accountsController.rejectUser);

// chấp nhận đăng kí tài khoản của staff và manager
router.post('/approve-account',authenticate, authorize(['admin']), accountsController.approveUser);

// Quên mật khẩu
router.post('/forgot-password', accountsController.forgotPassword);

// Đặt lại mật khẩu
router.patch('/reset-password', accountsController.resetPassword);

// Lấy email từ user_id
router.post('/get-email', accountsController.getEmailByUserId);

// Lấy thông tin chi tiết user
router.get('/detail/:user_id', accountsController.getUserDetail);


module.exports = router;
