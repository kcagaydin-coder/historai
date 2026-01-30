const db = require('../config/db');
const { ROLES } = require('../config/permissions');

// Test Yönetimi - tenant_id NULL (global testler)
const getAllTests = async (userRole, category = null, is_active = true) => {
  try {
    const hasFullAccess = [ROLES.MASTER_ADMIN, ROLES.OPTIVA_SUPPORT].includes(userRole);
    
    let query = hasFullAccess 
      ? 'SELECT *, tenant_id FROM laboratory_tests' 
      : 'SELECT * FROM laboratory_tests';
    
    const params = [];
    let paramIndex = 1;
    let hasWhere = false;

    if (category) {
      query += ' WHERE category = $' + paramIndex;
      params.push(category);
      paramIndex++;
      hasWhere = true;
    }

    if (is_active !== undefined && is_active !== null) {
      query += hasWhere ? ' AND' : ' WHERE';
      query += ` is_active = $${paramIndex}`;
      params.push(is_active);
    }

    query += ' ORDER BY category, name';

    const result = await db.query(query, params);
    return result.rows;
  } catch (error) {
    console.error('Testleri getirme hatası:', error);
    throw error;
  }
};

const getTestById = async (id, userRole) => {
  try {
    const hasFullAccess = [ROLES.MASTER_ADMIN, ROLES.OPTIVA_SUPPORT].includes(userRole);
    
    const query = hasFullAccess
      ? 'SELECT *, tenant_id FROM laboratory_tests WHERE id = $1'
      : 'SELECT * FROM laboratory_tests WHERE id = $1';
    
    const result = await db.query(query, [id]);
    return result.rows[0];
  } catch (error) {
    console.error('Test getirme hatası:', error);
    throw error;
  }
};

const getTestsByCategory = async (category, userRole) => {
  try {
    const hasFullAccess = [ROLES.MASTER_ADMIN, ROLES.OPTIVA_SUPPORT].includes(userRole);
    
    const query = hasFullAccess
      ? 'SELECT *, tenant_id FROM laboratory_tests WHERE category = $1 AND is_active = true ORDER BY name'
      : 'SELECT * FROM laboratory_tests WHERE category = $1 AND is_active = true ORDER BY name';
    
    const result = await db.query(query, [category]);
    return result.rows;
  } catch (error) {
    console.error('Kategori testleri getirme hatası:', error);
    throw error;
  }
};

const createTest = async (testData) => {
  const { name, description, price, preparation_instructions, result_time, category, reference_range } = testData;
  
  try {
    const result = await db.query(
      `INSERT INTO laboratory_tests 
       (tenant_id, name, description, price, preparation_instructions, result_time, category, reference_range) 
       VALUES (NULL, $1, $2, $3, $4, $5, $6, $7) 
       RETURNING *`,
      [name, description, price, preparation_instructions, result_time, category, reference_range]
    );
    
    return result.rows[0];
  } catch (error) {
    console.error('Test oluşturma hatası:', error);
    throw error;
  }
};

const updateTest = async (id, testData, userRole) => {
  const { name, description, price, preparation_instructions, result_time, category, reference_range, is_active } = testData;
  
  try {
    const query = `UPDATE laboratory_tests 
     SET name = $1, description = $2, price = $3, 
         preparation_instructions = $4, result_time = $5, 
         category = $6, reference_range = $7, is_active = $8,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = $9 
     RETURNING *`;
    
    const result = await db.query(query, [name, description, price, preparation_instructions, result_time, category, reference_range, is_active, id]);
    return result.rows[0];
  } catch (error) {
    console.error('Test güncelleme hatası:', error);
    throw error;
  }
};

const deleteTest = async (id, userRole) => {
  try {
    const result = await db.query(
      'UPDATE laboratory_tests SET is_active = false WHERE id = $1 RETURNING *',
      [id]
    );
    return result.rows[0];
  } catch (error) {
    console.error('Test silme hatası:', error);
    throw error;
  }
};

// Laboratuvar İstekleri - tenant_id GEREKLİ
const createRequest = async (tenant_id, requestData) => {
  const { patient_id, doctor_id, test_ids, notes, created_by } = requestData;
  
  try {
    await db.query('BEGIN');

    const requestResult = await db.query(
      `INSERT INTO laboratory_requests 
       (tenant_id, patient_id, doctor_id, notes, created_by, status) 
       VALUES ($1, $2, $3, $4, $5, 'pending') 
       RETURNING *`,
      [tenant_id, patient_id, doctor_id, notes, created_by]
    );

    const request = requestResult.rows[0];

    for (const test_id of test_ids) {
      await db.query(
        `INSERT INTO laboratory_request_details 
         (tenant_id, request_id, test_id, status) 
         VALUES ($1, $2, $3, 'pending')`,
        [tenant_id, request.id, test_id]
      );
    }

    await db.query('COMMIT');
    
    return await getRequestById(tenant_id, request.id, 'admin');
  } catch (error) {
    await db.query('ROLLBACK');
    console.error('İstek oluşturma hatası:', error);
    throw error;
  }
};

const getAllRequests = async (tenant_id, userRole, filters = {}) => {
  try {
    const hasFullAccess = [ROLES.MASTER_ADMIN, ROLES.OPTIVA_SUPPORT].includes(userRole);

    let query = `
      SELECT 
        lr.*,
        p.first_name || ' ' || p.last_name as patient_name,
        p.identity_number as patient_tc,
        u.first_name || ' ' || u.last_name as doctor_name,
        COUNT(lrd.id) as test_count,
        COUNT(CASE WHEN lrd.status = 'completed' THEN 1 END) as completed_count
      FROM laboratory_requests lr
      JOIN patients p ON lr.patient_id = p.id AND lr.tenant_id = p.tenant_id
      JOIN users u ON lr.doctor_id = u.id AND lr.tenant_id = u.tenant_id
      LEFT JOIN laboratory_request_details lrd ON lr.id = lrd.request_id AND lr.tenant_id = lrd.tenant_id
    `;
    
    const params = [];
    let paramIndex = 1;

    if (!hasFullAccess) {
      query += ` WHERE lr.tenant_id = $${paramIndex}`;
      params.push(tenant_id);
      paramIndex++;
    } else {
      query += ' WHERE 1=1';
    }

    if (filters.status) {
      query += ` AND lr.status = $${paramIndex}`;
      params.push(filters.status);
      paramIndex++;
    }

    if (filters.start_date) {
      query += ` AND lr.request_date >= $${paramIndex}`;
      params.push(filters.start_date);
      paramIndex++;
    }

    if (filters.end_date) {
      query += ` AND lr.request_date <= $${paramIndex}`;
      params.push(filters.end_date);
      paramIndex++;
    }

    if (filters.user_role === 'doctor') {
      query += ` AND lr.doctor_id = $${paramIndex}`;
      params.push(filters.user_id);
      paramIndex++;
    }

    query += `
      GROUP BY lr.id, p.first_name, p.last_name, p.identity_number, u.first_name, u.last_name
      ORDER BY lr.request_date DESC
    `;

    const result = await db.query(query, params);
    return result.rows;
  } catch (error) {
    console.error('İstekleri getirme hatası:', error);
    throw error;
  }
};

const getRequestById = async (tenant_id, id, userRole) => {
  try {
    const hasFullAccess = [ROLES.MASTER_ADMIN, ROLES.OPTIVA_SUPPORT].includes(userRole);

    let query = `
      SELECT 
        lr.*,
        p.first_name || ' ' || p.last_name as patient_name,
        p.identity_number as patient_tc,
        p.birth_date as patient_birth_date,
        p.gender as patient_gender,
        u.first_name || ' ' || u.last_name as doctor_name,
        u.email as doctor_email
      FROM laboratory_requests lr
      JOIN patients p ON lr.patient_id = p.id AND lr.tenant_id = p.tenant_id
      JOIN users u ON lr.doctor_id = u.id AND lr.tenant_id = u.tenant_id
    `;

    let params;

    if (hasFullAccess) {
      query += ' WHERE lr.id = $1';
      params = [id];
    } else {
      query += ' WHERE lr.tenant_id = $1 AND lr.id = $2';
      params = [tenant_id, id];
    }

    const result = await db.query(query, params);
    return result.rows[0];
  } catch (error) {
    console.error('İstek getirme hatası:', error);
    throw error;
  }
};

const getRequestsByPatient = async (tenant_id, patient_id, userRole) => {
  try {
    const hasFullAccess = [ROLES.MASTER_ADMIN, ROLES.OPTIVA_SUPPORT].includes(userRole);

    let query = `
      SELECT 
        lr.*,
        u.first_name || ' ' || u.last_name as doctor_name,
        COUNT(lrd.id) as test_count,
        COUNT(CASE WHEN lrd.status = 'completed' THEN 1 END) as completed_count
      FROM laboratory_requests lr
      JOIN users u ON lr.doctor_id = u.id AND lr.tenant_id = u.tenant_id
      LEFT JOIN laboratory_request_details lrd ON lr.id = lrd.request_id AND lr.tenant_id = lrd.tenant_id
      WHERE lr.patient_id = $1
    `;

    const params = [patient_id];

    if (!hasFullAccess) {
      query += ' AND lr.tenant_id = $2';
      params.push(tenant_id);
    }

    query += `
      GROUP BY lr.id, u.first_name, u.last_name
      ORDER BY lr.request_date DESC
    `;

    const result = await db.query(query, params);
    return result.rows;
  } catch (error) {
    console.error('Hasta istekleri getirme hatası:', error);
    throw error;
  }
};

const getRequestsByStatus = async (tenant_id, status, userRole) => {
  try {
    const hasFullAccess = [ROLES.MASTER_ADMIN, ROLES.OPTIVA_SUPPORT].includes(userRole);

    let query = `
      SELECT 
        lr.*,
        p.first_name || ' ' || p.last_name as patient_name,
        p.identity_number as patient_tc,
        u.first_name || ' ' || u.last_name as doctor_name,
        COUNT(lrd.id) as test_count,
        COUNT(CASE WHEN lrd.status = 'completed' THEN 1 END) as completed_count
      FROM laboratory_requests lr
      JOIN patients p ON lr.patient_id = p.id AND lr.tenant_id = p.tenant_id
      JOIN users u ON lr.doctor_id = u.id AND lr.tenant_id = u.tenant_id
      LEFT JOIN laboratory_request_details lrd ON lr.id = lrd.request_id AND lr.tenant_id = lrd.tenant_id
      WHERE lr.status = $1
    `;

    const params = [status];

    if (!hasFullAccess) {
      query += ' AND lr.tenant_id = $2';
      params.push(tenant_id);
    }

    query += `
      GROUP BY lr.id, p.first_name, p.last_name, p.identity_number, u.first_name, u.last_name
      ORDER BY lr.request_date DESC
    `;

    const result = await db.query(query, params);
    return result.rows;
  } catch (error) {
    console.error('Durum istekleri getirme hatası:', error);
    throw error;
  }
};

const updateRequestStatus = async (tenant_id, id, status, user_id, userRole) => {
  try {
    const hasFullAccess = [ROLES.MASTER_ADMIN, ROLES.OPTIVA_SUPPORT].includes(userRole);

    await db.query('BEGIN');

    let query;
    let params;

    if (hasFullAccess) {
      query = `UPDATE laboratory_requests 
       SET status = $1, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $2 
       RETURNING *`;
      params = [status, id];
    } else {
      query = `UPDATE laboratory_requests 
       SET status = $1, updated_at = CURRENT_TIMESTAMP 
       WHERE tenant_id = $2 AND id = $3 
       RETURNING *`;
      params = [status, tenant_id, id];
    }

    const result = await db.query(query, params);

    await db.query(
      `INSERT INTO laboratory_status_history 
       (tenant_id, request_id, status, changed_by, changed_at) 
       VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)`,
      [tenant_id, id, status, user_id]
    ).catch(() => {});

    await db.query('COMMIT');
    return result.rows[0];
  } catch (error) {
    await db.query('ROLLBACK');
    console.error('Durum güncelleme hatası:', error);
    throw error;
  }
};

const deleteRequest = async (tenant_id, id, userRole) => {
  try {
    const hasFullAccess = [ROLES.MASTER_ADMIN, ROLES.OPTIVA_SUPPORT].includes(userRole);

    await db.query('BEGIN');

    if (hasFullAccess) {
      await db.query(
        'DELETE FROM laboratory_request_details WHERE request_id = $1',
        [id]
      );
    } else {
      await db.query(
        'DELETE FROM laboratory_request_details WHERE tenant_id = $1 AND request_id = $2',
        [tenant_id, id]
      );
    }

    let query;
    let params;

    if (hasFullAccess) {
      query = 'DELETE FROM laboratory_requests WHERE id = $1 RETURNING *';
      params = [id];
    } else {
      query = 'DELETE FROM laboratory_requests WHERE tenant_id = $1 AND id = $2 RETURNING *';
      params = [tenant_id, id];
    }

    const result = await db.query(query, params);

    await db.query('COMMIT');
    return result.rows[0];
  } catch (error) {
    await db.query('ROLLBACK');
    console.error('İstek silme hatası:', error);
    throw error;
  }
};

// Test Sonuçları - tenant_id GEREKLİ
const getRequestDetails = async (tenant_id, request_id, userRole) => {
  try {
    const hasFullAccess = [ROLES.MASTER_ADMIN, ROLES.OPTIVA_SUPPORT].includes(userRole);

    let query = `
      SELECT 
        lrd.*,
        lt.name as test_name,
        lt.description as test_description,
        lt.reference_range,
        lt.category
      FROM laboratory_request_details lrd
      JOIN laboratory_tests lt ON lrd.test_id = lt.id
      WHERE lrd.request_id = $1
    `;

    const params = [request_id];

    if (!hasFullAccess) {
      query += ' AND lrd.tenant_id = $2';
      params.push(tenant_id);
    }

    query += ' ORDER BY lt.category, lt.name';

    const result = await db.query(query, params);
    return result.rows;
  } catch (error) {
    console.error('Detayları getirme hatası:', error);
    throw error;
  }
};

const updateTestResult = async (tenant_id, detail_id, resultData, userRole) => {
  const { result_value, result_unit, notes, is_abnormal, updated_by } = resultData;
  
  try {
    const hasFullAccess = [ROLES.MASTER_ADMIN, ROLES.OPTIVA_SUPPORT].includes(userRole);

    let query;
    let values;

    if (hasFullAccess) {
      query = `UPDATE laboratory_request_details 
       SET result_value = $1, 
           result_unit = $2, 
           notes = $3, 
           is_abnormal = $4,
           result_date = CURRENT_TIMESTAMP,
           status = 'completed',
           updated_by = $5
       WHERE id = $6 
       RETURNING *`;
      values = [result_value, result_unit, notes, is_abnormal, updated_by, detail_id];
    } else {
      query = `UPDATE laboratory_request_details 
       SET result_value = $1, 
           result_unit = $2, 
           notes = $3, 
           is_abnormal = $4,
           result_date = CURRENT_TIMESTAMP,
           status = 'completed',
           updated_by = $5
       WHERE tenant_id = $6 AND id = $7 
       RETURNING *`;
      values = [result_value, result_unit, notes, is_abnormal, updated_by, tenant_id, detail_id];
    }

    const result = await db.query(query, values);

    if (result.rows[0]) {
      await checkAndUpdateRequestStatus(tenant_id, result.rows[0].request_id);
    }

    return result.rows[0];
  } catch (error) {
    console.error('Sonuç güncelleme hatası:', error);
    throw error;
  }
};

const approveTestResult = async (tenant_id, detail_id, approved_by, userRole) => {
  try {
    const hasFullAccess = [ROLES.MASTER_ADMIN, ROLES.OPTIVA_SUPPORT].includes(userRole);

    let query;
    let params;

    if (hasFullAccess) {
      query = `UPDATE laboratory_request_details 
       SET approved = true, 
           approved_by = $1, 
           approved_at = CURRENT_TIMESTAMP 
       WHERE id = $2 
       RETURNING *`;
      params = [approved_by, detail_id];
    } else {
      query = `UPDATE laboratory_request_details 
       SET approved = true, 
           approved_by = $1, 
           approved_at = CURRENT_TIMESTAMP 
       WHERE tenant_id = $2 AND id = $3 
       RETURNING *`;
      params = [approved_by, tenant_id, detail_id];
    }

    const result = await db.query(query, params);
    return result.rows[0];
  } catch (error) {
    console.error('Sonuç onaylama hatası:', error);
    throw error;
  }
};

const checkAndUpdateRequestStatus = async (tenant_id, request_id) => {
  try {
    const result = await db.query(
      `SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed
      FROM laboratory_request_details
      WHERE tenant_id = $1 AND request_id = $2`,
      [tenant_id, request_id]
    );

    const { total, completed } = result.rows[0];

    if (parseInt(total) === parseInt(completed)) {
      await db.query(
        `UPDATE laboratory_requests 
         SET status = 'completed' 
         WHERE tenant_id = $1 AND id = $2`,
        [tenant_id, request_id]
      );
    } else if (parseInt(completed) > 0) {
      await db.query(
        `UPDATE laboratory_requests 
         SET status = 'processing' 
         WHERE tenant_id = $1 AND id = $2`,
        [tenant_id, request_id]
      );
    }
  } catch (error) {
    console.error('İstek durumu güncelleme hatası:', error);
    throw error;
  }
};

// Raporlama - tenant_id GEREKLİ
const getPatientReport = async (tenant_id, patient_id, userRole, start_date = null, end_date = null) => {
  try {
    const hasFullAccess = [ROLES.MASTER_ADMIN, ROLES.OPTIVA_SUPPORT].includes(userRole);

    let query = `
      SELECT 
        lr.id as request_id,
        lr.request_date,
        lr.status as request_status,
        lrd.id as detail_id,
        lt.name as test_name,
        lt.category,
        lt.reference_range,
        lrd.result_value,
        lrd.result_unit,
        lrd.is_abnormal,
        lrd.result_date,
        lrd.notes,
        u.first_name || ' ' || u.last_name as doctor_name
      FROM laboratory_requests lr
      JOIN laboratory_request_details lrd ON lr.id = lrd.request_id AND lr.tenant_id = lrd.tenant_id
      JOIN laboratory_tests lt ON lrd.test_id = lt.id
      JOIN users u ON lr.doctor_id = u.id AND lr.tenant_id = u.tenant_id
      WHERE lr.patient_id = $1
    `;

    const params = [patient_id];
    let paramIndex = 2;

    if (!hasFullAccess) {
      query += ` AND lr.tenant_id = $${paramIndex}`;
      params.push(tenant_id);
      paramIndex++;
    }

    if (start_date) {
      query += ` AND lr.request_date >= $${paramIndex}`;
      params.push(start_date);
      paramIndex++;
    }

    if (end_date) {
      query += ` AND lr.request_date <= $${paramIndex}`;
      params.push(end_date);
    }

    query += ' ORDER BY lr.request_date DESC, lt.category, lt.name';

    const result = await db.query(query, params);
    return result.rows;
  } catch (error) {
    console.error('Hasta raporu getirme hatası:', error);
    throw error;
  }
};

const getStatistics = async (tenant_id, userRole, start_date = null, end_date = null) => {
  try {
    const hasFullAccess = [ROLES.MASTER_ADMIN, ROLES.OPTIVA_SUPPORT].includes(userRole);

    let query = `
      SELECT 
        COUNT(DISTINCT lr.id) as total_requests,
        COUNT(lrd.id) as total_tests,
        COUNT(CASE WHEN lr.status = 'completed' THEN 1 END) as completed_requests,
        COUNT(CASE WHEN lr.status = 'pending' THEN 1 END) as pending_requests,
        COUNT(CASE WHEN lr.status = 'processing' THEN 1 END) as processing_requests,
        COUNT(CASE WHEN lrd.is_abnormal = true THEN 1 END) as abnormal_results,
        COUNT(DISTINCT lr.patient_id) as unique_patients
      FROM laboratory_requests lr
      LEFT JOIN laboratory_request_details lrd ON lr.id = lrd.request_id AND lr.tenant_id = lrd.tenant_id
    `;

    const params = [];
    let paramIndex = 1;

    if (!hasFullAccess) {
      query += ` WHERE lr.tenant_id = $${paramIndex}`;
      params.push(tenant_id);
      paramIndex++;
    }

    if (start_date) {
      const hasWhere = query.includes('WHERE');
      query += hasWhere ? ' AND' : ' WHERE';
      query += ` lr.request_date >= $${paramIndex}`;
      params.push(start_date);
      paramIndex++;
    }

    if (end_date) {
      const hasWhere = query.includes('WHERE');
      query += hasWhere ? ' AND' : ' WHERE';
      query += ` lr.request_date <= $${paramIndex}`;
      params.push(end_date);
    }

    const result = await db.query(query, params);
    return result.rows[0];
  } catch (error) {
    console.error('İstatistik getirme hatası:', error);
    throw error;
  }
};

const getReportByDateRange = async (tenant_id, start_date, end_date, userRole) => {
  try {
    const hasFullAccess = [ROLES.MASTER_ADMIN, ROLES.OPTIVA_SUPPORT].includes(userRole);

    let query = `
      SELECT 
        lr.id as request_id,
        lr.request_date,
        lr.status as request_status,
        p.first_name || ' ' || p.last_name as patient_name,
        p.identity_number as patient_tc,
        u.first_name || ' ' || u.last_name as doctor_name,
        lrd.id as detail_id,
        lt.name as test_name,
        lt.category,
        lrd.result_value,
        lrd.result_unit,
        lrd.is_abnormal,
        lrd.result_date
      FROM laboratory_requests lr
      JOIN patients p ON lr.patient_id = p.id AND lr.tenant_id = p.tenant_id
      JOIN users u ON lr.doctor_id = u.id AND lr.tenant_id = u.tenant_id
      JOIN laboratory_request_details lrd ON lr.id = lrd.request_id AND lr.tenant_id = lrd.tenant_id
      JOIN laboratory_tests lt ON lrd.test_id = lt.id
      WHERE lr.request_date >= $1 AND lr.request_date <= $2
    `;

    const params = [start_date, end_date];

    if (!hasFullAccess) {
      query += ' AND lr.tenant_id = $3';
      params.push(tenant_id);
    }

    query += ' ORDER BY lr.request_date DESC, lt.category, lt.name';

    const result = await db.query(query, params);
    return result.rows;
  } catch (error) {
    console.error('Tarih raporu getirme hatası:', error);
    throw error;
  }
};

// Test Birimleri - tenant_id NULL (global birimler)
const getAllUnits = async (userRole, unit_type = null, is_active = true) => {
  try {
    const hasFullAccess = [ROLES.MASTER_ADMIN, ROLES.OPTIVA_SUPPORT].includes(userRole);

    let query = hasFullAccess 
      ? 'SELECT *, tenant_id FROM laboratory_units'
      : 'SELECT * FROM laboratory_units';
    
    const params = [];
    let paramIndex = 1;
    let hasWhere = false;

    if (unit_type) {
      query += ' WHERE unit_type = $' + paramIndex;
      params.push(unit_type);
      paramIndex++;
      hasWhere = true;
    }

    if (is_active !== undefined && is_active !== null) {
      query += hasWhere ? ' AND' : ' WHERE';
      query += ` is_active = $${paramIndex}`;
      params.push(is_active);
    }

    query += ' ORDER BY sort_order, unit_name';

    const result = await db.query(query, params);
    return result.rows;
  } catch (error) {
    console.error('Birimleri getirme hatası:', error);
    throw error;
  }
};

const getUnitById = async (id, userRole) => {
  try {
    const hasFullAccess = [ROLES.MASTER_ADMIN, ROLES.OPTIVA_SUPPORT].includes(userRole);
    
    const query = hasFullAccess
      ? 'SELECT *, tenant_id FROM laboratory_units WHERE id = $1'
      : 'SELECT * FROM laboratory_units WHERE id = $1';
    
    const result = await db.query(query, [id]);
    return result.rows[0];
  } catch (error) {
    console.error('Birim getirme hatası:', error);
    throw error;
  }
};

const getUnitByCode = async (code, userRole) => {
  try {
    const hasFullAccess = [ROLES.MASTER_ADMIN, ROLES.OPTIVA_SUPPORT].includes(userRole);
    
    const query = hasFullAccess
      ? 'SELECT *, tenant_id FROM laboratory_units WHERE unit_code = $1'
      : 'SELECT * FROM laboratory_units WHERE unit_code = $1';
    
    const result = await db.query(query, [code]);
    return result.rows[0];
  } catch (error) {
    console.error('Birim koduna göre getirme hatası:', error);
    throw error;
  }
};

const getUnitsByType = async (type, userRole) => {
  try {
    const hasFullAccess = [ROLES.MASTER_ADMIN, ROLES.OPTIVA_SUPPORT].includes(userRole);
    
    const query = hasFullAccess
      ? 'SELECT *, tenant_id FROM laboratory_units WHERE unit_type = $1 AND is_active = true ORDER BY sort_order, unit_name'
      : 'SELECT * FROM laboratory_units WHERE unit_type = $1 AND is_active = true ORDER BY sort_order, unit_name';
    
    const result = await db.query(query, [type]);
    return result.rows;
  } catch (error) {
    console.error('Tip birimleri getirme hatası:', error);
    throw error;
  }
};

const createUnit = async (unitData) => {
  const { unit_code, unit_name, unit_type, description, sort_order } = unitData;

  try {
    const result = await db.query(
      `INSERT INTO laboratory_units (tenant_id, unit_code, unit_name, unit_type, description, sort_order)
       VALUES (NULL, $1, $2, $3, $4, $5)
       RETURNING *`,
      [unit_code, unit_name, unit_type, description, sort_order]
    );
    return result.rows[0];
  } catch (error) {
    console.error('Birim oluşturma hatası:', error);
    throw error;
  }
};

const updateUnit = async (id, unitData, userRole) => {
  const { unit_code, unit_name, unit_type, description, sort_order, is_active } = unitData;

  try {
    const query = `UPDATE laboratory_units
     SET unit_code = $1,
         unit_name = $2,
         unit_type = $3,
         description = $4,
         sort_order = $5,
         is_active = $6,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = $7
     RETURNING *`;
    
    const result = await db.query(query, [unit_code, unit_name, unit_type, description, sort_order, is_active, id]);
    return result.rows[0];
  } catch (error) {
    console.error('Birim güncelleme hatası:', error);
    throw error;
  }
};

const deleteUnit = async (id, userRole) => {
  try {
    const result = await db.query(
      'DELETE FROM laboratory_units WHERE id = $1 RETURNING *',
      [id]
    );
    return result.rows[0];
  } catch (error) {
    console.error('Birim silme hatası:', error);
    throw error;
  }
};

const getAllowedUnitsForTest = async (test_id, userRole) => {
  try {
    const query = `
      SELECT u.*
      FROM laboratory_test_units tu
      JOIN laboratory_units u ON tu.unit_id = u.id
      WHERE tu.test_id = $1
    `;

    const result = await db.query(query, [test_id]);
    return result.rows;
  } catch (error) {
    console.error('Test birimlerini getirme hatası:', error);
    throw error;
  }
};

const setDefaultUnitForTest = async (test_id, unit_id, userRole) => {
  try {
    const query = `UPDATE laboratory_tests 
     SET default_unit_id = $1, updated_at = CURRENT_TIMESTAMP
     WHERE id = $2
     RETURNING *`;
    
    const result = await db.query(query, [unit_id, test_id]);
    return result.rows[0];
  } catch (error) {
    console.error('Varsayılan birim ayarlama hatası:', error);
    throw error;
  }
};

const setAllowedUnitsForTest = async (test_id, unit_ids, userRole) => {
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    
    await client.query(
      'DELETE FROM laboratory_test_units WHERE test_id = $1',
      [test_id]
    );

    for (const unit_id of unit_ids) {
      await client.query(
        'INSERT INTO laboratory_test_units (tenant_id, test_id, unit_id) VALUES (NULL, $1, $2)',
        [test_id, unit_id]
      );
    }

    await client.query('COMMIT');
    
    const result = await db.query(
      'SELECT * FROM laboratory_tests WHERE id = $1',
      [test_id]
    );
    
    return result.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('İzin verilen birimler ayarlama hatası:', error);
    throw error;
  } finally {
    client.release();
  }
};

const getUnitTypes = async (userRole) => {
  try {
    const query = 'SELECT DISTINCT unit_type FROM laboratory_units ORDER BY unit_type';
    const result = await db.query(query);
    return result.rows;
  } catch (error) {
    console.error('Birim tiplerini getirme hatası:', error);
    throw error;
  }
};

module.exports = {
  getAllTests,
  getTestById,
  getTestsByCategory,
  createTest,
  updateTest,
  deleteTest,
  createRequest,
  getAllRequests,
  getRequestById,
  getRequestsByPatient,
  getRequestsByStatus,
  updateRequestStatus,
  deleteRequest,
  getRequestDetails,
  updateTestResult,
  approveTestResult,
  getPatientReport,
  getStatistics,
  getReportByDateRange,
  getAllUnits,
  getUnitById,
  getUnitByCode,
  getUnitsByType,
  createUnit,
  updateUnit,
  deleteUnit,
  getAllowedUnitsForTest,
  setDefaultUnitForTest,
  setAllowedUnitsForTest,
  getUnitTypes
};