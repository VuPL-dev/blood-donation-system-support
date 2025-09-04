// File: src/controllers/sponsorController.js
const db = require('../../config/db');

// Lấy tất cả sponsor
exports.getAllSponsors = (req, res) => {
  db.query('SELECT * FROM sponsors', (err, results) => {
    if (err) return res.status(500).json({ error: 'Lỗi cơ sở dữ liệu' });
    res.json(results);
  });
};

// Lấy 1 sponsor theo ID
exports.getSponsorById = (req, res) => {
  const { id } = req.params;
  db.query('SELECT * FROM sponsors WHERE sponsor_id = ?', [id], (err, results) => {
    if (err) return res.status(500).json({ error: 'Lỗi cơ sở dữ liệu' });
    if (results.length === 0) return res.status(404).json({ message: 'Không tìm thấy nhà tài trợ' });
    res.json(results[0]);
  });
};

// Tạo mới sponsor
exports.createSponsor = (req, res) => {
  const { name, address, sponsored_content } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'Tên là bắt buộc' });
  }

  db.query(
    'INSERT INTO sponsors (name, address, sponsored_content) VALUES (?, ?, ?)',
    [name, address, sponsored_content],
    (err, result) => {
      if (err) return res.status(500).json({ error: 'Lỗi cơ sở dữ liệu khi tạo nhà tài trợ' });
      res.status(201).json({ message: 'Tạo nhà tài trợ thành công', sponsor_id: result.insertId });
    }
  );
};

// Cập nhật sponsor
exports.updateSponsor = (req, res) => {
  const { id } = req.params;
  const { name, address, sponsored_content } = req.body;

  db.query('SELECT * FROM sponsors WHERE sponsor_id = ?', [id], (err, results) => {
    if (err) return res.status(500).json({ error: 'Lỗi cơ sở dữ liệu' });
    if (!results.length) return res.status(404).json({ error: 'Không tìm thấy nhà tài trợ' });

    const old = results[0];

    const updatedName = name || old.name;
    const updatedAddress = address || old.address;
    const updatedContent = sponsored_content || old.sponsored_content;

    db.query(
      'UPDATE sponsors SET name = ?, address = ?, sponsored_content = ? WHERE sponsor_id = ?',
      [updatedName, updatedAddress, updatedContent, id],
      (err) => {
        if (err) return res.status(500).json({ error: 'Lỗi truy vấn cơ sở dữ liệu khi cập nhật đơn vị máu' });
        res.json({ message: 'Nhà tài trợ đã cập nhật thành công' });
      }
    );
  });
};

// Xoá sponsor
exports.deleteSponsor = (req, res) => {
  const { id } = req.params;
  db.query('DELETE FROM sponsors WHERE sponsor_id = ?', [id], (err, result) => {
    if (err) return res.status(500).json({ error: 'Lỗi cơ sở dữ liệu khi xóa nhà tài trợ' });
    if (!result.affectedRows) return res.status(404).json({ message: 'Không tìm thấy nhà tài trợ' });
    res.json({ message: 'Nhà tài trợ đã xóa thành công' });
  });
};
