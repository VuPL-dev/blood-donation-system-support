const express = require('express');
const router = express.Router();
const reminderController = require('../controllers/remindercontroller');

// lấy remiders bằng user_id
router.get('/:user_id', reminderController.getRemindersByUserId);

//  nhắc nhở trước sự kiện cho người đã đăng kí vào sự kiện đó.
router.post('/Send_pre-event_notice', reminderController.sendManualReminder);

// nhắc nhở khi người dùng đã có thể hiến máu lại 
router.post('/send-ready-reminder', reminderController.sendReadyReminder);

module.exports = router;
