const db = require('../../config/db');
const { sendMail } = require('../utils/sendMail'); 
// Loại thành phần máu hợp lệ
const VALID_COMPONENTS = ['Plasma', 'Red Blood Cells', 'Platelets', 'Whole Blood'];

// Trạng thái yêu cầu hiến máu
const BLOOD_REQUEST_STATUS = {
  PENDING: 0,     // Đang chờ duyệt
  APPROVED: 1,    // Đã được duyệt
  REJECTED: 2,    // Đã bị từ chối
  RECEIVED: 3,    // Đã nhận máu xong
  FAILED: 4       // Nhận máu thất bại
};

// ========== Notification Helpers ==========
const sendNotificationToUser = (user_id, role, content) => {
  db.query(
    `INSERT INTO reminders (user_id, message, reminder_date, sent, created_at) VALUES (?, ?, CURDATE(), 0, NOW())`,
    [user_id, content],
    err => {
      if (err) console.error('Lỗi gửi reminder:', err.message);
    }
  );
};

const sendNotificationToRoles = (roles, content) => {
  db.query(`SELECT user_id, role FROM accounts WHERE role IN (?)`, [roles], (err, users) => {
    if (err) return console.error('Lỗi lấy danh sách người dùng:', err.message);
    if (!users || users.length === 0) return;

    const values = users.map(u => [u.user_id, content, new Date().toISOString().slice(0, 10), 0, new Date()]);
    db.query(`INSERT INTO reminders (user_id, message, reminder_date, sent, created_at) VALUES ?`, [values], err => {
      if (err) console.error('Lỗi gửi reminder hàng loạt:', err.message);
    });
  });
};

// ================= STAFF ==================

// 1. Tìm kiếm thành viên để tạo yêu cầu (search by CCCD hoặc họ tên)
exports.searchMembersForRequest = (req, res) => {
  const { keyword } = req.query;
  const likeKeyword = `%${keyword || ''}%`;
  const sql = `
    SELECT user_id, full_name, blood_group_id
    FROM accounts
    WHERE role = 'member' AND (full_name LIKE ? OR user_id LIKE ?)
  `;
  db.query(sql, [likeKeyword, likeKeyword], (err, results) => {
    if (err) return res.status(500).json({ error: 'Lỗi truy vấn thành viên' });
    res.json(results);
  });
};

// 2. Lấy thông tin chi tiết member theo CCCD
exports.getMemberByCCCD = (req, res) => {
  const { cccd } = req.params;
  const sql = `SELECT * FROM accounts WHERE user_id = ? AND role = 'member' LIMIT 2`;
  db.query(sql, [cccd], (err, results) => {
    if (err) return res.status(500).json({ error: 'Lỗi truy vấn thành viên' });
    if (results.length === 0) return res.status(404).json({ error: 'Không tìm thấy member' });
    res.json(results[0]);
  });
};

// 3. Cập nhật thông tin sức khỏe khi yêu cầu đã được duyệt
exports.updateHealthStatus = (req, res) => {
  const { id } = req.params;
  const { weight, health_status } = req.body;

  const sqlCheck = `SELECT * FROM bloodrequests WHERE requester_id = ? AND status = ? LIMIT 2`;
  db.query(sqlCheck, [id, BLOOD_REQUEST_STATUS.APPROVED], (err, requestRes) => {
    if (err) return res.status(500).json({ error: 'Lỗi kiểm tra yêu cầu' });
    if (requestRes.length === 0) {
      return res.status(400).json({ error: 'Chỉ cập nhật khi yêu cầu đã được duyệt' });
    }

    const sqlUpdate = `UPDATE accounts SET weight = ?, health_status = ? WHERE user_id = ? AND role = 'member'`;
    db.query(sqlUpdate, [weight, health_status, id], (err) => {
      if (err) return res.status(500).json({ error: 'Lỗi cập nhật sức khỏe' });
      res.json({ message: 'Cập nhật thành công' });
    });
  });
};

// 4. Tạo yêu cầu nhận máu mới

exports.createRequest = (req, res) => {
  const { user_id, blood_group_id, component_type, units_required, note, urgency_level = 1 } = req.body;
  const creater_id = req.user.id;

  // Chỉ cho phép urgency_level là 1 hoặc 2
  if (![1, 2].includes(Number(urgency_level))) {
    return res.status(400).json({ error: 'Chỉ chấp nhận mức độ khẩn cấp 1 (Bình thường) hoặc 2 (Khẩn cấp)' });
  }

  const sql = `
    INSERT INTO bloodrequests 
      (requester_id, blood_group_id, component_type, units_required, notes, urgency_level, status, request_date, creater_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), ?)
  `;

  db.query(
    sql,
    [user_id, blood_group_id, component_type, units_required, note, urgency_level, BLOOD_REQUEST_STATUS.PENDING, creater_id],
    (err, result) => {
      if (err) return res.status(500).json({ error: 'Lỗi tạo yêu cầu', details: err.message });

      res.status(201).json({ message: 'Tạo yêu cầu thành công', request_id: result.insertId });

      // Gửi thông báo nội bộ đến manager
      sendNotificationToRoles(['manager'], `Yêu cầu hiến máu mới từ thành viên ${user_id}`);

      // ===> Gửi email cho chính member
      const sqlUser = `SELECT email, full_name FROM accounts WHERE user_id = ? LIMIT 1`;
      db.query(sqlUser, [user_id], async (err, results) => {
        if (err) return console.error('Lỗi lấy email người dùng:', err.message);
        if (!results.length) return;

        const { email, full_name } = results[0];

        const htmlContent = `
          <p>Chào ${full_name},</p>
          <p>Hệ thống đã ghi nhận một yêu cầu nhận máu mới dành cho bạn:</p>
          <ul>
            <li>Thành phần máu: <strong>${component_type}</strong></li>
            <li>Số lượng: <strong>${units_required}</strong> đơn vị</li>
            <li>Mức độ khẩn cấp: <strong>${urgency_level}</strong></li>
            <li>Ghi chú: ${note || 'Không có'}</li>
          </ul>
          <p>Yêu cầu đang chờ duyệt. Bạn sẽ nhận được thông báo khi có cập nhật.</p>
          <p>Trân trọng,<br/>Dòng Máu Lạc Việt</p>
        `;

        try {
          await sendMail(email, 'Yêu cầu nhận máu mới được tạo', htmlContent);
        } catch (err) {
          console.error('Không gửi được email đến member:', err.message);
        }
      });
    }
  );
};


// 5. Cập nhật yêu cầu nhận máu (staff)
exports.updateRequest = (req, res) => {
  const { id } = req.params;
  const { component_type, units_required, note, urgency_level } = req.body;

  // Chỉ cho phép urgency_level là 1 hoặc 2
  if (urgency_level !== undefined && ![1, 2].includes(Number(urgency_level))) {
    return res.status(400).json({ error: 'Chỉ chấp nhận mức độ khẩn cấp 1 (Bình thường) hoặc 2 (Khẩn cấp)' });
  }

  const sql = `UPDATE bloodrequests SET component_type = ?, units_required = ?, notes = ?${urgency_level !== undefined ? ', urgency_level = ?' : ''} WHERE request_id = ?`;
  const params = urgency_level !== undefined
    ? [component_type, units_required, note, urgency_level, id]
    : [component_type, units_required, note, id];
  db.query(sql, params, (err) => {
    if (err) return res.status(500).json({ error: 'Lỗi cập nhật yêu cầu' });
    res.json({ message: 'Cập nhật thành công' });
  });
};

// 6. Xóa yêu cầu nhận máu (staff)
exports.deleteRequest = (req, res) => {
  const { id } = req.params;
  db.query(`DELETE FROM bloodrequests WHERE request_id = ?`, [id], (err) => {
    if (err) return res.status(500).json({ error: 'Lỗi xóa yêu cầu' });
    res.json({ message: 'Xóa yêu cầu thành công' });
  });
};
// 7. Lấy tất cả yêu cầu máu để duyệt(Staff, Manager)
exports.getAllRequests = (req, res) => {
  const { blood_group_id, component_type, status, urgency_level } = req.query;
  let sql = `
    SELECT 
      r.request_id,
      r.component_type,
      r.status,
      r.units_required,
      r.request_date,
      r.creater_id,
      a.user_id AS requester_id,
      a.full_name AS requester_name,
      a.blood_group_id,
      s.full_name AS staff_name,
      CASE r.status
        WHEN 0 THEN 'Chờ duyệt'
        WHEN 1 THEN 'Đã được duyệt'
        WHEN 2 THEN 'Bị từ chối'
        WHEN 3 THEN 'Đã nhận máu xong'
        WHEN 4 THEN 'Nhận máu thất bại'
        ELSE 'Không rõ'
      END AS status_text,
      CASE r.urgency_level
        WHEN 1 THEN 'Bình thường'
        WHEN 2 THEN 'Khẩn cấp'
        ELSE 'Không rõ'
      END AS urgency_text
    FROM bloodrequests r
    JOIN accounts a ON r.requester_id = a.user_id
    LEFT JOIN accounts s ON r.creater_id = s.user_id
    WHERE 1=1
  `;

  const params = [];

  if (blood_group_id) {
    sql += ' AND r.blood_group_id = ?';
    params.push(blood_group_id);
  }
  if (component_type) {
    sql += ' AND r.component_type = ?';
    params.push(component_type);
  }
  if (status) {
    sql += ' AND r.status = ?';
    params.push(status);
  }
  if (urgency_level) {
    sql += ' AND r.urgency_level = ?';
    params.push(urgency_level);
  }

  sql += ' ORDER BY r.request_date DESC';

  db.query(sql, params, (err, results) => {
    if (err) {
      console.error('Lỗi truy vấn danh sách yêu cầu:', err);
      return res.status(500).json({ error: 'Lỗi truy vấn danh sách yêu cầu' });
    }
    res.json({ requests: results });
  });
};


// 8. Cập nhật trạng thái đã nhận máu
exports.markReceived = (req, res) => {
  const { id } = req.params;
  const sqlGetRequest = `SELECT * FROM bloodrequests WHERE request_id = ?`;

  db.query(sqlGetRequest, [id], (err, rows) => {
    if (err) return res.status(500).json({ error: 'Lỗi kiểm tra yêu cầu' });
    if (rows.length === 0) return res.status(404).json({ error: 'Không tìm thấy yêu cầu' });

    const request = rows[0];
    if (request.status !== BLOOD_REQUEST_STATUS.APPROVED) {
      return res.status(400).json({ error: 'Chỉ cập nhật nếu yêu cầu đã được duyệt' });
    }

    const { blood_group_id, component_type, units_required, requester_id } = request;
    const sqlUpdateBank = `
      UPDATE bloodunits
      SET quantity = quantity - ?
      WHERE blood_group_id = ? AND component_type = ? AND quantity >= ?
    `;

    db.query(sqlUpdateBank, [units_required, blood_group_id, component_type, units_required], (err, result) => {
      if (err) return res.status(500).json({ error: 'Lỗi cập nhật kho máu' });
      if (result.affectedRows === 0) return res.status(400).json({ error: 'Kho máu không đủ' });

      const sqlUpdate = `UPDATE bloodrequests SET status = ? WHERE request_id = ?`;
      db.query(sqlUpdate, [BLOOD_REQUEST_STATUS.RECEIVED, id], (err, result) => {
        if (err) return res.status(500).json({ error: 'Lỗi cập nhật trạng thái' });
        if (result.affectedRows === 0) return res.status(404).json({ error: 'Không tìm thấy yêu cầu để cập nhật' });

        res.json({ message: 'Đã cập nhật trạng thái: ĐÃ NHẬN MÁU' });
        sendNotificationToUser(requester_id, 'member', 'Bạn đã nhận máu thành công');
        sendNotificationToRoles(['manager'], `Yêu cầu máu của ${requester_id} đã được staff hoàn tất`);

        const sqlGetUser = `SELECT email, full_name FROM accounts WHERE user_id = ? LIMIT 1`;
        db.query(sqlGetUser, [requester_id], async (err, userRows) => {
          if (err) return console.error('Lỗi lấy thông tin người dùng:', err.message);
          if (!userRows.length) return;

          const { email, full_name } = userRows[0];
          try {
            await sendMail(email, 'Nhận máu thành công', `
              <p>Chào ${full_name},</p>
              <p>Yêu cầu máu của bạn đã được xử lý và bạn đã nhận máu thành công.</p>
              <p>Xin cảm ơn bạn đã tin tưởng và sử dụng hệ thống của chúng tôi.</p>
              <p>Trân trọng,<br/>Dòng Máu Lạc Việt</p>
            `);
          } catch (mailErr) {
            console.error(`Không gửi được email đến ${email}:`, mailErr.message);
          }
        });
      });
    });
  });
};

// 9. Đánh dấu yêu cầu thất bại
exports.markFailed = (req, res) => {
  const { id } = req.params;
  const { fail_reason } = req.body;

  if (!fail_reason || fail_reason.trim() === '') {
    return res.status(400).json({ error: 'Vui lòng nhập lý do nhận máu thất bại.' });
  }

  const sqlGetRequest = `SELECT * FROM bloodrequests WHERE request_id = ?`;
  db.query(sqlGetRequest, [id], (err, rows) => {
    if (err) return res.status(500).json({ error: 'Lỗi kiểm tra trạng thái' });
    if (rows.length === 0) return res.status(404).json({ error: 'Không tìm thấy yêu cầu' });

    const request = rows[0];
    if (request.status !== BLOOD_REQUEST_STATUS.APPROVED) {
      return res.status(400).json({
        error: 'Chỉ được đánh dấu thất bại nếu yêu cầu đã được duyệt',
        currentStatus: request.status
      });
    }

    const { requester_id, notes } = request;
    const updatedNotes = `${notes || ''}\n[Failed]: ${fail_reason}`.trim();
    const sqlUpdate = `UPDATE bloodrequests SET status = ?, notes = ? WHERE request_id = ?`;

    db.query(sqlUpdate, [BLOOD_REQUEST_STATUS.FAILED, updatedNotes, id], (err, result) => {
      if (err) return res.status(500).json({ error: 'Lỗi cập nhật trạng thái' });
      if (result.affectedRows === 0) return res.status(404).json({ error: 'Không tìm thấy yêu cầu để cập nhật' });

      res.json({ message: 'Đã đánh dấu yêu cầu nhận máu thất bại' });
      sendNotificationToUser(requester_id, 'member', 'Yêu cầu máu của bạn đã thất bại trong quá trình nhận');
      sendNotificationToRoles(['manager'], `Yêu cầu máu của thành viên ${requester_id} đã bị đánh dấu thất bại`);

      const sqlGetUser = `SELECT email, full_name FROM accounts WHERE user_id = ? LIMIT 1`;
      db.query(sqlGetUser, [requester_id], async (err, userRows) => {
        if (err) return console.error('Lỗi lấy thông tin người dùng:', err.message);
        if (!userRows.length) return;

        const { email, full_name } = userRows[0];
        try {
          await sendMail(email, 'Nhận máu thất bại', `
            <p>Chào ${full_name},</p>
            <p>Yêu cầu máu của bạn đã bị đánh dấu là <strong>thất bại</strong>.</p>
            <p><strong>Lý do:</strong> ${fail_reason}</p>
            <p>Vui lòng liên hệ với nhân viên y tế để biết thêm chi tiết.</p>
            <p>Trân trọng,<br/>Dòng Máu Lạc Việt</p>
          `);
        } catch (mailErr) {
          console.error(`Không gửi được email đến ${email}:`, mailErr.message);
        }
      });
    });
  });
};



// ================= MANAGER ==================

// 11. Manager cập nhật trạng thái yêu cầu (duyệt yêu cầu)
exports.updateRequestStatusByManager = (req, res) => {
  const { id } = req.params;
  const { status, reject_reason } = req.body;

  const statusInt = parseInt(status);
  if (![BLOOD_REQUEST_STATUS.APPROVED, BLOOD_REQUEST_STATUS.REJECTED].includes(statusInt)) {
    return res.status(400).json({ error: 'Manager chỉ có thể duyệt hoặc từ chối yêu cầu' });
  }

  // Nếu từ chối thì bắt buộc nhập lý do
  if (statusInt === BLOOD_REQUEST_STATUS.REJECTED && (!reject_reason || reject_reason.trim() === '')) {
    return res.status(400).json({ error: 'Vui lòng nhập lý do từ chối.' });
  }

  // Lấy yêu cầu để kiểm tra
  const sqlGetRequest = `SELECT * FROM bloodrequests WHERE request_id = ?`;
  db.query(sqlGetRequest, [id], (err, requestRows) => {
    if (err) return res.status(500).json({ error: 'Lỗi khi lấy yêu cầu' });
    if (requestRows.length === 0) return res.status(404).json({ error: 'Không tìm thấy yêu cầu' });

    const request = requestRows[0];
    const { blood_group_id, component_type, units_required, requester_id, notes } = request;
    const oldNotes = notes || '';
    const updatedNotes = (statusInt === BLOOD_REQUEST_STATUS.REJECTED)
      ? `${oldNotes}\n[Rejected]: ${reject_reason}`.trim()
      : oldNotes;

    if (statusInt === BLOOD_REQUEST_STATUS.APPROVED) {
      // Kiểm tra kho máu
      const sqlCheckStock = `
        SELECT quantity FROM bloodunits 
        WHERE blood_group_id = ? AND component_type = ?
      `;
      db.query(sqlCheckStock, [blood_group_id, component_type], (err, stockRows) => {
        if (err) return res.status(500).json({ error: 'Lỗi kiểm tra kho máu' });

        const stock = stockRows[0];
        const currentQty = stock?.quantity ?? 0;

        if (currentQty < units_required) {
          return res.status(400).json({
            error: 'Kho máu không đủ',
            suggestion: 'Vui lòng tạo sự kiện hiến máu khẩn cấp hoặc từ chối yêu cầu'
          });
        }

        // Nếu đủ máu thì cập nhật trạng thái
        updateStatusAndNotify();
      });
    } else {
      // Nếu từ chối thì cập nhật luôn
      updateStatusAndNotify();
    }

    // Cập nhật và gửi thông báo
   function updateStatusAndNotify() {
  const sqlUpdate = `UPDATE bloodrequests SET status = ?, notes = ? WHERE request_id = ?`;
  db.query(sqlUpdate, [statusInt, updatedNotes, id], (err, result) => {
    if (err) return res.status(500).json({ error: 'Lỗi cập nhật trạng thái' });
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Không tìm thấy yêu cầu để cập nhật' });

    res.json({ message: 'Cập nhật trạng thái thành công' });
    if ([BLOOD_REQUEST_STATUS.REJECTED].includes(statusInt)) {
      const sqlGetUser = `SELECT email, full_name FROM accounts WHERE user_id = ? LIMIT 1`;
      db.query(sqlGetUser, [requester_id], async (err, userRows) => {
        if (err) return console.error('Lỗi lấy thông tin người dùng:', err.message);
        if (!userRows.length) return;

        const { email, full_name } = userRows[0];
        let subject = '';
        let htmlContent = '';

        if (statusInt === BLOOD_REQUEST_STATUS.REJECTED) {
          subject = 'Yêu cầu máu bị từ chối';
          htmlContent = `
            <p>Chào ${full_name},</p>
            <p>Rất tiếc, yêu cầu máu của bạn đã bị <strong>từ chối</strong>.</p>
            <p><strong>Lý do:</strong> ${reject_reason}</p>
            <p>Nếu cần thêm thông tin, vui lòng liên hệ với nhân viên y tế.</p>
            <p>Trân trọng,<br/>Dòng Máu Lạc Việt</p>
          `;
          

        try {
          await sendMail(email, subject, htmlContent);
        } catch (err) {
          console.error(`Không gửi được email đến ${email}:`, err.message);
        }
      }
      });
    }
  });
}

  });
};




// 12. Manager xem tất cả phản hồi của members
exports.getAllFeedbacks = (req, res) => {
  const sql = `
    SELECT f.*, a.full_name
    FROM feedbacks f
    JOIN accounts a ON f.user_id = a.user_id
  `;
  db.query(sql, (err, rows) => {
    if (err) return res.status(500).json({ error: 'Lỗi truy vấn feedbacks' });
    res.json(rows);
  });
};

// ================= MEMBER ==================

// 13. Lấy các yêu cầu hiến máu của chính member
exports.getMyRequests = (req, res) => {
  const userId = req.user.id;
  db.query(`SELECT *, CASE urgency_level WHEN 1 THEN 'Bình thường' WHEN 2 THEN 'Khẩn cấp' ELSE 'Không rõ' END AS urgency_text FROM bloodrequests WHERE requester_id = ? ORDER BY request_date DESC`, [userId], (err, rows) => {
    if (err) return res.status(500).json({ error: 'Lỗi truy vấn yêu cầu' });
    res.json(rows);
  });
};

// 14. Tìm kiếm các yêu cầu (approved) theo nhóm và component
exports.searchBloodRequests = (req, res) => {
  const { blood_group_id, component_type, status, urgency_level } = req.query;
  let sql = `
    SELECT r.*, a.full_name,
      CASE r.urgency_level
        WHEN 1 THEN 'Bình thường'
        WHEN 2 THEN 'Khẩn cấp'
        ELSE 'Không rõ'
      END AS urgency_text,
      CASE r.status
        WHEN 0 THEN 'Chờ duyệt'
        WHEN 1 THEN 'Đã được duyệt'
        WHEN 2 THEN 'Bị từ chối'
        WHEN 3 THEN 'Đã nhận máu xong'
        WHEN 4 THEN 'Nhận máu thất bại'
        ELSE 'Không rõ'
      END AS status_text
    FROM bloodrequests r
    JOIN accounts a ON r.requester_id = a.user_id
    WHERE 1=1
  `;
  const params = [];

  if (blood_group_id) {
    sql += ' AND r.blood_group_id = ?';
    params.push(blood_group_id);
  }
  if (component_type) {
    sql += ' AND r.component_type = ?';
    params.push(component_type);
  }
  if (status) {
    sql += ' AND r.status = ?';
    params.push(status);
  }
  if (urgency_level) {
    sql += ' AND r.urgency_level = ?';
    params.push(urgency_level);
  }
  sql += ' ORDER BY r.request_date DESC';

  db.query(sql, params, (err, rows) => {
    if (err) return res.status(500).json({ error: 'Lỗi truy vấn yêu cầu' });
    res.json(rows);
  });
};

// 15. Xem tất cả yêu cầu đã được duyệt (mở cho member)
exports.getAllBloodRequests = (req, res) => {
  db.query(`
    SELECT r.*, a.full_name,
      CASE r.urgency_level
        WHEN 1 THEN 'Bình thường'
        WHEN 2 THEN 'Khẩn cấp'
        ELSE 'Không rõ'
      END AS urgency_text
    FROM bloodrequests r
    JOIN accounts a ON r.requester_id = a.user_id
    WHERE r.status = ?
    ORDER BY r.request_date DESC
  `, [BLOOD_REQUEST_STATUS.APPROVED], (err, rows) => {
    if (err) return res.status(500).json({ error: 'Lỗi truy vấn yêu cầu duyệt' });
    res.json(rows);
  });
};

// 16. Member gửi phản hồi cho event
exports.createFeedback = (req, res) => {
  const userId = req.user.id;
  const { content, event_id } = req.body;
  const sql = `INSERT INTO feedbacks (user_id, event_id, content, created_at) VALUES (?, ?, ?, NOW())`;
  db.query(sql, [userId, event_id, content], (err) => {
    if (err) return res.status(500).json({ error: 'Lỗi gửi phản hồi' });
    res.status(201).json({ message: 'Phản hồi đã gửi' });

    sendNotificationToRoles(['manager'], `Phản hồi mới từ thành viên ${userId} cho sự kiện hiến máu`);
  });
};

// 17. Member xem phản hồi của chính mình
exports.getMyFeedbacks = (req, res) => {
  const userId = req.user.id;
  db.query(`SELECT * FROM feedbacks WHERE user_id = ?`, [userId], (err, rows) => {
    if (err) return res.status(500).json({ error: 'Lỗi truy vấn phản hồi cá nhân' });
    res.json(rows);
  });
};

// 18. Cho phép người dùng (member, staff, manager) lấy danh sách thông báo của chính mình
exports.getMyNotifications = (req, res) => {
  const userId = req.user.id;
  db.query(
    `SELECT * FROM reminders WHERE user_id = ? ORDER BY created_at DESC`,
    [userId],
    (err, rows) => {
      if (err) return res.status(500).json({ error: 'Lỗi truy vấn nhắc nhở' });
      res.json(rows);
    }
  );
};

// 19. Thống kê yêu cầu máu theo ngày trong tháng
exports.getRequestStatsByDate = (req, res) => {
  const { month, year } = req.query;
  if (!month || !year) {
    return res.status(400).json({ error: 'Thiếu month hoặc year' });
  }

  const sql = `
    SELECT 
      DATE(request_date) AS date,
      status,
      COUNT(*) AS count
    FROM bloodrequests
    WHERE MONTH(request_date) = ? AND YEAR(request_date) = ?
    GROUP BY DATE(request_date), status
    ORDER BY DATE(request_date)
  `;

  db.query(sql, [month, year], (err, rows) => {
    if (err) return res.status(500).json({ error: 'Lỗi truy vấn thống kê' });

    const group = {};
    for (const row of rows) {
      const dateKey = new Date(row.date).toLocaleDateString('vi-VN');
      if (!group[dateKey]) {
        group[dateKey] = {
          name: dateKey,
          total: 0,
          processed: 0,
          pending: 0,
          rejected: 0,
        };
      }

      group[dateKey].total += row.count;

      // Ánh xạ status về các nhóm
      if (row.status === 1 || row.status === 3) {
        group[dateKey].processed += row.count;
      } else if (row.status === 0) {
        group[dateKey].pending += row.count;
      } else if (row.status === 2 || row.status === 4) {
        group[dateKey].rejected += row.count;
      }
    }

    res.json(Object.values(group));
  });
};
