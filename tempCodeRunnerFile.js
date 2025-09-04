  const express = require('express');
  const app = express();
  const cors = require('cors');
  require('dotenv').config();

  const port = process.env.PORT || 3000;
  app.use(cors());
  // Bắt buộc phải có SECRET_KEY trong biến môi trường để bảo mật tốt
  if (!process.env.SECRET_KEY) {
    console.error('ERROR: SECRET_KEY is not defined in environment variables');
    process.exit(1);
  }

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Ảnh tĩnh từ thư mục uploads
  app.use('/uploads', express.static('uploads'));


  // Import các routes
  const authRoutes = require('./src/routes/authRoutes');
  const registerRoutes = require('./src/routes/registerRoutes');
  const searchRoutes = require('./src/routes/searchRoutes');
  const articleRoutes = require('./src/routes/articleRoutes');
  const qrRoutes = require('./src/routes/qrRoutes');
  const profileRoutes = require('./src/routes/profileRoutes');
  const donationEventRoutes = require('./src/routes/donationEvenRoutes');
  const commentRoutes = require('./src/routes/commentRoutes');
  // Sử dụng routes
  app.use('/api/auth', authRoutes);
  app.use('/api/register', registerRoutes);
  app.use('/api/search', searchRoutes);
  app.use('/api/articles', articleRoutes);
  app.use('/api/qr', qrRoutes);
  app.use('/api/profile', profileRoutes);
  app.use('/api/donation-events', donationEventRoutes);
  app.use('/api/comments', commentRoutes);
  console.log(`Server running at http://localhost:${port}`);

  module.exports = app;
