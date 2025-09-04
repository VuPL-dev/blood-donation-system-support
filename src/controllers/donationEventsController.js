const db = require('../../config/db');

const formatDateOnly = (date) => {
  const d = new Date(date);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

//sử dụng callback để đính kèm tổng số người đăng ký vào mỗi sự kiện
const attachTotalRegistered = (events, cb) => {
  if (!events.length) return cb(null, events);

  const eventIds = events.map(e => e.event_id);
  const sql = `
    SELECT event_id, COUNT(*) AS total_registered
    FROM event_registrations
    WHERE registration_status = 1 AND event_id IN (?)
    GROUP BY event_id
  `;

  db.query(sql, [eventIds], (err, rows) => {
    if (err) return cb(err);
    const map = {};
    for (const row of rows) {
      map[row.event_id] = row.total_registered;
    }
    for (const event of events) {
      event.total_registered = map[event.event_id] || 0;
    }
    cb(null, events);
  });
};
// sử dụng callback để đính kèm sponsors vào mỗi sự kiện
const attachSponsors = (events, cb) => {
  const sponsorSQL = `
    SELECT ds.event_id, s.sponsor_id, s.name, s.address, s.sponsored_content
    FROM donationevent_sponsors ds
    JOIN sponsors s ON ds.sponsor_id = s.sponsor_id
  `;

  db.query(sponsorSQL, (err, rows) => {
    if (err) return cb(err);
    const map = {};
    for (const s of rows) {
      if (!map[s.event_id]) map[s.event_id] = [];
      map[s.event_id].push({
        sponsor_id: s.sponsor_id,
        name: s.name,
        address: s.address,
        sponsored_content: s.sponsored_content
      });
    }
    for (const event of events) {
      event.sponsors = map[event.event_id] || [];
    }
    cb(null, events);
  });
};


// 1. Lấy tất cả sự kiện
exports.listEvents = (req, res) => {
  
    const eventQuery =
    `SELECT event_id, event_name, donation_date, registration_deadline, end_date, location, image_url, content, is_urgent, max_donor_count, created_at
     FROM donationevents
     ORDER BY donation_date DESC`;

      const sponsorQuery = `
    SELECT ds.event_id, s.sponsor_id, s.name, s.address, s.sponsored_content
    FROM donationevent_sponsors ds
    JOIN sponsors s ON ds.sponsor_id = s.sponsor_id
  `;

    db.query(eventQuery,(error, events) => {
      if (error) {
        console.error('Lỗi truy vấn sự kiện:', error);
        return res.status(500).json({ error: 'Lỗi cơ sở dữ liệu khi lấy danh sách sự kiện' });
      }

      const formattedEvents = events.map(event => ({
        ...event,
        donation_date: formatDateOnly(event.donation_date),
        registration_deadline: formatDateOnly(event.registration_deadline),
        end_date: formatDateOnly(event.end_date),
        created_at: formatDateOnly(event.created_at),
         sponsors: [],
         total_registered: 0 
      }));

   attachSponsors(formattedEvents, (sErr, withSponsors) => {
      if (sErr) return res.status(500).json({ error: 'Sponsor error' });

      attachTotalRegistered(withSponsors, (cErr, final) => {
        if (cErr) return res.status(500).json({ error: 'Count error' });

        res.json(final);
   });  
    });
  });
};

// 2. Lấy chi tiết 1 sự kiện
exports.getEvent = (req, res) => {
  const { id } = req.params;

  const eventQuery = 
    `SELECT event_id, event_name, donation_date, registration_deadline, end_date, location, image_url, content, is_urgent, max_donor_count, created_at
     FROM donationevents
     WHERE event_id = ?`;

  const sponsorQuery = `
    SELECT s.sponsor_id, s.name, s.address, s.sponsored_content
    FROM donationevent_sponsors ds
    JOIN sponsors s ON ds.sponsor_id = s.sponsor_id
    WHERE ds.event_id = ?
  `;

    db.query(eventQuery, [id], (error, events) => {
      if (error) {
        console.error('Lỗi truy vấn chi tiết sự kiện:', error);
        return res.status(500).json({ error: 'Lỗi cơ sở dữ liệu khi lấy sự kiện' });
      }

      if (!events.length) {
        return res.status(404).json({ message: 'Không tìm thấy sự kiện' });
      }

      const event = events[0];
      const formattedEvents =[ {
        ...event,
        donation_date: formatDateOnly(event.donation_date),
        registration_deadline: formatDateOnly(event.registration_deadline),
        end_date: formatDateOnly(event.end_date),
        created_at: formatDateOnly(event.created_at),
          total_registered: 0
    }];
     
  attachSponsors(formattedEvents, (sErr, withSponsors) => {
      if (sErr) return res.status(500).json({ error: 'Lỗi khi lấy sponsors' });

      attachTotalRegistered(withSponsors, (tErr, withTotal) => {
        if (tErr) return res.status(500).json({ error: 'Lỗi khi đếm total_registered' });

        res.json(withTotal[0]); 
      });
    });
  });
};

// 3. Tạo sự kiện
exports.createEvent = (req, res) => {
  let {
    event_name,
    donation_date,
    registration_deadline,
    end_date,
    location,
    content,
    is_urgent,
    max_donor_count,
    blood_group_id
  } = req.body;

  let image_url = null;
  if (req.file) {
    image_url = '/uploads/' + req.file.filename;
  }

  if (!event_name || !donation_date || !registration_deadline || !end_date || !location || !content) {
    return res.status(400).json({ error: 'Thiếu các trường bắt buộc' });
  }

  const currentDate = new Date();
  currentDate.setHours(0, 0, 0, 0);
  const deadlineDate = new Date(new Date(registration_deadline).setHours(0, 0, 0, 0));
  const donationDate = new Date(new Date(donation_date).setHours(0, 0, 0, 0));
  const endDate = new Date(new Date(end_date).setHours(0, 0, 0, 0));
  

  if (deadlineDate < currentDate) {
    return res.status(400).json({ error: 'Hạn đăng ký không được ở quá khứ' });
  }

  const daysDifference = (donationDate - deadlineDate) / (1000 * 60 * 60 * 24);
  if (is_urgent != 1 && daysDifference <= 3) {
    return res.status(400).json({ error: 'Ngày hiến máu phải cách hạn đăng ký ít nhất 3 ngày' });
  }

  if (endDate <= donationDate) {
    return res.status(400).json({ error: 'Ngày kết thúc phải sau ngày hiến máu' });
  }

  is_urgent = parseInt(is_urgent ?? 0);
  if (![0, 1].includes(is_urgent)) {
    return res.status(400).json({ error: 'Trường is_urgent chỉ nhận giá trị 0 hoặc 1' });
  }

  if (is_urgent === 1) {

    if (donationDate < deadlineDate) {
      return res.status(400).json({ error: 'Ngày hiến máu phải sau hạn đăng ký cho sự kiện khẩn' });
    }
    max_donor_count = parseInt(max_donor_count);
    if (isNaN(max_donor_count) || max_donor_count <= 0) {
      return res.status(400).json({ error: 'Cần max_donor_count > 0 cho sự kiện khẩn' });
    }

    blood_group_id = parseInt(blood_group_id);
    if (isNaN(blood_group_id)) {
      return res.status(400).json({ error: 'Thiếu blood_group_id cho sự kiện khẩn' });
    }

    db.query('SELECT * FROM bloodgroups WHERE blood_group_id = ?', [blood_group_id], (error, result) => {
      if (error) return res.status(500).json({ error: 'Lỗi kiểm tra nhóm máu' });
      if (!result.length) return res.status(400).json({ error: 'Nhóm máu không hợp lệ' });

      insertEvent();
    });
  } else {
    max_donor_count = null;
    blood_group_id = null;
    insertEvent();
  }

function insertEvent() {
  db.query(
    `INSERT INTO donationevents (
      event_name, donation_date, registration_deadline, end_date, location, image_url, content,
      is_urgent, max_donor_count, created_at, blood_group_id
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), ?)`,
    [
      event_name,
      donation_date,
      registration_deadline,
      end_date,
      location,
      image_url,
      content,
      is_urgent,
      max_donor_count,
      blood_group_id
    ],
    (error, result) => {
      if (error) {
        console.error('Lỗi khi thêm sự kiện:', error);
        return res.status(500).json({ error: 'Lỗi cơ sở dữ liệu khi tạo sự kiện' });
      }

      const newEventId = result.insertId;
      
  let sponsorIds = req.body.sponsor_ids || [];
try {
  if (typeof sponsorIds === 'string') {
    sponsorIds = JSON.parse(sponsorIds);
  }
} catch (e) {
  return res.status(400).json({ error: 'Trường sponsor_ids phải là mảng hoặc chuỗi JSON hợp lệ' });
}

      if (!Array.isArray(sponsorIds) || sponsorIds.length === 0) {
        // Không có sponsor
        const notification = `Sự kiện hiến máu "${event_name}" sẽ diễn ra vào ngày ${donation_date}. Hãy đăng ký ngay!`;
        return res.status(201).json({
          message: 'Tạo sự kiện thành công',
          notify_all: notification,
          event_id: newEventId
        });
      }

      // Tạo danh sách các cặp (event_id, sponsor_id)
      const sponsorEventPairs = sponsorIds.map(sponsorId => [newEventId, sponsorId]);

      // Thêm vào bảng trung gian donationevent_sponsors
      db.query(
        'INSERT INTO donationevent_sponsors (event_id, sponsor_id) VALUES ?',
        [sponsorEventPairs],
        (err) => {
          if (err) {
            console.error('Lỗi khi thêm sponsor cho sự kiện:', err);
            return res.status(500).json({ error: 'Tạo sự kiện nhưng lỗi khi thêm sponsor' });
          }

          const notification = `Sự kiện hiến máu "${event_name}" sẽ diễn ra vào ngày ${donation_date}. Hãy đăng ký ngay!`;
          res.status(201).json({
            message: 'Tạo sự kiện thành công kèm sponsor',
            notify_all: notification,
            event_id: newEventId
          });
        }
      );
    }
  );
}
};

// 4. Tìm kiếm sự kiện theo tên
exports.searchEventsByName = (req, res) => {
  const { name } = req.query;

  if (!name) {
    return res.status(400).json({ error: 'Thiếu tên sự kiện để tìm kiếm' });
  }

  const keywords = name.trim().split(/\s+/).filter(Boolean);
  if (keywords.length === 0) {
    return res.status(400).json({ error: 'Từ khóa tìm kiếm không hợp lệ' });
  }

  const conditionQuery = keywords.map(() => 'event_name LIKE ?').join(' AND ');
  const values = keywords.map(keyword => `%${keyword}%`);

  const  eventQuery = `
    SELECT event_id, event_name, donation_date, registration_deadline, end_date, location, image_url, content, is_urgent, max_donor_count, created_at
    FROM donationevents
    WHERE event_name IS NOT NULL AND ${conditionQuery}
    ORDER BY donation_date DESC
  `;
  
  const sponsorQuery = `
    SELECT ds.event_id, s.sponsor_id, s.name, s.address, s.sponsored_content
    FROM donationevent_sponsors ds
    JOIN sponsors s ON ds.sponsor_id = s.sponsor_id
  `;

  db.query(eventQuery, values, (error, events) => {
    if (error) {
      console.error('Lỗi tìm kiếm sự kiện:', error);
      return res.status(500).json({ error: 'Lỗi cơ sở dữ liệu khi tìm kiếm sự kiện' });
    }

    if (events.length === 0) {
      return res.json([]);
    }

    const formattedEvents = events.map(event => ({
      ...event,
      donation_date: formatDateOnly(event.donation_date),
      registration_deadline: formatDateOnly(event.registration_deadline),
      end_date: formatDateOnly(event.end_date),
      created_at: formatDateOnly(event.created_at),
      sponsors: []
    }));

    attachSponsors(formattedEvents, (sErr, withSponsors) => {
      if (sErr) return res.status(500).json({ error: 'Lỗi khi lấy sponsors' });

      attachTotalRegistered(withSponsors, (tErr, withTotal) => {
        if (tErr) return res.status(500).json({ error: 'Lỗi khi đếm total_registered' });
        res.json(withTotal); // <-- luôn trả về array!
      });
    });
  });
};
// 5. Cập nhật sự kiện
exports.updateEvent = (req, res) => {
  const sponsor_ids = req.body.sponsor_ids || [];

  const { id } = req.params;
  let {
    event_name,
    donation_date,
    registration_deadline,
    end_date,
    location,
    content,
    is_urgent,
    max_donor_count,
    blood_group_id
  } = req.body;

  let image_url = null;
  if (req.file) {
    image_url = '/uploads/' + req.file.filename;
  }

  db.query('SELECT * FROM donationevents WHERE event_id = ?', [id], (error, result) => {
    if (error) return res.status(500).json({ error: 'Lỗi khi truy vấn sự kiện' });
    if (!result.length) return res.status(404).json({ error: 'Không tìm thấy sự kiện để cập nhật' });

    const oldEvent = result[0];

    event_name = event_name || oldEvent.event_name;
    donation_date = donation_date || oldEvent.donation_date;
    registration_deadline = registration_deadline || oldEvent.registration_deadline;
    end_date = end_date || oldEvent.end_date;
    location = location || oldEvent.location;
    content = content || oldEvent.content;
    image_url = image_url || oldEvent.image_url;
    is_urgent = typeof is_urgent !== 'undefined' ? parseInt(is_urgent) : oldEvent.is_urgent;
    max_donor_count = typeof max_donor_count !== 'undefined' ? parseInt(max_donor_count) : oldEvent.max_donor_count;
    blood_group_id = typeof blood_group_id !== 'undefined' ? parseInt(blood_group_id) : oldEvent.blood_group_id;

    const now = new Date();
    const deadline = new Date(new Date(registration_deadline).setHours(0, 0, 0, 0));
    const donation = new Date(new Date(donation_date).setHours(0, 0, 0, 0));
    const end = new Date(new Date(end_date).setHours(0, 0, 0, 0));
    const msPerDay = 24 * 60 * 60 * 1000;
    const diffDays = Math.floor((donation - deadline) / msPerDay);

    if (deadline < now) {
      return res.status(400).json({ error: 'Hạn đăng ký không được ở quá khứ' });
    }

    if (is_urgent === 0 && diffDays < 3) {
   return res.status(400).json({ error: 'Với sự kiện thường, ngày hiến máu phải cách hạn đăng ký ít nhất 3 ngày' });
  }

   if (diffDays < 0) {
  return res.status(400).json({ error: 'Ngày hiến máu phải sau hạn đăng ký' });
}

    if (end <= donation) {
      return res.status(400).json({ error: 'Ngày kết thúc phải sau ngày hiến máu' });
    }

    if (![0, 1].includes(is_urgent)) {
      return res.status(400).json({ error: 'is_urgent chỉ có thể là 0 hoặc 1' });
    }

    if (is_urgent === 1) {
      if (isNaN(max_donor_count) || max_donor_count <= 0) {
        return res.status(400).json({ error: 'max_donor_count phải lớn hơn 0 cho sự kiện khẩn' });
      }

      if (isNaN(blood_group_id)) {
        return res.status(400).json({ error: 'Cần cung cấp blood_group_id cho sự kiện khẩn' });
      }

      db.query('SELECT * FROM bloodgroups WHERE blood_group_id = ?', [blood_group_id], (error, result) => {
        if (error) return res.status(500).json({ error: 'Lỗi kiểm tra nhóm máu' });
        if (!result.length) return res.status(400).json({ error: 'Nhóm máu không tồn tại' });

        updateEvent();
      });
    } else {
      max_donor_count = null;
      blood_group_id = null;
      updateEvent();
    }

    function updateEvent() {
      db.query(
        `UPDATE donationevents
         SET event_name = ?, donation_date = ?, registration_deadline = ?, end_date = ?, location = ?, image_url = ?, content = ?, is_urgent = ?, max_donor_count = ?, blood_group_id = ?
         WHERE event_id = ?`,
        [
          event_name,
          donation_date,
          registration_deadline,
          end_date,
          location,
          image_url,
          content,
          is_urgent,
          max_donor_count,
          blood_group_id,
          id
        ],
        (error, result) => {
          if (error) {
            console.error('Lỗi khi cập nhật sự kiện:', error);
            return res.status(500).json({ error: 'Lỗi cơ sở dữ liệu khi cập nhật' });
          }

          if (!result.affectedRows) {
            return res.status(404).json({ message: 'Không tìm thấy sự kiện' });
          }

          // ---- Cập nhật sponsor_ids nếu có ----
          if (!Array.isArray(sponsor_ids)) {
            return res.json({ message: 'Cập nhật sự kiện thành công (không có sponsor)' });
          }

          // Xoá sponsor cũ
          db.query('DELETE FROM donationevent_sponsors WHERE event_id = ?', [id], (err) => {
            if (err) {
              console.error('Lỗi khi xóa sponsor cũ:', err);
              return res.status(500).json({ error: 'Đã cập nhật sự kiện, nhưng lỗi khi xóa sponsor' });
            }

            if (sponsor_ids.length === 0) {
              return res.json({ message: 'Cập nhật sự kiện thành công (đã xóa hết sponsor)' });
            }

            const sponsorValues = sponsor_ids.map(sid => [id, sid]);
            db.query(
              'INSERT INTO donationevent_sponsors (event_id, sponsor_id) VALUES ?',
              [sponsorValues],
              (err2) => {
                if (err2) {
                  console.error('Lỗi thêm sponsor mới:', err2);
                  return res.status(500).json({ error: 'Đã cập nhật sự kiện, nhưng lỗi khi thêm sponsor mới' });
                }

                res.json({ message: 'Cập nhật sự kiện và sponsor thành công' });
              }
            );
          });
        }
      );
    }
  });
};
// 6. Xóa sự kiện
exports.deleteEvent = (req, res) => {
  const { id } = req.params;

  db.query(
    `DELETE FROM donationevents WHERE event_id = ?`,
    [id],
    (error, result) => {
      if (error) {
        console.error('Lỗi khi xóa sự kiện:', error);
        return res.status(500).json({ error: 'Lỗi cơ sở dữ liệu khi xóa sự kiện' });
      }

      if (!result.affectedRows) {
        return res.status(404).json({ message: 'Không tìm thấy sự kiện' });
      }

      res.json({ message: 'Xóa sự kiện thành công' });
    }
  );
};
