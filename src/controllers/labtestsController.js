const db = require('../../config/db');

// Hàm kiểm tra xét nghiệm có "không đạt"
const isFail = (value) => {
  return ["Dương tính", "Phát hiện", "Positive"].includes(value);
};

// 1. Thêm kết quả xét nghiệm 
  exports.addLabTest = (req, res) => {
    const {
      user_id, 
      test_date = new Date().toISOString().slice(0,10),
      notes,
      blood_group,
      hiv_result, hbv_result, hcv_result, syphilis_result,
      malaria_result,
      hemoglobin, hematocrit,
      nat_result
    } = req.body;

    let status_result_blood = 1;
    if (
      isFail(hiv_result) ||
      isFail(hbv_result) ||
      isFail(hcv_result) ||
      isFail(syphilis_result) ||
      isFail(malaria_result) ||
      isFail(nat_result) ||
      hemoglobin < 12.5 ||
      hematocrit < 38
    ) {
      status_result_blood = 0;
    }

    // Lấy blood_group_id từ bảng bloodgroups
    const getBloodGroupSql = `
      SELECT blood_group_id
      FROM bloodgroups
      WHERE CONCAT(group_name, rh_factor) = ? LIMIT 1
    `;
    db.query(getBloodGroupSql, [blood_group], (bgErr, bgResults) => {
      if (bgErr) return res.status(500).json({ error: bgErr.message });
      if (bgResults.length === 0) {
        return res.status(404).json({ error: 'Blood group not found' });
      }

      const blood_group_id = bgResults[0].blood_group_id;

      // Lấy thông tin account
      const getUserSql = `
        SELECT user_id, blood_group_id
        FROM accounts
        WHERE user_id = ?
        LIMIT 1
      `;
      db.query(getUserSql, [user_id], (userErr, userResults) => {
        if (userErr) return res.status(500).json({ error: userErr.message });
        if (userResults.length === 0) {
          return res.status(404).json({ error: 'User ID not found' });
        }

        const accountBloodGroupId = userResults[0].blood_group_id;

        if (accountBloodGroupId !== blood_group_id) {
          const updateSql = `
            UPDATE accounts
            SET blood_group_id = ?
            WHERE user_id = ?
          `;
          db.query(updateSql, [blood_group_id, user_id], (updateErr) => {
            if (updateErr) return res.status(500).json({ error: updateErr.message });
            console.log(`Updated blood_group_id in account for user ${user_id}`);
          });
        }

        // Lấy registration_event_id từ event_registrations
        const getRegisEventSql = `
          SELECT registration_event_id, event_id
          FROM event_registrations
          WHERE donor_id = ? AND checkin_status = 1 AND registration_status = 1
          ORDER BY created_at DESC
          LIMIT 1
        `;
        db.query(getRegisEventSql, [user_id], (regErr, regResults) => {
          if (regErr) return res.status(500).json({ error: regErr.message });

          if (regResults.length === 0) {
            return res.status(400).json({ error: 'No registration found for this user' });
          }

          const registration_event_id = regResults[0].registration_event_id;
          const event_id = regResults[0].event_id;

          // Lấy ngày diễn ra sự kiện
          const getEventDateSql = `
            SELECT donation_date
            FROM donationevents
            WHERE event_id = ?
            LIMIT 1
          `;
          db.query(getEventDateSql, [event_id], (eventErr, eventResults) => {
            if (eventErr) return res.status(500).json({ error: eventErr.message });
            if (eventResults.length === 0) {
              return res.status(404).json({ error: 'Donation event not found' });
            }

            const donationDate = new Date(eventResults[0].donation_date);
            const inputTestDate = new Date(test_date);

            const diffInDays = Math.floor((inputTestDate - donationDate) / (1000 * 60 * 60 * 24));

            if (diffInDays < 0 || diffInDays > 1) {
              return res.status(400).json({ error: 'Test date must be the same day or one day after the event date' });
            }

            // Ngày hợp lệ → thêm labtest
            const sql = `
              INSERT INTO labtests (
                user_id, test_date, notes, registration_event_id,
                blood_group_id, hiv_result, hbv_result, hcv_result, syphilis_result,
                malaria_result, hemoglobin, hematocrit, nat_result,
                created_at, status_result_blood
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), ?)
            `;

            const values = [
              user_id, test_date, notes, registration_event_id,
              blood_group_id, hiv_result, hbv_result, hcv_result, syphilis_result,
              malaria_result, hemoglobin, hematocrit, nat_result,
              status_result_blood
            ];

            db.query(sql, values, (err, result) => {
              if (err) return res.status(500).json({ error: err.message });
              res.json({
                message: 'Lab test added successfully',
                lab_test_id: result.insertId,
                status_result_blood,
                user_id,
                registration_event_id,
                blood_group_id
              });
            });
          });
        });
      });
    });
  };


// 2. Tìm kiếm theo user_id, tên người dùng, tên sự kiện
exports.getLabTestsByUser = (req, res) => {
  const keyword = req.params.user_id;

  const sql = `
  SELECT lt.*, a.full_name, de.event_name, er.units_collected, bg.group_name, bg.rh_factor
  FROM labtests lt
  JOIN accounts a ON lt.user_id = a.user_id
  LEFT JOIN event_registrations er ON lt.user_id = er.donor_id
  LEFT JOIN donationevents de ON er.event_id = de.event_id
  LEFT JOIN bloodgroups bg ON lt.blood_group_id = bg.blood_group_id
  WHERE (a.user_id = ? OR a.full_name LIKE ? OR de.event_name LIKE ?)
    AND er.checkin_status = 1
  ORDER BY lt.test_date DESC
  `;

  db.query(sql, [keyword, `%${keyword}%`, `%${keyword}%`], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
};

// 3. Cập nhật kết quả xét nghiệm
exports.updateLabTest = (req, res) => {
  const lab_test_id = req.params.lab_test_id;
  const {
    user_id,
    notes,
    blood_group,
    hiv_result, hbv_result, hcv_result, syphilis_result,
    malaria_result,
    hemoglobin, hematocrit,
    nat_result
  } = req.body;

  // Kiểm tra lab_test_id có tồn tại và lấy test_date
  const checkSql = 'SELECT lab_test_id, test_date FROM labtests WHERE lab_test_id = ?';
  db.query(checkSql, [lab_test_id], (checkErr, checkRes) => {
    if (checkErr) return res.status(500).json({ error: checkErr.message });
    if (checkRes.length === 0) {
      return res.status(404).json({ error: 'Lab test ID not found' });
    }

    // So sánh ngày và giờ
    const labTest = checkRes[0];
    const testDate = new Date(labTest.test_date);
    const now = new Date();

    if (
      testDate.getFullYear() !== now.getFullYear() ||
      testDate.getMonth() !== now.getMonth() ||
      testDate.getDate() !== now.getDate()
    ) {
      return res.status(403).json({ error: 'Lab test can only be updated on the test date' });
    }

    if (now.getHours() >= 17) {
      return res.status(403).json({ error: 'Cannot update lab test after 5 PM' });
    }

    // Tính trạng thái pass/fail
    let status_result_blood = 1;
    if (
      isFail(hiv_result) ||
      isFail(hbv_result) ||
      isFail(hcv_result) ||
      isFail(syphilis_result) ||
      isFail(malaria_result) ||
      isFail(nat_result) ||
      hemoglobin < 12.5 ||
      hematocrit < 38
    ) {
      status_result_blood = 0;
    }

    // Lấy blood_group_id từ tên nhóm máu
    const getBloodGroupSql = `
      SELECT blood_group_id FROM bloodgroups 
      WHERE CONCAT(group_name, rh_factor) = ? LIMIT 1
    `;
    db.query(getBloodGroupSql, [blood_group], (bgErr, bgResults) => {
      if (bgErr) return res.status(500).json({ error: bgErr.message });
      if (bgResults.length === 0) {
        return res.status(404).json({ error: 'Blood group not found' });
      }

      const blood_group_id = bgResults[0].blood_group_id;

      // Kiểm tra blood_group_id trong accounts
      const getUserSql = `
        SELECT user_id, blood_group_id
        FROM accounts
        WHERE user_id = ?
        LIMIT 1
      `;
      db.query(getUserSql, [user_id], (userErr, userResults) => {
        if (userErr) return res.status(500).json({ error: userErr.message });
        if (userResults.length === 0) {
          return res.status(404).json({ error: 'User ID not found' });
        }

        const accountBloodGroupId = userResults[0].blood_group_id;

        if (accountBloodGroupId) {
          if (accountBloodGroupId !== blood_group_id) {
            // Update blood_group_id nếu khác
            const updateAccountSql = `
              UPDATE accounts
              SET blood_group_id = ?
              WHERE user_id = ?
            `;
            db.query(updateAccountSql, [blood_group_id, user_id], (updateErr) => {
              if (updateErr) return res.status(500).json({ error: updateErr.message });
              console.log(`Updated blood_group_id in account for user ${user_id}`);
            });
          }
        } else {
          // Nếu chưa có blood_group_id thì update luôn
          const updateAccountSql = `
            UPDATE accounts
            SET blood_group_id = ?
            WHERE user_id = ?
          `;
          db.query(updateAccountSql, [blood_group_id, user_id], (updateErr) => {
            if (updateErr) return res.status(500).json({ error: updateErr.message });
            console.log(`Updated blood_group_id in account for user ${user_id}`);
          });
        }

        // Lấy registration_event_id từ user_id
        const getRegisEventSql = `
          SELECT registration_event_id
          FROM event_registrations
          WHERE donor_id = ? AND checkin_status = 1 AND registration_status = 1
          ORDER BY created_at DESC
          LIMIT 1
        `;
        db.query(getRegisEventSql, [user_id], (regErr, regResults) => {
          if (regErr) return res.status(500).json({ error: regErr.message });

          const registration_event_id =
            regResults.length > 0
              ? regResults[0].registration_event_id
              : null;

          // Cập nhật lab test (không update test_date)
          const updateSql = `
            UPDATE labtests SET 
              user_id = ?, notes = ?, registration_event_id = ?,
              blood_group_id = ?, hiv_result = ?, hbv_result = ?, hcv_result = ?, syphilis_result = ?,
              malaria_result = ?, hemoglobin = ?, hematocrit = ?, nat_result = ?, status_result_blood = ?
            WHERE lab_test_id = ?
          `;

          const values = [
            user_id, notes, registration_event_id,
            blood_group_id, hiv_result, hbv_result, hcv_result, syphilis_result,
            malaria_result, hemoglobin, hematocrit, nat_result, status_result_blood,
            lab_test_id
          ];

          db.query(updateSql, values, (updateErr, result) => {
            if (updateErr) return res.status(500).json({ error: updateErr.message });
            res.json({
              message: 'Lab test updated successfully',
              lab_test_id,
              status_result_blood,
              user_id,
              registration_event_id,
              blood_group_id
            });
          });
        });
      });
    });
  });
};




// 4. Danh sách xét nghiệm của người dùng đang đăng nhập
exports.getMyLabTests = (req, res) => {
  const user_id = req.user.id;

  const sql = `
    SELECT lt.*, a.full_name, er.units_collected, bg.group_name, bg.rh_factor
    FROM labtests lt
    JOIN accounts a ON lt.user_id = a.user_id
    JOIN event_registrations er ON lt.registration_event_id = er.registration_event_id
    LEFT JOIN bloodgroups bg ON lt.blood_group_id = bg.blood_group_id
    WHERE lt.user_id = ? AND er.checkin_status = 1 AND er.registration_status = 1
    ORDER BY lt.test_date DESC
  `;

  db.query(sql, [user_id], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
};

// 5. Lấy danh sách member theo trạng thái pass/fail kèm số lượng máu
exports.getDonorsByLabTestStatus = (req, res) => {
  const status = req.params.status.toLowerCase();

  if (status !== 'pass' && status !== 'fail') {
    return res.status(400).json({ error: "Invalid status, must be 'pass' or 'fail'" });
  }

  const statusValue = status === 'pass' ? 1 : 0;

  const sql = `
    SELECT 
      lt.lab_test_id,
      bg.group_name, bg.rh_factor,
      lt.test_date,
      lt.status_result_blood,
      a.full_name AS donor_name,
      de.event_name,
      er.units_collected
    FROM labtests lt
    JOIN accounts a ON lt.user_id = a.user_id
    LEFT JOIN event_registrations er ON lt.registration_event_id = er.registration_event_id
    LEFT JOIN donationevents de ON er.event_id = de.event_id
    LEFT JOIN bloodgroups bg ON lt.blood_group_id = bg.blood_group_id
    WHERE lt.status_result_blood = ?
    ORDER BY lt.test_date DESC
  `;

  db.query(sql, [statusValue], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
};

// 6. Lấy blood unit của 1 event theo trạng thái pass/fail kèm số lượng máu
exports.getDonorsByEventAndLabTestStatus = (req, res) => {
  const { event_id, status } = req.params;
  const statusValue = status.toLowerCase() === 'pass' ? 1 : 0;
  if (status !== 'pass' && status !== 'fail') {
    return res.status(400).json({ error: "Invalid status, must be 'pass' or 'fail'" });
  }

  const sql = `
    SELECT 
      lt.lab_test_id,
      bg.group_name, bg.rh_factor,
      lt.test_date,
      lt.status_result_blood,
      a.full_name AS donor_name,
      de.event_name,
      er.units_collected
    FROM labtests lt
    JOIN accounts a ON lt.user_id = a.user_id
    JOIN event_registrations er ON lt.registration_event_id = er.registration_event_id
    JOIN donationevents de ON er.event_id = de.event_id
    LEFT JOIN bloodgroups bg ON lt.blood_group_id = bg.blood_group_id
    WHERE lt.status_result_blood = ? AND de.event_id = ?
    ORDER BY lt.test_date DESC
  `;

  db.query(sql, [statusValue, event_id], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    const total_units = results.reduce((sum, item) => sum + (item.units_collected || 0), 0);

    res.json({
      event_id,
      status,
      total_units,
      blood_units: results
    });
  });
};
// 7. lấy labtest.
exports.getlabtest = (req, res) => {
  db.query('SELECT * FROM labtests ORDER BY created_at DESC', (err, results) => {
    if (err) return res.status(500).json({ error: 'Database error' });
    res.json(results);
  });
};
// 8. lấy danh sách và tổng lượng máu pass của 1 sự kiện khẩn cấp.
exports.getTotalBloodUnitsByUrgentEventAndStatus = (req, res) => {
  const { event_id, status } = req.params;
  const statusValue = status.toLowerCase() === 'pass' ? 1 : 0;
  if (status !== 'pass' && status !== 'fail') {
    return res.status(400).json({ error: "Invalid status, must be 'pass' or 'fail'" });
  }

  const sql = `
    SELECT 
      de.event_id,
      de.event_name,
      SUM(er.units_collected) AS total_units
    FROM donationevents de
    JOIN event_registrations er ON de.event_id = er.event_id
    JOIN labtests lt ON er.registration_event_id = lt.registration_event_id
    WHERE de.is_urgent = 1
      AND lt.status_result_blood = ?
      AND de.event_id = ?
      AND er.checkin_status = 1
      AND er.registration_status = 1
    GROUP BY de.event_id, de.event_name
    ORDER BY de.donation_date DESC
  `;

  db.query(sql, [statusValue, event_id], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });

    if (results.length === 0) {
      return res.status(404).json({ error: "No data found for this urgent event and status." });
    }

    res.json({
      event_id: results[0].event_id,
      event_name: results[0].event_name,
      status,
      total_units: results[0].total_units
    });
  });
};
// 9. Tổng lượng máu + danh sách người hiến CHƯA labtest
exports.getTotalUnlabtestedBloodUnitsByEvent = (req, res) => {
  const { event_id } = req.params;

  const sql = `
    SELECT 
      de.event_id,
      de.event_name,
      a.user_id,
      a.full_name,
      er.units_collected
    FROM donationevents de
    JOIN event_registrations er 
      ON de.event_id = er.event_id
    JOIN accounts a 
      ON er.donor_id = a.user_id
    LEFT JOIN labtests lt 
      ON er.registration_event_id = lt.registration_event_id
    WHERE de.event_id = ?
      AND er.checkin_status = 1
      AND er.registration_status = 1
      AND lt.lab_test_id IS NULL
  `;

  db.query(sql, [event_id], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });

    if (results.length === 0) {
      return res.status(404).json({ error: "No unlabtested blood units found for this event." });
    }

    const total_units = results.reduce((sum, item) => sum + (item.units_collected || 0), 0);
    const donors = results.map(item => ({
      user_id: item.user_id,
      full_name: item.full_name,
      units_collected: item.units_collected
    }));

    res.json({
      event_id: results[0].event_id,
      event_name: results[0].event_name,
      total_units,
      donors
    });
  });
};

// 10. Tổng lượng máu + danh sách người hiến (không cần biết labtest hay chưa)
exports.getTotalBloodUnitsByEvent = (req, res) => {
  const { event_id } = req.params;

  const sql = `
    SELECT 
      de.event_id,
      de.event_name,
      a.user_id,
      a.full_name,
      er.units_collected
    FROM donationevents de
    JOIN event_registrations er 
      ON de.event_id = er.event_id
    JOIN accounts a 
      ON er.donor_id = a.user_id
    WHERE de.event_id = ?
      AND er.checkin_status = 1
      AND er.registration_status = 1
  `;

  db.query(sql, [event_id], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });

    if (results.length === 0) {
      return res.status(404).json({ error: "No blood units found for this event." });
    }

    const total_units = results.reduce((sum, item) => sum + (item.units_collected || 0), 0);
    const donors = results.map(item => ({
      user_id: item.user_id,
      full_name: item.full_name,
      units_collected: item.units_collected
    }));

    res.json({
      event_id: results[0].event_id,
      event_name: results[0].event_name,
      total_units,
      donors
    });
  });
};
