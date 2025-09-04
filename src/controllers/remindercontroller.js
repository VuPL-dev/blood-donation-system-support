// reminderController.js
const db = require('../../config/db');
const { sendMail } = require('../utils/sendMail');


// HÀM gửi nhắc nhở sự kiện trước 1 ngày
const runReminderJob = () => {
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const yyyy = tomorrow.getFullYear();
  const mm = String(tomorrow.getMonth() + 1).padStart(2, '0');
  const dd = String(tomorrow.getDate()).padStart(2, '0');
  const formattedTomorrow = `${yyyy}-${mm}-${dd}`;

  const sql = `
    SELECT a.user_id, a.email, a.full_name, d.event_name, d.donation_date, r.registration_event_id
    FROM event_registrations r
    JOIN accounts a ON a.user_id = r.donor_id
    JOIN donationevents d ON d.event_id = r.event_id
    WHERE r.registration_status = 1 AND d.donation_date = ? AND r.checkin_status = 0
      AND NOT EXISTS (
        SELECT 1 FROM reminders rm
        WHERE rm.user_id = a.user_id AND rm.reminder_date = d.donation_date
      )
  `;

  db.query(sql, [formattedTomorrow], async (err, rows) => {
    if (err) return console.error('Lỗi khi lấy danh sách cần nhắc:', err);
    for (const row of rows) {
      const { user_id, email, full_name, event_name, donation_date } = row;
      const dateStr = new Date(donation_date).toISOString().split('T')[0];

      const subject = 'Nhắc nhở hiến máu';
      const content = `
        <p>Xin chào <b>${full_name}</b>,</p>
        <p>Bạn đã đăng ký hiến máu cho sự kiện: <b>${event_name}</b>.</p>
        <p>Thời gian tổ chức: <b>${dateStr}</b>.</p>
        <p>Hãy chuẩn bị sức khỏe tốt và đến đúng giờ nhé!</p>
        <p>Trân trọng,</p>
        <p>Đội ngũ Dòng Máu Lạc Việt</p>
      `;

      try {
        await sendMail(email, subject, content);

        const insertSQL = `
          INSERT INTO reminders (user_id, message, reminder_date, sent, created_at)
          VALUES (?, ?, ?, 1, NOW())
        `;
        const plainTextMsg = `Nhắc nhở hiến máu vào ${dateStr} tại sự kiện ${event_name}`;
        db.query(insertSQL, [user_id, plainTextMsg, donation_date], (err) => {
          if (err) console.error('Lỗi khi ghi reminder:', err);
        });
      } catch (mailErr) {
        console.error(`Gửi email thất bại đến ${email}:`, mailErr);
      }
    }
  });
};


// HÀM gửi nhắc nhở khi đã có thể hiến máu lại
const sendReadyToDonateReminder = async () => {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  const formattedToday = `${yyyy}-${mm}-${dd}`;

  const sql = `
    SELECT user_id, email, full_name, ready_to_donate_date
    FROM accounts
    WHERE ready_to_donate_date = ? AND role = 'member'
      AND NOT EXISTS (
        SELECT 1 FROM reminders
        WHERE reminders.user_id = accounts.user_id
          AND reminders.reminder_date = accounts.ready_to_donate_date
          AND reminders.message LIKE '%đã có thể hiến máu lại%'
      )
  `;

  db.query(sql, [formattedToday], async (err, rows) => {
    if (err) {
      console.error('Lỗi truy vấn danh sách người đã sẵn sàng hiến máu:', err);
      return;
    }

    for (const row of rows) {
      const { user_id, email, full_name, ready_to_donate_date } = row;

      const subject = 'Bạn đã có thể hiến máu lại!';
      const content = `
        <p>Chào <b>${full_name}</b>,</p>
        <p>Hôm nay là ngày bạn đã sẵn sàng để hiến máu lần tiếp theo.</p>
        <p>Hãy đăng ký tham gia sự kiện hiến máu gần nhất để lan tỏa sự sống!</p>
        <p><i>Dòng Máu Lạc Việt luôn trân trọng tấm lòng của bạn.</i></p>
        <p>Trân trọng,</p>
        <p>Đội ngũ Dòng Máu Lạc Việt</p>
      `;

      try {
        await sendMail(email, subject, content);

        const plainMsg = 'Bạn đã có thể hiến máu lại vào hôm nay, hãy đăng ký tham gia nhé!';
        const insertReminder = `
          INSERT INTO reminders (user_id, message, reminder_date, sent, created_at)
          VALUES (?, ?, ?, 1, NOW())
        `;
        db.query(insertReminder, [user_id, plainMsg, ready_to_donate_date], (err) => {
          if (err) console.error('Lỗi khi ghi reminder:', err);
        });
      } catch (mailErr) {
        console.error(`Gửi email thất bại đến ${email}:`, mailErr);
      }
    }
  });
};


// Lấy lời nhắc theo user_id

exports.getRemindersByUserId = async (req, res) => {
  const { user_id } = req.params;

  if (!user_id) {
    return res.status(400).json({ error: 'Thiếu user_id' });
  }

  try {
    const [rows] = await db.promise().query(
      'SELECT * FROM reminders WHERE user_id = ? ORDER BY reminder_date DESC',
      [user_id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Không có thông báo nào cho tài khoản này' });
    }

    return res.json({ reminders: rows });
  } catch (err) {
    console.error('Lỗi getRemindersByUserId:', err.message);
    return res.status(500).json({ error: 'Lỗi máy chủ' });
  }
};


// Gửi nhắc nhở những người đã đăng kí trước sự kiện

exports.sendManualReminder = async (req, res) => {
  try {
    await runReminderJob();
    res.status(200).json({ message: 'Gửi nhắc nhở sự kiện thành công.' });
  } catch (err) {
    console.error('Lỗi khi gửi nhắc nhở thủ công:', err);
    res.status(500).json({ message: 'Lỗi khi gửi nhắc nhở sự kiện.' });
  }
};

// Gửi nhắc người đã sẵn sàng hiến máu

exports.sendReadyReminder = async (req, res) => {
  try {
    await sendReadyToDonateReminder();
    res.status(200).json({ message: 'Gửi nhắc người sẵn sàng hiến máu thành công.' });
  } catch (err) {
    console.error('Lỗi khi gửi nhắc ready-to-donate:', err);
    res.status(500).json({ message: 'Lỗi khi gửi nhắc ready-to-donate.' });
  }
};
