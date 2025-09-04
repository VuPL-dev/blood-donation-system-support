const db = require('../../config/db');
const { sendOTP } = require('../utils/sendMail');
const dns = require('dns').promises;
const disposableDomains = require('disposable-email-domains');

const toSQLDate = (dateStr) => {
  if (!dateStr || typeof dateStr !== 'string') return null;

  // Nếu là yyyy-MM-dd → hợp lệ, return luôn
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;

  // Nếu là dd/MM/yyyy → chuyển đổi
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateStr)) {
    const [d, m, y] = dateStr.split('/');
    return `${y}-${m}-${d}`;
  }

  return null;
};

const isEmailDomainValid = async (email) => {
  const domain = email.split('@')[1].toLowerCase();
  try {
    const mxRecords = await dns.resolveMx(domain);
    return mxRecords && mxRecords.length > 0;
  } catch (err) {
    return false;
  }
};

exports.register = async (req, res) => {
  console.log('-- REGISTER INPUT:', req.body);

  const {
    name, cccd, dob, gender, email,
    password, blood_group_id, health_status,
    last_donation_date, weight, role // thêm role từ client
  } = req.body;

  const numericWeight = parseFloat(weight);
  if (!name || !cccd || !dob || !gender || !email || !password || isNaN(numericWeight) || !role) {
    return res.status(400).json({ error: 'Thiếu thông tin bắt buộc' });
  }

  const allowedRoles = ['member', 'staff', 'manager'];
  if (!allowedRoles.includes(role)) {
    return res.status(400).json({ error: 'Vai trò không hợp lệ' });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ error: 'Email không hợp lệ' });
  }

  const domain = email.split('@')[1].toLowerCase();
  if (disposableDomains.includes(domain)) {
    return res.status(400).json({ error: 'Email tạm thời không được chấp nhận' });
  }
  const trustedDomains = ['fpt.edu.vn'];

  if (!trustedDomains.includes(domain) && !(await isEmailDomainValid(email))) {
    return res.status(400).json({ error: 'Domain email không tồn tại hoặc không hỗ trợ nhận email' });
  }

  if (!(await isEmailDomainValid(email))) {
    return res.status(400).json({ error: 'Domain email không tồn tại hoặc không hỗ trợ nhận email' });
  }

  try {
    const [accCheck] = await db.promise().query(
      `SELECT * FROM accounts WHERE email = ? OR user_id = ?`, [email, cccd]
    );
    if (accCheck.length > 0) {
      return res.status(400).json({ error: 'Email hoặc CCCD đã được sử dụng' });
    }

    const birth_date = toSQLDate(dob);
    const last_donation = last_donation_date ? toSQLDate(last_donation_date) : null;
    const now = new Date().toISOString().split('T')[0];

    if (last_donation && last_donation > now) {
      return res.status(400).json({ error: 'Ngày hiến máu không hợp lệ' });
    }

    const ready_date = last_donation
      ? new Date(new Date(last_donation).getTime() + 84 * 86400000).toISOString().split('T')[0]
      : null;

    if (numericWeight < 30 || numericWeight > 200) {
      return res.status(400).json({ error: 'Cân nặng không hợp lệ' });
    }

    const is_verified = role === 'member' ? 1 : 0;

    const userData = {
      user_id: cccd,
      full_name: name,
      birth_date,
      gender,
      email,
      password,
      blood_group_id: blood_group_id && blood_group_id !== '0' ? Number(blood_group_id) : null,
      health_status: health_status ?? null,
      last_donation_date: last_donation,
      ready_to_donate_date: ready_date,
      weight: numericWeight,
      role,
      is_verified
    };

    const dataToStore = JSON.stringify(userData);
    const otp = Math.floor(100000 + Math.random() * 900000);

    const [existing] = await db.promise().query(
      `SELECT * FROM otps WHERE email = ?`, [email]
    );

    if (existing.length > 0) {
      await db.promise().query(
        `UPDATE otps SET otp_code = ?, data = ?, created_at = NOW() WHERE email = ?`,
        [otp, dataToStore, email]
      );
    } else {
      await db.promise().query(
        `INSERT INTO otps (email, otp_code, data, created_at) VALUES (?, ?, ?, NOW())`,
        [email, otp, dataToStore]
      );
    }

    await sendOTP(email, otp);
    return res.json({ success: true, message: 'Vui lòng kiểm tra email để xác thực OTP.' });

  } catch (err) {
    console.error('Lỗi đăng ký:', err);
    return res.status(500).json({ error: 'Lỗi máy chủ' });
  }
};

exports.verifyOTP = async (req, res) => {
  const { email, otp } = req.body;

  try {
    const [results] = await db.promise().query(
      `SELECT * FROM otps WHERE email = ? AND otp_code = ? AND created_at >= NOW() - INTERVAL 5 MINUTE`,
      [email, otp]
    );

    if (results.length === 0) {
      return res.status(400).json({ error: 'OTP không đúng hoặc đã hết hạn' });
    }

    let storedData = results[0].data;
    if (typeof storedData === 'string') {
      try {
        storedData = JSON.parse(storedData);
      } catch (parseErr) {
        console.error('❌ Lỗi khi parse JSON từ cột data:', parseErr.message);
        return res.status(500).json({ error: 'Dữ liệu OTP bị lỗi, không thể xác thực.' });
      }
    }

    const {
      user_id, full_name, birth_date, gender, email: userEmail,
      blood_group_id, password, role, health_status,
      last_donation_date, ready_to_donate_date, weight
    } = storedData;

    const isVerified = role === 'member' ? 1 : 0;

    const columns = [
      'user_id', 'full_name', 'birth_date', 'gender', 'email',
      ...(blood_group_id !== null ? ['blood_group_id'] : []),
      'password', 'role', 'health_status',
      'last_donation_date', 'ready_to_donate_date', 'weight',
      'created_at', 'updated_at', 'is_verified'
    ];

    const values = [
      user_id, full_name, birth_date, gender, userEmail,
      ...(blood_group_id !== null ? [blood_group_id] : []),
      password, role, health_status,
      last_donation_date, ready_to_donate_date, weight,
      new Date(), new Date(), isVerified
    ];

    const placeholders = columns.map(() => '?').join(', ');
    const insertSql = `INSERT INTO accounts (${columns.join(', ')}) VALUES (${placeholders})`;

    await db.promise().query(insertSql, values);
    await db.promise().query(`DELETE FROM otps WHERE email = ?`, [email]);

    if (role === 'member') {
      return res.json({ success: true, message: 'Xác thực thành công, tài khoản đã được tạo.' });
    } else {
      return res.json({
        success: true,
        message: 'Yêu cầu đăng ký tài khoản vai trò "Nhân Viên" và "Quản Lý" cần phải được duyệt bởi Admin, vui lòng chờ thông báo yêu cầu qua Gmail được dùng cho tài khoản đăng ký !'
      });
    }

  } catch (err) {
    console.error('Lỗi xác thực OTP:', err.message);
    return res.status(500).json({ error: 'Lỗi máy chủ khi xác thực' });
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
