const db = require('../../config/db');

//Tạo mới một bản ghi transfusion
exports.createTransfusion = (req, res) => {
  const { patient_id, blood_unit_id, notes } = req.body;

  if (!patient_id || !blood_unit_id) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const sql = `
    INSERT INTO bloodtransfusions (patient_id, transfusion_date, blood_unit_id, transfusion_status, notes)
    VALUES (?, NOW(), ?, 0, ?)
  `;
  db.query(sql, [patient_id, blood_unit_id, notes || ''], (err, result) => {
    if (err) {
      console.error('Insert transfusion error:', err);
      return res.status(500).json({ error: 'Failed to create transfusion record' });
    }

    res.status(201).json({
      message: 'Transfusion record created',
      transfusion_id: result.insertId
    });
  });
};
// Lấy danh sách toàn bộ transfusion
exports.getAllTransfusions = (req, res) => {
  const sql = `
  SELECT t.*, a.full_name AS patient_name, b.blood_group_id
  FROM bloodtransfusions t
  JOIN accounts a ON t.patient_id = a.user_id
  LEFT JOIN bloodunits b ON t.blood_unit_id = b.blood_unit_id
  ORDER BY t.transfusion_date DESC
`;


  db.query(sql, (err, results) => {
    if (err) {
      console.error('Get transfusions error:', err);
      return res.status(500).json({ error: 'Failed to fetch transfusions' });
    }

    res.status(200).json(results);
  });
};
//xóa bản transfusion
exports.deleteTransfusionById = (req, res) => {
  const transfusion_id = req.params.id;

  const sql = `DELETE FROM bloodtransfusions WHERE transfusion_id = ?`;
  db.query(sql, [transfusion_id], (err, result) => {
    if (err) {
      console.error('Delete transfusion error:', err);
      return res.status(500).json({ error: 'Failed to delete transfusion' });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Transfusion not found' });
    }

    res.status(200).json({ message: 'Transfusion deleted successfully' });
  });
};
//cập nhật trạng thái transfusion
exports.updateTransfusionStatus = (req, res) => {
  const { transfusion_id, transfusion_status, notes } = req.body;

  const sql = `
    UPDATE bloodtransfusions
    SET transfusion_status = ?, notes = ?, transfusion_date = NOW()
    WHERE transfusion_id = ?
  `;
  db.query(sql, [transfusion_status, notes, transfusion_id], (err, result) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Database error' });
    }
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Transfusion not found' });
    }

    res.json({ message: 'Transfusion status updated successfully' });
  });
};
