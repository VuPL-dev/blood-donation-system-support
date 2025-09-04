const express = require('express');
const router = express.Router();
const bloodUnitsController = require('../controllers/bloodunitsController');
const { authenticate, authorize } = require('../middlewares/authMiddleware');

router.get('/blood-quantity/status/:status', authenticate, authorize(['manager']), bloodUnitsController.getBloodQuantityByStatus);
// Tìm kiếm theo trạng thái (status = 0 hoặc 1)
router.get('/search-by-status', authenticate, authorize(['manager']), bloodUnitsController.searchBloodUnitsByStatus);
// Tìm kiếm theo nhóm máu
router.get('/search-by-group', authenticate, authorize(['manager']), bloodUnitsController.searchBloodUnitsByGroup);
// Tìm kiếm theo loại thành phần máu (component_type)
router.get('/by-component/:component_type', authenticate, authorize(['manager']), bloodUnitsController.searchBloodUnitsByComponent);
// Tìm kiếm kết hợp theo component_type và/or blood_group_id
router.get('/search', authenticate, authorize(['manager']), bloodUnitsController.searchBloodUnits);
// Lấy đơn vị máu theo ID
router.get('/:id', authenticate, authorize(['manager']), bloodUnitsController.getBloodUnit);
// Lấy tất cả đơn vị máu
router.get('/', authenticate, authorize(['manager']), bloodUnitsController.listBloodUnits);
// Tạo đơn vị máu mới
router.post('/', authenticate, authorize(['manager']), bloodUnitsController.createBloodUnit);

// Cập nhật đơn vị máu
router.put('/:id', authenticate, authorize(['manager']), bloodUnitsController.updateBloodUnit);

// Xoá đơn vị máu
router.delete('/:id', authenticate, authorize(['manager']), bloodUnitsController.deleteBloodUnit);



module.exports = router;
