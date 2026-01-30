const db = require('../config/db');
const QRCode = require('qrcode');

// Anamnez formu oluştur
const createAnamnesis = async (anamnesisData, tenantId) => {
  try {
    const query = `
      INSERT INTO patient_anamnesis (
        tenant_id, patient_id, name, age, gender, general_complaint,
        q1_pain, q2_sensitivity, q3_jaw_pain, q4_inflammation,
        q5_prosthesis_problem, q5_prosthesis_details,
        q6_medication, q6_medication_details,
        q7_chronic_disease, q7_disease_details,
        q8_allergies, q8_allergy_details,
        q9_gastrointestinal, q9_gastrointestinal_details,
        q10_smoking, q10_smoking_amount,
        q11_alcohol, q11_alcohol_details,
        q12_pregnancy_menopause, q12_pregnancy_details,
        q13_family_autoimmune, q13_autoimmune_details,
        q14_cardiovascular, q14_cardiovascular_details,
        q15_immune_system, q15_immune_details,
        status
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28,$29,$30,$31,$32,$33)
      RETURNING id
    `;

    const values = [
      tenantId,
      anamnesisData.patient_id,
      anamnesisData.name,
      anamnesisData.age,
      anamnesisData.gender,
      anamnesisData.general_complaint,
      anamnesisData.q1_pain,
      anamnesisData.q2_sensitivity,
      anamnesisData.q3_jaw_pain,
      anamnesisData.q4_inflammation,
      anamnesisData.q5_prosthesis_problem,
      anamnesisData.q5_prosthesis_details,
      anamnesisData.q6_medication,
      anamnesisData.q6_medication_details,
      anamnesisData.q7_chronic_disease,
      anamnesisData.q7_disease_details,
      anamnesisData.q8_allergies,
      anamnesisData.q8_allergy_details,
      anamnesisData.q9_gastrointestinal,
      anamnesisData.q9_gastrointestinal_details,
      anamnesisData.q10_smoking,
      anamnesisData.q10_smoking_amount,
      anamnesisData.q11_alcohol,
      anamnesisData.q11_alcohol_details,
      anamnesisData.q12_pregnancy_menopause,
      anamnesisData.q12_pregnancy_details,
      anamnesisData.q13_family_autoimmune,
      anamnesisData.q13_autoimmune_details,
      anamnesisData.q14_cardiovascular,
      anamnesisData.q14_cardiovascular_details,
      anamnesisData.q15_immune_system,
      anamnesisData.q15_immune_details,
      anamnesisData.status || 'pending'
    ];

    const result = await db.query(query, values);
    return { anamnesisId: result.rows[0].id };

  } catch (error) {
    console.error('Anamnez oluşturma hatası:', error);
    throw error;
  }
};

// AI analizini güncelle
const updateAnamnesisAIAnalysis = async (anamnesisId, aiAnalysis) => {
  try {
    const query = `
      UPDATE patient_anamnesis
      SET 
        ai_analysis = $1,
        ai_summary = $2,
        ai_risk_level = $3,
        ai_important_notes = $4
      WHERE id = $5
      RETURNING *
    `;

    const values = [
      JSON.stringify(aiAnalysis),
      aiAnalysis.summary || null,
      aiAnalysis.risk_level || 'low',
      aiAnalysis.important_notes || null,
      anamnesisId
    ];

    const result = await db.query(query, values);
    return result.rows[0];

  } catch (error) {
    console.error('AI analiz güncelleme hatası:', error);
    throw error;
  }
};

// Tenant ID'ye göre bekleyen anamnezleri getir
const getPendingAnamnesisByTenantId = async (tenantId) => {
  try {
    const query = `
      SELECT 
        pa.*,
        p.first_name as patient_first_name,
        p.last_name as patient_last_name,
        p.phone_number,
        p.email
      FROM patient_anamnesis pa
      JOIN patients p ON pa.patient_id = p.id
      WHERE 
        pa.tenant_id = $1 AND
        pa.status = 'pending'
      ORDER BY pa.created_at DESC
    `;

    const result = await db.query(query, [tenantId]);
    return result.rows;

  } catch (error) {
    console.error('Bekleyen anamnezler getirme hatası:', error);
    throw error;
  }
};

// Doktor için bekleyen anamnezleri getir (geriye dönük uyumluluk)
const getPendingAnamnesisForDoctor = async (doctorId, tenantId) => {
  try {
    const query = `
      SELECT 
        pa.*,
        p.first_name as patient_first_name,
        p.last_name as patient_last_name,
        p.phone_number,
        p.email
      FROM patient_anamnesis pa
      JOIN patients p ON pa.patient_id = p.id
      WHERE 
        pa.tenant_id = $1 AND
        p.doctor_id = $2 AND
        pa.status = 'pending'
      ORDER BY pa.created_at DESC
    `;

    const result = await db.query(query, [tenantId, doctorId]);
    return result.rows;

  } catch (error) {
    console.error('Bekleyen anamnezler getirme hatası:', error);
    throw error;
  }
};

// Master admin için tüm bekleyen anamnezleri getir
const getAllPendingAnamnesis = async (tenantId) => {
  try {
    let query = `
      SELECT 
        pa.*,
        p.first_name as patient_first_name,
        p.last_name as patient_last_name,
        p.phone_number,
        p.email,
        CONCAT(u.first_name, ' ', u.last_name) as doctor_name
      FROM patient_anamnesis pa
      JOIN patients p ON pa.patient_id = p.id
      LEFT JOIN users u ON p.doctor_id = u.id
      WHERE pa.status = 'pending'
    `;

    const params = [];
    
    if (tenantId) {
      query += ' AND pa.tenant_id = $1';
      params.push(tenantId);
    }

    query += ' ORDER BY pa.created_at DESC';

    const result = await db.query(query, params);
    return result.rows;

  } catch (error) {
    console.error('Tüm bekleyen anamnezler getirme hatası:', error);
    throw error;
  }
};

// Kliniğin kullanıcılarını getir
const getClinicUsersByTenantId = async (tenantId) => {
  try {
    const query = `
      SELECT id, first_name, last_name, email, phone_number, role
      FROM users
      WHERE tenant_id = $1 
        AND is_active = true
        AND (role = 'doctor' OR role = 'admin')
      ORDER BY role DESC, first_name ASC
    `;
    
    const result = await db.query(query, [tenantId]);
    return result.rows;

  } catch (error) {
    console.error('Klinik kullanıcıları getirme hatası:', error);
    throw error;
  }
};

// Anamnez durumunu güncelle (onayla/reddet)
const updateAnamnesisStatus = async (anamnesisId, status, userId, doctorNotes, tenantId) => {
  try {
    const query = `
      UPDATE patient_anamnesis
      SET 
        status = $1,
        reviewed_by = $2,
        reviewed_at = CURRENT_TIMESTAMP,
        doctor_notes = $3
      WHERE id = $4 AND tenant_id = $5
      RETURNING *
    `;

    const values = [status, userId, doctorNotes, anamnesisId, tenantId];
    const result = await db.query(query, values);
    
    return result.rows[0] || null;

  } catch (error) {
    console.error('Anamnez durum güncelleme hatası:', error);
    throw error;
  }
};

// Hasta bilgisini getir
const getPatientById = async (patientId) => {
  try {
    const query = `
      SELECT 
        p.*,
        t.clinic_name as tenant_name,
        t.contact_phone as clinic_phone
      FROM patients p
      LEFT JOIN tenants t ON p.tenant_id = t.id
      WHERE p.id = $1
    `;
    const result = await db.query(query, [patientId]);
    return result.rows[0] || null;
  } catch (error) {
    console.error('Hasta getirme hatası:', error);
    throw error;
  }
};

// Doktor bilgisini getir
const getDoctorById = async (doctorId) => {
  try {
    const query = 'SELECT id, first_name, last_name, email, phone_number FROM users WHERE id = $1';
    const result = await db.query(query, [doctorId]);
    return result.rows[0] || null;
  } catch (error) {
    console.error('Doktor getirme hatası:', error);
    throw error;
  }
};

// QR kod oluştur
const generateQRCode = async (text) => {
  try {
    const qrCode = await QRCode.toDataURL(text, {
      width: 300,
      margin: 2,
      color: {
        dark: '#2c3e50',
        light: '#ffffff'
      }
    });
    return qrCode;
  } catch (error) {
    console.error('QR kod oluşturma hatası:', error);
    throw error;
  }
};

// Hastanın anamnez formunu getir
const getAnamnesisbyPatientId = async (patientId, tenantId) => {
  try {
    const query = `
      SELECT 
        pa.*,
        CONCAT(u.first_name, ' ', u.last_name) as reviewed_by_name
      FROM patient_anamnesis pa
      LEFT JOIN users u ON pa.reviewed_by = u.id
      WHERE pa.patient_id = $1 AND pa.tenant_id = $2
      ORDER BY pa.created_at DESC
    `;

    const result = await db.query(query, [patientId, tenantId]);
    return result.rows;

  } catch (error) {
    console.error('Anamnez getirme hatası:', error);
    throw error;
  }
};

// Anamnez ID ile getir
const getAnamnesisById = async (anamnesisId, tenantId = null) => {
  try {
    let query = `
      SELECT 
        pa.*,
        p.first_name as patient_first_name,
        p.last_name as patient_last_name,
        p.email as patient_email,
        p.phone_number as patient_phone,
        p.tenant_id,
        t.clinic_name as tenant_name,
        t.contact_phone as clinic_phone,
        CONCAT(u.first_name, ' ', u.last_name) as reviewed_by_name
      FROM patient_anamnesis pa
      JOIN patients p ON pa.patient_id = p.id
      LEFT JOIN tenants t ON pa.tenant_id = t.id
      LEFT JOIN users u ON pa.reviewed_by = u.id
      WHERE pa.id = $1
    `;

    const params = [anamnesisId];
    
    if (tenantId) {
      query += ' AND pa.tenant_id = $2';
      params.push(tenantId);
    }

    const result = await db.query(query, params);
    return result.rows[0] || null;

  } catch (error) {
    console.error('Anamnez getirme hatası:', error);
    throw error;
  }
};

module.exports = {
  createAnamnesis,
  updateAnamnesisAIAnalysis,
  getPendingAnamnesisByTenantId,
  getPendingAnamnesisForDoctor,
  getAllPendingAnamnesis,
  getClinicUsersByTenantId,
  updateAnamnesisStatus,
  getPatientById,
  getDoctorById,
  generateQRCode,
  getAnamnesisbyPatientId,
  getAnamnesisById
};