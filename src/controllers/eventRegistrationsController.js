
  const db = require('../../config/db');

  const formatDateOnly = (date) => {
  const d = new Date(date);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};
exports.register = (req, res) => {
  const donor_id = req.user.id;
  const { event_id } = req.body;

  if (!event_id) return res.status(400).json({ error: 'Thiếu event_id' });

  // 1. Lấy thông tin sự kiện
  db.query(
    `SELECT donation_date, registration_deadline, is_urgent FROM donationevents WHERE event_id = ?`,
    [event_id],
    (err, events) => {
      if (err) return res.status(500).json({ error: 'Lỗi DB' });
      if (!events.length) return res.status(404).json({ message: 'Sự kiện không tìm thấy' });

      const evDate = new Date(events[0].donation_date);
      const deadline = events[0].registration_deadline ? new Date(events[0].registration_deadline) : null;
      const isUrgent = events[0].is_urgent; 
      const today = new Date();
      today.setHours(0, 0, 0, 0); // Bỏ giờ để so sánh chính xác ngày

      // Nếu quá hạn đăng ký
    if (deadline && today.toDateString() > deadline.toDateString()) { 
             return res.status(400).json({
          message: `Đã quá hạn đăng ký (hạn chót: ${deadline.toISOString().split('T')[0]})`,
        });
      }

      // 2. Kiểm tra ngày hiến máu gần nhất
      db.query(`SELECT last_donation_date, birth_date, weight FROM accounts WHERE user_id = ?`, [donor_id], (err, accs) => {
        if (err) return res.status(500).json({ error: 'Lỗi DB' });
        if (!accs.length) return res.status(404).json({ message: 'Không tìm thấy tài khoản' });

    const acc = accs[0];
    const errors = [];

      // Kiểm tra cân nặng
  if (acc.weight < 45) {
  errors.push(`Cân nặng phải từ 45kg trở lên để hiến máu (hiện tại: ${acc.weight}kg).`);
 }

// Tính tuổi
const birthDate = new Date(acc.birth_date);
const today = new Date();
let age = today.getFullYear() - birthDate.getFullYear();
const m = today.getMonth() - birthDate.getMonth();
if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
  age--;
}

if (age < 18) {
  errors.push(`Bạn phải đủ 18 tuổi để hiến máu (hiện tại: ${age} tuổi).`);
}

if (errors.length > 0) {
  return res.status(400).json({ message: lỗi });
}

        const lastDonation = accs[0].last_donation_date;
        if (lastDonation) {
          const nextAllowed = new Date(lastDonation);
          nextAllowed.setMonth(nextAllowed.getMonth() + 3);
          if (evDate < nextAllowed) {
            return res.status(400).json({
              message: `Cần ≥3 tháng kể từ lần hiến máu trước (${lastDonation})`,
            });
          }
        }

        // 3. Kiểm tra tổng lượng máu đã thu (nếu is_urgent = 1 thì mới kiểm tra)
        const checkCapacitySQL = `
          SELECT 
            d.max_donor_count,
            d.is_urgent,
            COALESCE(SUM(er.units_collected), 0) AS total_units
          FROM donationevents d
          LEFT JOIN event_registrations er 
            ON d.event_id = er.event_id
            AND er.checkin_status = 1
            AND er.registration_status = 1
            AND er.registration_event_id IN (
              SELECT registration_event_id FROM labtests WHERE status_result_blood = 1
            )
          WHERE d.event_id = ?
          GROUP BY d.max_donor_count, d.is_urgent
        `;

        db.query(checkCapacitySQL, [event_id], (err, result) => {
          if (err) return res.status(500).json({ error: 'DB error khi kiểm tra số lượng máu đã thu' });

          const { max_donor_count, total_units } = result[0];
          if (isUrgent === 1 && total_units >= max_donor_count) {
            return res.status(400).json({
              message: `Sự kiện đã thu đủ lượng máu (${total_units}/${max_donor_count}ml), không thể đăng ký thêm.`,
            });
          }

          // Nếu qua kiểm tra → tiếp tục xử lý đăng ký
          continueRegistering();
        });

        //  Hàm xử lý đăng ký/hủy/đăng ký lại
        function continueRegistering() {
          db.query(
            `SELECT * FROM event_registrations WHERE event_id = ? AND donor_id = ?`,
            [event_id, donor_id],
            (err, regs) => {
              if (err) return res.status(500).json({ error: 'Lỗi DB' });

              if (!regs.length) {
                db.query(
                  `INSERT INTO event_registrations (event_id, donor_id, registration_status, checkin_status, created_at)
                   VALUES (?, ?, 1, 0, NOW())`,
                  [event_id, donor_id],
                  (err) => {
                    if (err) return res.status(500).json({ error: 'lỗi DB' });
                    res.json({ message: 'Đăng ký thành công' });
                  }
                );
              } else {
                const reg = regs[0];
                if (reg.registration_status === 1) {
                  db.query(
                    `UPDATE event_registrations SET registration_status = 2 WHERE registration_event_id = ?`,
                    [reg.registration_event_id],
                    (err) => {
                      if (err) return res.status(500).json({ error: 'Lỗi DB' });
                      res.json({ message: 'Hủy đăng ký thành công' });
                    }
                  );
                } else {
                  db.query(
                    `UPDATE event_registrations SET registration_status = 1, created_at = NOW() WHERE registration_event_id = ?`,
                    [reg.registration_event_id],
                    (err) => {
                      if (err) return res.status(500).json({ error: 'Lỗi DB' });
                      res.json({ message: 'Đăng ký lại thành công' });
                    }
                  );
                }
              }
            }
          );
        }
      });
    }
  );
};


// 2.  xem danh sách đăng ký theo event
exports.listByEvent = (req, res) => {
  const { event_id } = req.params;

  db.query(
    `SELECT r.registration_event_id, r.event_id, r.donor_id, 
          a.full_name, a.email, a.blood_group_id, a.health_status, a.weight, a.gender,
          r.registration_status, r.checkin_status, r.units_collected, r.created_at
   FROM event_registrations r
   JOIN accounts a ON a.user_id = r.donor_id
   WHERE r.event_id = ?
   ORDER BY r.created_at DESC`,
  [event_id],
  (err, rows) => {
    if (err) {
      console.error(' Lỗi khi lấy danh sách đăng ký:', err);
      return res.status(500).json({ error: 'Lỗi DB' });
    }
    const formatted = rows.map(r => ({
      ...r,
      created_at: formatDateOnly(r.created_at)
    }));

    res.json(formatted);
  }
);
};

// 3. cập nhật đăng ký
exports.updateRegistration = (req, res) => {
  const { registration_event_id } = req.params;
  const { checkin_status, units_collected, registration_status } = req.body;

  const selectSQL = `
    SELECT er.checkin_status, er.units_collected, er.registration_status,
           er.event_id, er.donor_id, e.donation_date
    FROM event_registrations er
    JOIN donationevents e ON er.event_id = e.event_id
    WHERE er.registration_event_id = ?
  `;

  db.query(selectSQL, [registration_event_id], (err, results) => {
    if (err) {
      console.error('Lỗi khi truy vấn bản ghi:', err);
      return res.status(500).json({ error: 'Lỗi DB' });
    }

    if (!results.length) {
      return res.status(404).json({ message: 'Không tìm thấy bản ghi' });
    }

    const old = results[0];
    const changedFields = {};
    const eventDate = new Date(old.donation_date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Không cho phép check-in nếu chưa đến ngày sự kiện
    if (checkin_status === 1 && today < eventDate) {
      return res.status(400).json({
        message: `Chỉ được check-in vào ngày tổ chức hoặc sau đó (ngày hiến máu: ${eventDate.toISOString().split('T')[0]})`,
      });
    }

    const finalCheckin = typeof checkin_status === 'number' ? checkin_status : old.checkin_status;

    if (typeof checkin_status === 'number' && checkin_status !== old.checkin_status) {
      changedFields.checkin_status = checkin_status ? 'Đã checkin' : 'Chưa checkin';
    }

    if (typeof registration_status === 'number' && registration_status !== old.registration_status) {
      changedFields.registration_status =
        registration_status === 0
          ? 'Chưa đăng ký'
          : registration_status === 1
          ? 'Đã đăng ký'
          : 'Hủy đăng ký';
    }

    if (typeof units_collected === 'number' && units_collected !== old.units_collected) {
      if (finalCheckin !== 1) {
        return res.status(400).json({
          message: 'Chỉ được cập nhật lượng máu sau khi đã check-in',
        });
      }
      if (units_collected > 500 || units_collected < 250) {
        return res.status(400).json({
          message: 'Lượng máu phải nằm trong khoảng từ 250 đến 500ml.',
        });
      }

      changedFields.units_collected = `${units_collected}ml`;
    }

    if (Object.keys(changedFields).length === 0) {
      return res.status(400).json({ message: 'Thông tin không thay đổi, không cập nhật' });
    }

    const updateSQL = `
      UPDATE event_registrations
      SET checkin_status = ?, units_collected = ?, registration_status = ?
      WHERE registration_event_id = ?
    `;

    db.query(
      updateSQL,
      [
        typeof checkin_status === 'number' ? checkin_status : old.checkin_status,
        typeof units_collected === 'number' ? units_collected : old.units_collected,
        typeof registration_status === 'number' ? registration_status : old.registration_status,
        registration_event_id,
      ],
      (err) => {
        if (err) {
          console.error('Lỗi khi cập nhật đăng ký:', err);
          return res.status(500).json({ error: 'Lỗi DB' });
        }

        // Nếu check-in thành công → Cập nhật last_donation_date + ready_to_donate_date
        if (finalCheckin === 1) {
          const MS_PER_DAY = 86400000;
          const DAYS_TO_NEXT_DONATION = 84;

          const donationDate = new Date(old.donation_date);
          const readyToDonateDate = new Date(
            donationDate.getTime() + DAYS_TO_NEXT_DONATION * MS_PER_DAY
          );
          const readyToDonateStr = readyToDonateDate.toISOString().split('T')[0];

          const updateAccountSQL = `
            UPDATE accounts
            SET last_donation_date = ?, ready_to_donate_date = ?
            WHERE user_id = ?
          `;

          db.query(
            updateAccountSQL,
            [old.donation_date, readyToDonateStr, old.donor_id],
            (err) => {
              if (err) {
                console.error('Lỗi khi cập nhật last_donation_date và ready_to_donate_date:', err);
                return res.status(500).json({ error: 'Lỗi DB' });
              }

              return res.json({
                message:
                  'Cập nhật thành công & cập nhật ngày hiến máu gần nhất và ngày có thể hiến máu tiếp theo',
                changed_fields: changedFields,
                ready_to_donate_date: readyToDonateStr,
              });
            }
          );
        } else {
          res.json({
            message: 'Cập nhật thành công',
            changed_fields: changedFields,
          });
        }
      }
    );
  });
};


// 4. Member xem các sự kiện mình đã đăng ký
exports.listMyRegistrations = (req, res) => {
  const donor_id = req.user.id;

  const sql = `
  SELECT 
    er.registration_event_id,
    er.event_id,
    e.event_name,
    e.donation_date,
    -- e.notes AS event_notes, ⬅ LOẠI BỎ hoặc đổi thành cột có tồn tại
    er.registration_status,
    er.checkin_status,
    er.units_collected
  FROM event_registrations er
  JOIN donationevents e ON er.event_id = e.event_id
  WHERE er.donor_id = ?
  ORDER BY e.donation_date DESC
`;


  db.query(sql, [donor_id], (err, rows) => {
    if (err) {
      console.error(' Lỗi khi lấy đăng ký cá nhân:', err);
      return res.status(500).json({ error: 'Lỗi DB' });
    }

    const formattedRows = rows.map(r => ({
      ...r,
      donation_date: formatDateOnly(r.donation_date)
    }));

    res.json(formattedRows);
  });
};
// 5. Tính tổng lượng máu đã thu trong một sự kiện (tạm tính, không lưu DB)
exports.getTotalUnitsByEvent = (req, res) => {
  const { event_id } = req.params;

  const sql = `
    SELECT SUM(units_collected) AS total_units
    FROM event_registrations
    WHERE event_id = ? AND checkin_status = 1
  `;

  db.query(sql, [event_id], (err, result) => {
    if (err) {
      console.error('Lỗi khi tính tổng units_collected:', err);
      return res.status(500).json({ error: 'Lỗi DB' });
    }

    const total = result[0].total_units || 0; // Nếu null (chưa có ai hiến) thì trả về 0

    res.json({ event_id, total_units_collected: total });
  });
};
// 6. Lấy tất cả đăng ký từ tất cả sự kiện (cho manager/staff)
exports.getAllRegistrations = (req, res) => {
  const sql = `
    SELECT 
      er.registration_event_id,
      er.donor_id,
      a.full_name,
      er.event_id,
      e.event_name,
      e.donation_date,
      er.registration_status,
      er.checkin_status,
      er.units_collected,
      er.created_at
    FROM event_registrations er
    JOIN donationevents e ON er.event_id = e.event_id
    JOIN accounts a ON er.donor_id = a.user_id
    ORDER BY er.created_at DESC
  `;

  db.query(sql, (err, rows) => {
    if (err) {
      console.error('Lỗi khi lấy toàn bộ danh sách đăng ký:', err);
      return res.status(500).json({ error: 'Lỗi DB' });
    }
const formatted = rows.map(r => ({
      ...r,
      donation_date: formatDateOnly(r.donation_date),
      created_at: formatDateOnly(r.created_at)
    }));

    res.json(formatted);
  });
};
// controller
exports.searchByCheckinStatus = (req, res) => {
  const { status } = req.params;

  if (status !== '0' && status !== '1') {
    return res.status(400).json({ message: 'Trạng thái check-in không hợp lệ (chỉ nhận 0 hoặc 1)' });
  }

  const sql = `
    SELECT 
      er.registration_event_id,
      er.donor_id,
      a.full_name,
      er.event_id,
      e.event_name,
      e.donation_date,
      er.registration_status,
      er.checkin_status,
      er.units_collected,
      er.created_at
    FROM event_registrations er
    JOIN donationevents e ON er.event_id = e.event_id
    JOIN accounts a ON er.donor_id = a.user_id
    WHERE er.checkin_status = ?
    ORDER BY er.created_at DESC
  `;

  db.query(sql, [status], (err, rows) => {
    if (err) {
      console.error('Lỗi khi tìm kiếm theo trạng thái check-in:', err);
      return res.status(500).json({ error: 'Lỗi DB' });
    }

    const formatted = rows.map(r => ({
      ...r,
      donation_date: formatDateOnly(r.donation_date),
      created_at: formatDateOnly(r.created_at)
    }));

    res.json(formatted);
  });
};
