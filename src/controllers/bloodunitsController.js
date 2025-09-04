const db = require('../../config/db');

const VALID_COMPONENT_TYPES = ['Red Blood Cells', 'Plasma', 'Platelets', ];

const formatDateOnly = (date) => {
  const d = new Date(date);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};


function getExpiryDate(componentType, collectionDate) {
    const colDate = new Date(collectionDate);
     if (componentType === 'Red Blood Cells') {
      colDate.setDate(colDate.getDate() + 42);
    } else if (componentType === 'Platelets') {
      colDate.setDate(colDate.getDate() + 7);
    } else if (componentType === 'Plasma') {
      colDate.setFullYear(colDate.getFullYear() + 1);
    }
    return colDate.toISOString().slice(0, 10);
  }
// GET valid blood component types
exports.getValidComponentTypes = (req, res) => {
  res.json({ valid_component_types: VALID_COMPONENT_TYPES });
};

// GET all blood units
exports.listBloodUnits = (req, res) => {
  db.query(
    `SELECT blood_unit_id, lab_test_id, donor_id, blood_group_id, component_type, status, collection_date, expiry_date, quantity
     FROM bloodunits
     ORDER BY collection_date DESC`,
    (err, results) => {
      if (err) return res.status(500).json({ error: 'Lỗi cơ sở dữ liệu khi lấy đơn vị máu' });

      const formatted = results.map(unit => ({
        ...unit,
        collection_date: formatDateOnly(unit.collection_date),
        expiry_date: formatDateOnly(unit.expiry_date)
      }));

      res.json(formatted);
    }
  );
};

// GET blood unit by ID
exports.getBloodUnit = (req, res) => {
  const { id } = req.params;
  db.query(
    `SELECT blood_unit_id, lab_test_id, donor_id, blood_group_id, component_type, status, collection_date, expiry_date, quantity
     FROM bloodunits WHERE blood_unit_id = ?`,
    [id],
    (err, results) => {
      if (err) return res.status(500).json({ error: 'Lỗi cơ sở dữ liệu' });
      if (!results.length) return res.status(404).json({ message: 'Không tìm thấy đơn vị máu' });

      const unit = results[0];
      res.json({
        ...unit,
        collection_date: formatDateOnly(unit.collection_date),
        expiry_date: formatDateOnly(unit.expiry_date)
      });
    }
  );
};

// POST create blood unit from lab_test_id
exports.createBloodUnit = (req, res) => {
  const {
    lab_test_id,
    blood_group_id,
    status,
    collection_date,
  } = req.body;

  if (!lab_test_id  || status === undefined || !collection_date ) {
    return res.status(400).json({ error: 'Thiếu các trường bắt buộc' });
  }

  if (![0, 1].includes(Number(status))) {
    return res.status(400).json({ error: 'Trạng thái không hợp lệ. Chỉ chấp nhận 0 hoặc 1' });
  }

  // Hàm tính ngày hết hạn theo loại thành phần
  
  const getLabSql = `
    SELECT 
      lt.lab_test_id, lt.user_id AS donor_id, lt.status_result_blood, lt.blood_group_id AS default_group_id,
      lt.registration_event_id, er.units_collected
    FROM labtests lt
    LEFT JOIN event_registrations er ON lt.registration_event_id = er.registration_event_id
    WHERE lt.lab_test_id = ?
  `;

  db.query(getLabSql, [lab_test_id], (err1, labResult) => {
    if (err1) return res.status(500).json({ error: 'Lỗi truy vấn cơ sở dữ liệu khi tạo đơn vị máu' });
    if (!labResult.length) return res.status(404).json({ error: 'Không tìm thấy đơn vị máu' });

    const lab = labResult[0];
    if (lab.status_result_blood !== 1) {
      return res.status(400).json({ error: 'Phân tích kết quả xét nghiệm chưa đạt yêu cầu' });
    }

    const donor_id = lab.donor_id;
    const group_id_to_use = blood_group_id || lab.default_group_id;

    
    const quantity = lab.units_collected; //  Lấy từ DB thay vì client
    if (!quantity || quantity <= 0) {
      return res.status(400).json({ error: 'Lượng máu thu thập không hợp lệ' }); 
    }

     const checkSql = `SELECT COUNT(*) AS count FROM bloodunits WHERE lab_test_id = ?`;
    db.query(checkSql, [lab_test_id], (err2, result2) => {
      if (err2) return res.status(500).json({ error: 'Lỗi khi kiểm tra các đơn vị hiện có' });

      const count = result2[0].count;
      if (count > 0) {
        return res.status(400).json({ error: 'Các đơn vị máu đã được tạo cho xét nghiệm này' });
      }

      // Chia máu 
      function approxEqual(val, target) {
        return Math.abs(val - target) <= 5;
      }
      let rbcQty, plasmaQty, plateletQty;
      if (approxEqual(quantity, 250)) {
        rbcQty = 135;
        plasmaQty = 110;
        plateletQty = 5;
      } else if (approxEqual(quantity, 350)) {
        rbcQty = 190;
        plasmaQty = 150;
        plateletQty = 10;
      } else if (approxEqual(quantity, 500)) {
        rbcQty = 270;
        plasmaQty = 220;
        plateletQty = 10; 
      } else {
        rbcQty = parseFloat((quantity * 0.545).toFixed(1));
        plasmaQty = parseFloat((quantity * 0.445).toFixed(1));
        plateletQty = parseFloat((quantity * 0.01).toFixed(1));
      }

      const components = [
        { type: 'Red Blood Cells', qty: rbcQty },
        { type: 'Plasma', qty: plasmaQty },
        { type: 'Platelets', qty: plateletQty }
      ];

      const insertSql = `
        INSERT INTO bloodunits (
          lab_test_id, donor_id, blood_group_id, component_type,
          quantity, status, collection_date, expiry_date
        )
        VALUES ?
      `;
      // Tính expiry_date tự động cho từng thành phần
      const values = components.map(c => [
        lab_test_id,
        donor_id,
        group_id_to_use,
        c.type,
        c.qty,
        status,
        collection_date,
        getExpiryDate(c.type, collection_date)
      ]);

      db.query(insertSql, [values], (err3, result3) => {
        if (err3) return res.status(500).json({ error: 'Lỗi khi chèn đơn vị máu' });

        res.status(201).json({
          message: 'Đơn vị máu được tạo thành công',
          lab_test_id,
          donor_id,
          blood_group_id: group_id_to_use,
          total_volume: quantity,
         components: components.map(c => ({
            type: c.type,
            qty: c.qty,
      }))
        });
      });
    });
  });
};

// PUT update blood unit
exports.updateBloodUnit = (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  // Chỉ cho phép cập nhật status
  if (status === undefined) {
    return res.status(400).json({ error: 'Thiếu trường trạng thái' });
  }

  const sql = `
    UPDATE bloodunits
    SET status = ?
    WHERE blood_unit_id = ?
  `;

  db.query(sql, [status, id], (err, result) => {
    if (err) {
      return res.status(500).json({ error: 'Lỗi cơ sở dữ liệu khi cập nhật trạng thái đơn vị máu' });
    }
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Không tìm thấy đơn vị máu' });
    }

    res.json({ message: 'Trạng thái đơn vị máu đã được cập nhật thành công' });
  });
};

// DELETE blood unit
exports.deleteBloodUnit = (req, res) => {
  const { id } = req.params;

  db.query(`DELETE FROM bloodunits WHERE blood_unit_id = ?`, [id], (err, result) => {
    if (err) return res.status(500).json({ error: 'Lỗi khi xóa đơn vị máu' });
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Không tìm thấy đơn vị máu' });
    res.json({ message: 'Đã xóa đơn vị máu thành công' });
  });
};

// GET blood units by blood group
exports.searchBloodUnitsByGroup = (req, res) => {
  const { blood_group_id } = req.query;
  if (!blood_group_id) return res.status(400).json({ error: 'Thiếu blood_group_id trong truy vấn' });

  db.query(
    `SELECT blood_unit_id, lab_test_id, donor_id, blood_group_id, component_type, status, collection_date, expiry_date, quantity
     FROM bloodunits WHERE blood_group_id = ?
     ORDER BY collection_date DESC`,
    [blood_group_id],
    (err, results) => {
      if (err) return res.status(500).json({ error: 'Lỗi khi tìm kiếm đơn vị máu theo nhóm' });

      const formatted = results.map(item => ({
        ...item,
        collection_date: formatDateOnly(item.collection_date),
        expiry_date: formatDateOnly(item.expiry_date)
      }));

      res.json(formatted);
    }
  );
};

// GET by status (pass/fail)
exports.getBloodQuantityByStatus = (req, res) => {
  const statusParam = req.params.status.toLowerCase();
  let statusValue;

  if (statusParam === 'pass') {
    statusValue = 1;
  } else if (statusParam === 'fail') {
    statusValue = 0;
  } else {
    return res.status(400).json({ error: "Trạng thái không hợp lệ, phải là 'đạt' hoặc 'không đạt'" });
  }

  const sql = `
    SELECT 
      bg.group_name,
      bg.rh_factor,
      SUM(bu.quantity) AS total_quantity
    FROM bloodunits bu
    JOIN bloodgroups bg ON bu.blood_group_id = bg.blood_group_id
    WHERE bu.status = ?
    GROUP BY bu.blood_group_id
  `;

  db.query(sql, [statusValue], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ status: statusParam, blood_summary: results });
  });
};
// GET blood units by component type (via query ?component_type=...)
exports.searchBloodUnitsByComponent = (req, res) => {
  const { component_type } = req.params;

  if (!VALID_COMPONENT_TYPES.includes(component_type)) {
    return res.status(400).json({
      error: `component_type không hợp lệ. Phải là một trong: ${VALID_COMPONENT_TYPES.join(', ')}`
    });
  }

  db.query(
    `SELECT blood_unit_id, lab_test_id, donor_id, blood_group_id, component_type, status, collection_date, expiry_date, quantity
     FROM bloodunits
     WHERE component_type = ?
     ORDER BY collection_date DESC`,
    [component_type],
    (err, results) => {
      if (err) return res.status(500).json({ error: 'Lỗi cơ sở dữ liệu khi tìm kiếm theo loại thành phần' });
      if (!results.length) return res.status(404).json({ message: 'Không tìm thấy đơn vị máu nào cho loại thành phần này' });

      const formatted = results.map(item => ({
        ...item,
        collection_date: formatDateOnly(item.collection_date),
        expiry_date: formatDateOnly(item.expiry_date)
      }));

      res.json(formatted);
    }
  );
};
// GET blood units by component_type AND/OR blood_group_id
exports.searchBloodUnits = (req, res) => {
  const { component_type, blood_group_id } = req.query;

  const conditions = [];
  const params = [];

  if (component_type) {
    if (!VALID_COMPONENT_TYPES.includes(component_type)) {
      return res.status(400).json({
        error: `component_type không hợp lệ. Phải là một trong: ${VALID_COMPONENT_TYPES.join(', ')}`
      });
    }
    conditions.push('component_type = ?');
    params.push(component_type);
  }

  if (blood_group_id) {
    conditions.push('blood_group_id = ?');
    params.push(blood_group_id);
  }

  if (conditions.length === 0) {
    return res.status(400).json({ error: 'Phải cung cấp ít nhất một trong các component_type hoặc blood_group_id' });
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  const sql = `
   SELECT blood_unit_id, lab_test_id, donor_id, blood_group_id, component_type, status, collection_date, expiry_date, quantity
     FROM bloodunits
    ${whereClause}
    ORDER BY collection_date DESC
  `;

  db.query(sql, params, (err, results) => {
    if (err) return res.status(500).json({ error: 'Lỗi cơ sở dữ liệu khi tìm kiếm đơn vị máu' });

    const formatted = results.map(item => ({
      ...item,
      collection_date: formatDateOnly(item.collection_date),
      expiry_date: formatDateOnly(item.expiry_date)
    }));

    res.json(formatted);
  });
};
// GET blood units by status (via query ?status=0 or ?status=1)
exports.searchBloodUnitsByStatus = (req, res) => {
  const { status } = req.query;

  const parsedStatus = parseInt(status);
  if (![0, 1].includes(parsedStatus)) {
    return res.status(400).json({ error: "Trạng thái không hợp lệ. Phải là 0 hoặc 1" });
  }

  const sql = `
    SELECT blood_unit_id, lab_test_id, donor_id, blood_group_id, component_type, status, collection_date, expiry_date, quantity
     FROM bloodunits
    WHERE status = ?
    ORDER BY collection_date DESC
  `;

  db.query(sql, [parsedStatus], (err, results) => {
    if (err) return res.status(500).json({ error: 'Lỗi cơ sở dữ liệu khi lọc theo trạng thái' });

    const formatted = results.map(unit => ({
      ...unit,
      collection_date: formatDateOnly(unit.collection_date),
      expiry_date: formatDateOnly(unit.expiry_date)
    }));

    res.json(formatted);
  });
};