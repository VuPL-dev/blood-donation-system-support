const db = require('../../config/db');
//tạo feedback
exports.createFeedback = (req, res) => {
  const event_id = req.params.event_id;  // Lấy từ URL
  const request_id = req.user.id;        // Lấy từ token
  const { status, notes, rating } = req.body;

  if (!rating) {
    return res.status(400).json({ error: "rating là bắt buộc." });
  }

  const sql = `
    INSERT INTO donationreport (event_id, request_id, status, notes, rating, connected_at)
    VALUES (?, ?, ?, ?, ?, NOW())
  `;

  db.query(sql, [event_id, request_id, status || 1, notes, rating], (err, result) => {
    if (err) return res.status(500).json({ error: "Lỗi khi tạo phản hồi", details: err });
    res.status(201).json({ message: "Tạo phản hồi thành công", data: { id: result.insertId } });
  });
};

// lấy toàn bộ feedback
exports.getAllFeedback = (req, res) => {
  const sql = `SELECT dr.*, e.event_name, a.full_name AS user_name
               FROM donationreport dr
               JOIN donationevents e ON dr.event_id = e.event_id
               JOIN accounts a ON dr.request_id = a.user_id
               ORDER BY dr.connected_at DESC`;

  db.query(sql, (err, result) => {
    if (err) return res.status(500).json({ error: "Lỗi khi lấy phản hồi", details: err });
    res.status(200).json(result);
  });
};
//lấy feedback theo người dùng
exports.getMyFeedback = (req, res) => {
  const request_id = req.user.id;  // Lấy ID của người dùng từ token đã xác thực
  const sql = `SELECT dr.*, e.event_name
               FROM donationreport dr
               JOIN donationevents e ON dr.event_id = e.event_id
               WHERE dr.request_id = ?
               ORDER BY dr.connected_at DESC`;

  db.query(sql, [request_id], (err, result) => {
    if (err) return res.status(500).json({ error: "Lỗi khi lấy phản hồi cá nhân", details: err });
    res.status(200).json(result);
  });
};
// Lấy danh sách feedback theo event_id
exports.getFeedbackByEvent = (req, res) => {
  const { event_id } = req.params;

  const sql = `
    SELECT dr.*, a.full_name AS user_name
    FROM donationreport dr
    JOIN accounts a ON dr.request_id = a.user_id
    WHERE dr.event_id = ?
    ORDER BY dr.connected_at DESC
  `;

  db.query(sql, [event_id], (err, results) => {
    if (err) return res.status(500).json({ error: 'Lỗi khi lấy phản hồi theo sự kiện', details: err });
    res.status(200).json(results);
  });
};
