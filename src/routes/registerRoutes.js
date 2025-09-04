const express = require('express');
const router = express.Router();
const registerController = require('../controllers/registerController');



// Đăng ký
router.post('/', registerController.register);

// Xác thực OTP
router.post('/verify', registerController.verifyOTP);



module.exports = router;
