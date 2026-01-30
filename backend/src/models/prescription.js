const db = require('../config/db');
const {ROLES} = require ('../config/permissions')

// ---------------- Prescription ----------------

// Yeni reçete oluştur
const createPrescription = async (data) => {
  const query = `
    INSERT INTO prescriptions (
      patient_name, patient_id, doctor_name, doctor_id, 
      diagnosis, medications, notes, prescription_date, 
      status, created_by, tenant_id
    )
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
    RETURNING *
  `;
  const values = [
    data.patient_name,
    data.patient_id || null,
    data.doctor_name,
    data.doctor_id || null,
    data.diagnosis || null,
    JSON.stringify(data.medications || []), // İlaçlar JSON array olarak
    data.notes || null,
    data.prescription_date || new Date(),
    data.status || 'active',
    data.created_by || null,
    data.tenant_id
  ];

  const result = await db.query(query, values);
  return result.rows[0];
};

// Tüm reçeteleri getir
const getAllPrescriptions = async (doctor_id = null, tenant_id, userRole) => {
  try {
    let query;
    let params = [];

    const hasFullAccess = [ROLES.MASTER_ADMIN, ROLES.OPTIVA_SUPPORT].includes(userRole);

    if (doctor_id) {
      // Doktor bazlı filtre
      if (hasFullAccess) {
        query = `
          SELECT *
          FROM prescriptions
          WHERE doctor_id = $1
          ORDER BY created_at DESC
        `;
        params = [doctor_id];
      } else {
        query = `
          SELECT *
          FROM prescriptions
          WHERE doctor_id = $1 AND tenant_id = $2
          ORDER BY created_at DESC
        `;
        params = [doctor_id, tenant_id];
      }
    } else {
      // Tüm reçeteler
      if (hasFullAccess) {
        query = `
          SELECT * 
          FROM prescriptions 
          ORDER BY created_at DESC
        `;
      } else {
        query = `
          SELECT * 
          FROM prescriptions 
          WHERE tenant_id = $1
          ORDER BY created_at DESC
        `;
        params = [tenant_id];
      }
    }

    const result = await db.query(query, params);
    return result.rows;
  } catch (error) {
    console.error('Reçeteler sorgusu hatası:', error);
    throw error;
  }
};

// ID'ye göre reçete getir
const getPrescriptionById = async (id, tenant_id, userRole) => {
  const hasFullAccess = [ROLES.MASTER_ADMIN, ROLES.OPTIVA_SUPPORT].includes(userRole);

  let query;
  let params;

  if (hasFullAccess) {
    query = `SELECT * FROM prescriptions WHERE id = $1`;
    params = [id];
  } else {
    query = `SELECT * FROM prescriptions WHERE id = $1 AND tenant_id = $2`;
    params = [id, tenant_id];
  }

  const result = await db.query(query, params);
  return result.rows[0];
};

// Hasta ID'ye göre reçeteleri getir
const getPrescriptionsByPatientId = async (patientId, tenant_id, userRole) => {
  let query = 'SELECT * FROM prescriptions WHERE patient_id = $1';
  const params = [patientId];

  const hasFullAccess = [ROLES.MASTER_ADMIN, ROLES.OPTIVA_SUPPORT].includes(userRole);

  if (!hasFullAccess) {
    query += ' AND tenant_id = $2';
    params.push(tenant_id);
  }

  query += ' ORDER BY prescription_date DESC';
  const result = await db.query(query, params);
  return result.rows;
};

// Reçete güncelle
const updatePrescription = async (id, data, tenant_id, userRole) => {
  const hasFullAccess = [ROLES.MASTER_ADMIN, ROLES.OPTIVA_SUPPORT].includes(userRole);

  let query;
  let values;

  if (hasFullAccess) {
    query = `
      UPDATE prescriptions
      SET patient_name = $1,
          patient_id = $2,
          doctor_name = $3,
          doctor_id = $4,
          diagnosis = $5,
          medications = $6,
          notes = $7,
          prescription_date = $8,
          status = $9,
          updated_at = NOW()
      WHERE id = $10
      RETURNING *
    `;
    values = [
      data.patient_name,
      data.patient_id,
      data.doctor_name,
      data.doctor_id,
      data.diagnosis,
      JSON.stringify(data.medications || []),
      data.notes,
      data.prescription_date,
      data.status,
      id
    ];
  } else {
    query = `
      UPDATE prescriptions
      SET patient_name = $1,
          patient_id = $2,
          doctor_name = $3,
          doctor_id = $4,
          diagnosis = $5,
          medications = $6,
          notes = $7,
          prescription_date = $8,
          status = $9,
          updated_at = NOW()
      WHERE id = $10 AND tenant_id = $11
      RETURNING *
    `;
    values = [
      data.patient_name,
      data.patient_id,
      data.doctor_name,
      data.doctor_id,
      data.diagnosis,
      JSON.stringify(data.medications || []),
      data.notes,
      data.prescription_date,
      data.status,
      id,
      tenant_id
    ];
  }

  const result = await db.query(query, values);
  return result.rows[0];
};

// Reçete sil
const deletePrescription = async (id, tenant_id, userRole) => {
  const hasFullAccess = [ROLES.MASTER_ADMIN, ROLES.OPTIVA_SUPPORT].includes(userRole);

  let query;
  let params;

  if (hasFullAccess) {
    query = `DELETE FROM prescriptions WHERE id = $1 RETURNING id`;
    params = [id];
  } else {
    query = `DELETE FROM prescriptions WHERE id = $1 AND tenant_id = $2 RETURNING id`;
    params = [id, tenant_id];
  }

  const result = await db.query(query, params);
  return result.rows[0];
};

// Doktor listesini getir (dropdown için) - users tablosundan role='doctor' olanlar
const getDoctors = async (tenant_id, userRole) => {
  const hasFullAccess = [ROLES.MASTER_ADMIN, ROLES.OPTIVA_SUPPORT].includes(userRole);

  let query = `
    SELECT id, 
           CONCAT(first_name, ' ', last_name) as full_name,
           email,
           phone_number
    FROM users 
    WHERE role = 'doctor' 
      AND is_active = true
  `;
  const params = [];

  if (!hasFullAccess) {
    query += ` AND tenant_id = $1`;
    params.push(tenant_id);
  }

  query += ` ORDER BY first_name, last_name`;

  const result = await db.query(query, params);
  return result.rows;
};

// Hasta listesini getir (dropdown için) - patients tablosundan
const getPatients = async (tenant_id, userRole) => {
  const hasFullAccess = [ROLES.MASTER_ADMIN, ROLES.OPTIVA_SUPPORT].includes(userRole);

  let query = `
    SELECT id, 
           CONCAT(first_name, ' ', last_name) as full_name,
           protocol_number,
           identity_number,
           phone_number,
           height,
           weight
    FROM patients
  `;
  const params = [];

  if (!hasFullAccess) {
    query += ` WHERE tenant_id = $1`;
    params.push(tenant_id);
  }

  query += ` ORDER BY first_name, last_name`;

  const result = await db.query(query, params);
  return result.rows;
};

// İlaç listesini getir (dropdown için)
const getMedications = async (tenant_id, userRole) => {
  const hasFullAccess = [ROLES.MASTER_ADMIN, ROLES.OPTIVA_SUPPORT].includes(userRole);

  let query = `
    SELECT value, label 
    FROM dropdown_options 
    WHERE category = 'medications'
  `;
  const params = [];

  if (!hasFullAccess) {
    // COALESCE kullanarak tenant_id NULL ise boş string gibi davranmasını sağlıyoruz
    // Böylece hem NULL olanlar hem de kullanıcının kendi tenant_id'si gelir
    query += ` AND (tenant_id = $1 OR tenant_id IS NULL)`;
    params.push(tenant_id);
  }

  query += ` ORDER BY label`;

  const result = await db.query(query, params);
  
  // Terminale çıktı vererek verinin gelip gelmediğini kontrol edin
  console.log(`İlaçlar Sorgulandı (Tenant: ${tenant_id}): ${result.rows.length} adet bulundu.`);
  
  return result.rows;
};


module.exports = {
  createPrescription,
  getAllPrescriptions,
  getPrescriptionById,
  getPrescriptionsByPatientId,
  updatePrescription,
  deletePrescription,
  getDoctors,
  getPatients,
  getMedications
};