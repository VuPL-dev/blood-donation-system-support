const db = require('../../config/db');

const adjustDate = (input) => {
  if (!input) return null;
  const date = new Date(input);
  // Cộng thêm 7 tiếng (múi giờ Việt Nam)
  date.setHours(date.getHours() + 7);
  return date.toISOString().split('T')[0];
};

const adjustDateFields = (user) => {
  if (!user) return null;
  return {
    ...user,
    birth_date: adjustDate(user.birth_date),
    last_donation_date: adjustDate(user.last_donation_date),
    ready_to_donate_date: adjustDate(user.ready_to_donate_date),
    created_at: adjustDate(user.created_at),
    updated_at: adjustDate(user.updated_at),
  };
};

// Lấy thông tin cá nhân
exports.getProfile = (req, res) => {
  const userId = req.user.id;

  db.query('SELECT * FROM accounts WHERE user_id = ?', [userId], (err, results) => {
    if (err) return res.status(500).json({ error: 'Lỗi máy chủ' });
    if (results.length === 0) return res.status(404).json({ error: 'Không tìm thấy người dùng' });

    const adjustedUser = adjustDateFields(results[0]);
    res.json(adjustedUser);
  });
};



exports.updateProfile = (req, res) => {
  const userId = req.user.id;
  const {
    weight, health_status, email, last_donation_date
  } = req.body;

  // Kiểm tra cân nặng hợp lệ
  if (!weight || weight <= 20 || weight >= 150) {
    return res.status(400).json({ error: 'Cân nặng phải lớn hơn 20 và nhỏ hơn 150 kg' });
  }

  // Khởi tạo biến ngày
  let formattedLastDonationDate = null;
  let readyToDonateDate = null;

  // Xử lý ngày hiến máu gần nhất nếu có
  if (last_donation_date && last_donation_date.trim() !== '') {
    const inputDate = new Date(last_donation_date);
    
    if (isNaN(inputDate.getTime())) {
      return res.status(400).json({ error: 'Ngày hiến máu không hợp lệ' });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (inputDate > today) {
      return res.status(400).json({ error: 'Ngày hiến máu gần nhất không được vượt quá ngày hiện tại' });
    }

    formattedLastDonationDate = inputDate.toISOString().split('T')[0];

    const nextEligibleDate = new Date(inputDate);
    nextEligibleDate.setDate(nextEligibleDate.getDate() + 84);
    readyToDonateDate = nextEligibleDate.toISOString().split('T')[0];
  }

  // Câu lệnh cập nhật thông tin người dùng
  const sql = `
    UPDATE accounts SET
      weight = ?, 
      health_status = ?, 
      email = ?, 
      ready_to_donate_date = ?, 
      last_donation_date = ?, 
      updated_at = NOW()
    WHERE user_id = ?
  `;

  db.query(
    sql,
    [weight, health_status, email, readyToDonateDate, formattedLastDonationDate, userId],
    (err, result) => {
      if (err) {
        console.error('Lỗi khi cập nhật hồ sơ:', err);
        return res.status(500).json({ error: 'Cập nhật thất bại, vui lòng thử lại sau' });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Không tìm thấy người dùng' });
      }

      res.json({ success: true, message: 'Cập nhật thông tin cá nhân thành công' });
    }
  );
};


// Xóa thông tin ngoài CCCD
exports.deleteProfileFields = (req, res) => {
  const userId = req.user.id;

  const sql = `
    UPDATE accounts SET
      weight = NULL, health_status = NULL, email = NULL, gender = NULL,
      ready_to_donate_date = NULL, last_donation_date = NULL, updated_at = NOW()
    WHERE user_id = ?
  `;

  db.query(sql, [userId], (err, result) => {
    if (err) return res.status(500).json({ error: 'Deletion failed' });
    res.json({ success: true, message: 'Sensitive info cleared' });
  });
};
