const express = require('express');
const router = express.Router();
const path = require('path');
const multer = require('multer');


// Middleware để xử lý file upload
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/'); 
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    cb(null, Date.now() + ext); 
  }
});
const upload = multer({ storage });


const donationEventsController = require('../controllers/donationEventsController');
const { authenticate, authorize } = require('../middlewares/authMiddleware');


// Tìm kiếm sự kiện theo tên
router.get('/events/search', donationEventsController.searchEventsByName);


// Lấy 1 sự kiện cụ thể
router.get('/:id', donationEventsController.getEvent);
// Lấy tất cả sự kiện
router.get('/', donationEventsController.listEvents);

// Tạo sự kiện
router.post(
  '/',
  authenticate,
  authorize(['manager']),
   upload.single('image'),
  donationEventsController.createEvent
);

// Cập nhật sự kiện
router.put(
  '/:id',
  authenticate,
  authorize(['manager']),
   upload.single('image'),
  donationEventsController.updateEvent
);

// Xóa sự kiện
router.delete(
  '/:id',
  authenticate,
  authorize(['manager' ]),
  donationEventsController.deleteEvent
);

module.exports = router;
