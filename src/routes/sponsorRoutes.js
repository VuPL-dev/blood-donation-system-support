// File: src/routes/sponsorRoutes.js
const express = require('express');
const router = express.Router();
const sponsorController = require('../controllers/sponsorController');

// Danh sách sponsor
router.get('/', sponsorController.getAllSponsors);

// Chi tiết sponsor
router.get('/:id', sponsorController.getSponsorById);

// Thêm sponsor
router.post('/', sponsorController.createSponsor);

// Cập nhật sponsor
router.put('/:id', sponsorController.updateSponsor);

// Xoá sponsor
router.delete('/:id', sponsorController.deleteSponsor);

module.exports = router;
