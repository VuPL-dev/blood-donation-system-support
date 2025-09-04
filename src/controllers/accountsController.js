const db = require('../../config/db');
const { sendMail, sendOTP } = require('../utils/sendMail');


// Lấy danh sách tất cả người dùng (admin only)
exports.getAllUsers = (req, res) => {
  const sql = `
    SELECT *
    FROM accounts
    ORDER BY created_at DESC
  `;

  db.query(sql, (err, results) => {
    if (err) return res.status(500).json({ error: 'Database error while fetching users' });
    res.status(200).json(results);
  });
};

// Đổi quyền tài khoản (admin only)
exports.updateUserRole = (req, res) => {
  const { user_id } = req.params;
  const { newRole } = req.body;

  // Chỉ cho phép các role cụ thể
  const allowedRoles = ['member', 'staff', 'manager', 'admin'];
  if (!allowedRoles.includes(newRole)) {
    return res.status(400).json({ error: 'Invalid role specified' });
  }

  const sql = `UPDATE accounts SET role = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?`;

  db.query(sql, [newRole, user_id], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json({ message: `User ${user_id} role updated to ${newRole}` });
  });
};
// Tìm kiếm user theo user_id (CCCD) hoặc tên
exports.searchUsers = (req, res) => {
  const { query } = req.query;

  if (!query) {
    return res.status(400).json({ error: 'Missing search query' });
  }
// them weight, health_status
  const sql = `
    SELECT user_id, full_name, role, email, gender, blood_group_id
    FROM accounts
    WHERE user_id LIKE ? OR full_name LIKE ?
    ORDER BY created_at DESC
  `;

  const likeQuery = `%${query}%`;
  db.query(sql, [likeQuery, likeQuery], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
};
// Xóa tài khoản (admin only)
exports.deleteUser = (req, res) => {
  const { user_id } = req.params;

  const sql = `UPDATE accounts SET is_verified = 2 WHERE user_id = ?`;

  db.query(sql, [user_id], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ message: `Tài khoản ${user_id} đã được vô hiệu hóa (is_verified = 0)` });
  });
};

// Cập nhật trạng thái sức khỏe của thành viên (staff only)
exports.updateUserHealthStatus = (req, res) => {
  const { user_id } = req.params;
  const { health_status, weight } = req.body;

  // Nếu cả 2 đều không gửi lên thì báo lỗi
  if (!health_status && !weight) {
    return res.status(400).json({ error: 'At least one field (health_status or weight) is required' });
  }

  // Xây dựng mảng các trường cần cập nhật
  const fields = [];
  const values = [];

  if (health_status) {
    fields.push('health_status = ?');
    values.push(health_status);
  }

  if (weight) {
    fields.push('weight = ?');
    values.push(weight);
  }

  // Thêm updated_at
  fields.push('updated_at = NOW()');

  const sql = `
    UPDATE accounts
    SET ${fields.join(', ')}
    WHERE user_id = ?
  `;

  values.push(user_id);

  db.query(sql, values, (err, result) => {
    if (err) return res.status(500).json({ error: 'Update failed' });

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Member not found' });
    }

    res.json({ success: true, message: 'User health status updated' });
  });
};
// Tìm kiếm user theo role (admin only)
exports.searchUsersByRole = (req, res) => {
  const { role } = req.query;

  if (!role) {
    return res.status(400).json({ error: 'Missing role parameter' });
  }

  // Chỉ cho phép các role hợp lệ
  const allowedRoles = ['member', 'staff', 'manager'];
  if (!allowedRoles.includes(role)) {
    return res.status(400).json({ error: 'Invalid role specified' });
  }

  const sql = `
    SELECT user_id, full_name, role, email, gender, blood_group_id, health_status, created_at
    FROM accounts
    WHERE role = ?
    ORDER BY created_at DESC
  `;

  db.query(sql, [role], (err, results) => {
    if (err) {
      return res.status(500).json({ error: 'Database error while searching users by role' });
    }

    res.json(results);
  });
};
// Lấy email từ user_id
exports.getEmailByUserId = async (req, res) => {
  const { user_id } = req.body;
  if (!user_id) {
    return res.status(400).json({ error: 'Thiếu user_id' });
  }

  try {
    const [rows] = await db.promise().query('SELECT email FROM accounts WHERE user_id = ?', [user_id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Không tìm thấy email cho UserID này' });
    }
    return res.json({ email: rows[0].email });
  } catch (err) {
    console.error('Lỗi getEmailByUserId:', err.message);
    return res.status(500).json({ error: 'Lỗi máy chủ' });
  }
};

//send code otp to email when forgot password
exports.forgotPassword = async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ error: 'Email là bắt buộc' });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ error: 'Định dạng email không hợp lệ' });
  }

  try {
    const [accounts] = await db.promise().query(
      `SELECT * FROM accounts WHERE email = ? AND is_verified = 1`,
      [email]
    );

    if (accounts.length === 0) {
      return res.status(404).json({ error: 'Không tìm thấy tài khoản với email này hoặc chưa xác thực' });
    }

    const otp = Math.floor(100000 + Math.random() * 900000);

    // Nếu đã có mã OTP thì update, chưa có thì insert
    const [existing] = await db.promise().query(
      `SELECT * FROM otps WHERE email = ?`, [email]
    );

    if (existing.length > 0) {
      await db.promise().query(
        `UPDATE otps SET otp_code = ?, data = NULL, created_at = NOW() WHERE email = ?`,
        [otp, email]
      );
    } else {
      await db.promise().query(
        `INSERT INTO otps (email, otp_code, data, created_at) VALUES (?, ?, NULL, NOW())`,
        [email, otp]
      );
    }

    try {
      await sendOTP(email, otp);
      return res.json({ success: true, message: 'Mã OTP đã được gửi đến email của bạn.' });
    } catch (mailErr) {
      console.error('Gửi OTP quên mật khẩu thất bại:', mailErr);
      await db.promise().query(`DELETE FROM otps WHERE email = ?`, [email]);
      return res.status(500).json({ error: 'Không thể gửi email xác thực.' });
    }

  } catch (err) {
    console.error('Lỗi forgotPassword:', err.message);
    return res.status(500).json({ error: 'Lỗi máy chủ' });
  }
};
//reset password when forgot password
exports.resetPassword = async (req, res) => {
  const { email, otp, new_password } = req.body;

  if (!email || !otp || !new_password) {
    return res.status(400).json({ error: 'Thiếu thông tin bắt buộc' });
  }
  


  try {
    // Kiểm tra OTP
    const [results] = await db.promise().query(
      `SELECT * FROM otps WHERE email = ? AND otp_code = ? AND created_at >= NOW() - INTERVAL 5 MINUTE`,
      [email, otp]
    );

    if (results.length === 0) {
      return res.status(400).json({ error: 'OTP không đúng hoặc đã hết hạn' });
    }

    // Cập nhật mật khẩu
    await db.promise().query(
      `UPDATE accounts SET password = ?, updated_at = NOW() WHERE email = ?`,
      [new_password, email]
    );

    // Xóa OTP sau khi dùng
    await db.promise().query(`DELETE FROM otps WHERE email = ?`, [email]);

    return res.json({ success: true, message: 'Đổi mật khẩu thành công' });

  } catch (err) {
    console.error('Lỗi resetPassword:', err.message);
    return res.status(500).json({ error: 'Lỗi máy chủ khi đổi mật khẩu' });
  }
};
// Lấy email từ user_id
exports.getEmailByUserId = async (req, res) => {
  const { user_id } = req.body;
  if (!user_id) {
    return res.status(400).json({ error: 'Thiếu user_id' });
  }

  try {
    const [rows] = await db.promise().query('SELECT email FROM accounts WHERE user_id = ?', [user_id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Không tìm thấy email cho UserID này' });
    }
    return res.json({ email: rows[0].email });
  } catch (err) {
    console.error('Lỗi getEmailByUserId:', err.message);
    return res.status(500).json({ error: 'Lỗi máy chủ' });
  }
};

// admin duyệt yêu cầu đăng ký tài khoản của staff/manager
exports.approveUser = async (req, res) => {
  const { user_id } = req.body;

  try {
    const [rows] = await db.promise().query('SELECT * FROM accounts WHERE user_id = ?', [user_id]);
    if (rows.length === 0) return res.status(404).json({ error: 'User không tồn tại' });
    const user = rows[0];

    await db.promise().query(
      'UPDATE accounts SET is_verified = 1, updated_at = NOW() WHERE user_id = ?', [user_id]
    );

    await sendMail(user.email, 'Tài khoản đã được duyệt', `
      Tài khoản của bạn đã được duyệt thành công.<br>
      Vai trò: ${user.role}<br>
      Tài khoản: ${user.user_id}<br>
      Mật khẩu: ${user.password}<br>
    `);

    return res.json({ success: true, message: 'Tài khoản đã được duyệt và thông báo đến người dùng.' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Lỗi máy chủ khi duyệt tài khoản' });
  }
};
// admin từ chối yêu cầu đăng ký tài khoản staff/manager
exports.rejectUser = async (req, res) => {
  const { user_id, reason } = req.body;

  if (!reason || reason.trim() === '') {
    return res.status(400).json({ error: 'Lý do từ chối là bắt buộc' });
  }

  try {
    const [rows] = await db.promise().query(
      'SELECT * FROM accounts WHERE user_id = ? AND is_verified = 0', [user_id]
    );
    
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Không tìm thấy tài khoản cần từ chối hoặc đã được duyệt' });
    }

    const user = rows[0];

    // Xoá tài khoản khỏi bảng accounts
    await db.promise().query('DELETE FROM accounts WHERE user_id = ?', [user_id]);

    // Gửi email thông báo lý do từ chối
    await sendMail(user.email, 'Yêu cầu đăng ký bị từ chối', `
      Xin chào ${user.full_name},<br>

      Yêu cầu đăng ký tài khoản với vai trò [${user.role}] của bạn đã bị từ chối.<br>

      Lý do: ${reason}<br>

      Nếu bạn cho rằng có sự nhầm lẫn, vui lòng liên hệ lại với quản trị viên.<br>
    `);

    return res.json({ success: true, message: 'Tài khoản đã bị từ chối và xóa khỏi hệ thống.' });
  } catch (err) {
    console.error('Lỗi rejectUser:', err);
    return res.status(500).json({ error: 'Lỗi máy chủ khi từ chối tài khoản' });
  }
};
// lấy danh sách các tài khoản chờ duyệt
exports.getPendingAccounts = async (req, res) => {
  try {
    const [rows] = await db.promise().query(`
      SELECT user_id, full_name, email, role, created_at
      FROM accounts
      WHERE is_verified = 0 AND role IN ('staff', 'manager')
      ORDER BY created_at DESC
    `);
    return res.json(rows);
  } catch (err) {
    console.error('Lỗi getPendingAccounts:', err.message);
    return res.status(500).json({ error: 'Lỗi máy chủ khi lấy danh sách chờ duyệt' });
  }
};
// Lấy thông tin chi tiết user
exports.getUserDetail = (req, res) => {
  const { user_id } = req.params;
  const sql = `
    SELECT user_id, full_name, email, blood_group_id, health_status, weight, gender, role
    FROM accounts
    WHERE user_id = ?
  `;
  db.query(sql, [user_id], (err, results) => {
    if (err) return res.status(500).json({ error: 'Database error' });
    if (results.length === 0) return res.status(404).json({ error: 'User not found' });
    res.json(results[0]);
  });
};