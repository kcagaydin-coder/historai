const db = require('../config/db');

// Danışma oluşturma
const createConsultation = async (consultationData) => {
  const {
    patient_id,
    consultation_date,
    consultation_type,
    notes,
    status = 'planned',
    user_id
  } = consultationData;

  const query = `
    INSERT INTO consultations (
      patient_id, consultation_date, consultation_type,
      notes, status, user_id
    )
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING *
  `;

  const values = [
    patient_id, 
    consultation_date, 
    consultation_type, 
    notes || null,
    status,
    user_id
  ];

  try {
    const result = await db.query(query, values);
    return result.rows[0];
  } catch (error) {
    console.error('Danışma oluşturma hatası:', error);
    throw error;
  }
};

// Tüm danışmaları getir
const getAllConsultations = async () => {
  try {
    const query = `
      SELECT c.*, 
        p.first_name as patient_first_name, p.last_name as patient_last_name,
        u.first_name as user_first_name, u.last_name as user_last_name
      FROM consultations c
      JOIN patients p ON c.patient_id = p.id
      LEFT JOIN users u ON c.user_id = u.id
      ORDER BY c.consultation_date DESC
    `;
    
    const result = await db.query(query);
    return result.rows;
  } catch (error) {
    console.error('Danışmaları getirme hatası:', error);
    throw error;
  }
};

// Danışma ID'si ile danışma getir
const getConsultationById = async (id) => {
  try {
    const query = `
      SELECT c.*, 
        p.first_name as patient_first_name, p.last_name as patient_last_name,
        u.first_name as user_first_name, u.last_name as user_last_name
      FROM consultations c
      JOIN patients p ON c.patient_id = p.id
      LEFT JOIN users u ON c.user_id = u.id
      WHERE c.id = $1
    `;
    
    const result = await db.query(query, [id]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return result.rows[0];
  } catch (error) {
    console.error('Danışma getirme hatası:', error);
    throw error;
  }
};

// Hastaya göre danışmaları getir
const getConsultationsByPatient = async (patient_id) => {
  try {
    const query = `
      SELECT c.*, 
        p.first_name as patient_first_name, p.last_name as patient_last_name,
        u.first_name as user_first_name, u.last_name as user_last_name
      FROM consultations c
      JOIN patients p ON c.patient_id = p.id
      LEFT JOIN users u ON c.user_id = u.id
      WHERE c.patient_id = $1
      ORDER BY c.consultation_date DESC
    `;
    
    const result = await db.query(query, [patient_id]);
    return result.rows;
  } catch (error) {
    console.error('Hasta danışmalarını getirme hatası:', error);
    throw error;
  }
};

// Kullanıcıya göre danışmaları getir
const getConsultationsByUser = async (user_id) => {
  try {
    const query = `
      SELECT c.*, 
        p.first_name as patient_first_name, p.last_name as patient_last_name,
        u.first_name as user_first_name, u.last_name as user_last_name
      FROM consultations c
      JOIN patients p ON c.patient_id = p.id
      LEFT JOIN users u ON c.user_id = u.id
      WHERE c.user_id = $1
      ORDER BY c.consultation_date DESC
    `;
    
    const result = await db.query(query, [user_id]);
    return result.rows;
  } catch (error) {
    console.error('Kullanıcı danışmalarını getirme hatası:', error);
    throw error;
  }
};

// Tarih aralığına göre danışmaları getir
const getConsultationsByDateRange = async (start_date, end_date) => {
  try {
    const query = `
      SELECT c.*, 
        p.first_name as patient_first_name, p.last_name as patient_last_name,
        u.first_name as user_first_name, u.last_name as user_last_name
      FROM consultations c
      JOIN patients p ON c.patient_id = p.id
      LEFT JOIN users u ON c.user_id = u.id
      WHERE c.consultation_date BETWEEN $1 AND $2
      ORDER BY c.consultation_date DESC
    `;
    
    const result = await db.query(query, [start_date, end_date]);
    return result.rows;
  } catch (error) {
    console.error('Tarih aralığına göre danışmaları getirme hatası:', error);
    throw error;
  }
};

// Türüne göre danışmaları getir
const getConsultationsByType = async (consultation_type) => {
  try {
    const query = `
      SELECT c.*, 
        p.first_name as patient_first_name, p.last_name as patient_last_name,
        u.first_name as user_first_name, u.last_name as user_last_name
      FROM consultations c
      JOIN patients p ON c.patient_id = p.id
      LEFT JOIN users u ON c.user_id = u.id
      WHERE c.consultation_type = $1
      ORDER BY c.consultation_date DESC
    `;
    
    const result = await db.query(query, [consultation_type]);
    return result.rows;
  } catch (error) {
    console.error('Türüne göre danışmaları getirme hatası:', error);
    throw error;
  }
};

// Bugünkü danışmaları getir
const getTodaysConsultations = async () => {
  try {
    const query = `
      SELECT c.*, 
        p.first_name as patient_first_name, p.last_name as patient_last_name,
        u.first_name as user_first_name, u.last_name as user_last_name
      FROM consultations c
      JOIN patients p ON c.patient_id = p.id
      LEFT JOIN users u ON c.user_id = u.id
      WHERE DATE(c.consultation_date) = CURRENT_DATE
      ORDER BY c.consultation_date ASC
    `;
    
    const result = await db.query(query);
    return result.rows;
  } catch (error) {
    console.error('Bugünkü danışmaları getirme hatası:', error);
    throw error;
  }
};

// Danışma güncelleme
const updateConsultation = async (id, consultationData) => {
  try {
    const updateFields = [];
    const values = [];
    let valueIndex = 1;
    
    // Dinamik güncelleme sorgusu oluştur
    Object.keys(consultationData).forEach(key => {
      if (consultationData[key] !== undefined) {
        updateFields.push(`${key} = $${valueIndex}`);
        values.push(consultationData[key]);
        valueIndex++;
      }
    });
    
    if (updateFields.length === 0) {
      throw new Error('Güncellenecek veri bulunamadı');
    }
    
    updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
    
    const query = `
      UPDATE consultations
      SET ${updateFields.join(', ')}
      WHERE id = $${valueIndex}
      RETURNING *
    `;
    
    values.push(id);
    
    const result = await db.query(query, values);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return result.rows[0];
  } catch (error) {
    console.error('Danışma güncelleme hatası:', error);
    throw error;
  }
};

// Danışma silme
const deleteConsultation = async (id) => {
  try {
    const query = 'DELETE FROM consultations WHERE id = $1 RETURNING *';
    const result = await db.query(query, [id]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return result.rows[0];
  } catch (error) {
    console.error('Danışma silme hatası:', error);
    throw error;
  }
};

// Hasta bazlı danışma raporları
const getPatientConsultationReport = async (patient_id) => {
  try {
    const query = `
      SELECT 
        p.id as patient_id,
        p.first_name as patient_first_name,
        p.last_name as patient_last_name,
        COUNT(c.id) as total_consultations,
        COUNT(DISTINCT c.consultation_type) as unique_consultation_types,
        MIN(c.consultation_date) as first_consultation_date,
        MAX(c.consultation_date) as last_consultation_date
      FROM patients p
      LEFT JOIN consultations c ON p.id = c.patient_id
      WHERE p.id = $1
      GROUP BY p.id, p.first_name, p.last_name
    `;
    
    const result = await db.query(query, [patient_id]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return result.rows[0];
  } catch (error) {
    console.error('Hasta danışma raporu hatası:', error);
    throw error;
  }
};

// Kullanıcı bazlı danışma raporları
const getUserConsultationReport = async (user_id) => {
  try {
    const query = `
      SELECT 
        u.id as user_id,
        u.first_name as user_first_name,
        u.last_name as user_last_name,
        COUNT(c.id) as total_consultations,
        COUNT(DISTINCT c.consultation_type) as unique_consultation_types,
        COUNT(DISTINCT c.patient_id) as unique_patients,
        MIN(c.consultation_date) as first_consultation_date,
        MAX(c.consultation_date) as last_consultation_date
      FROM users u
      LEFT JOIN consultations c ON u.id = c.user_id
      WHERE u.id = $1
      GROUP BY u.id, u.first_name, u.last_name
    `;
    
    const result = await db.query(query, [user_id]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return result.rows[0];
  } catch (error) {
    console.error('Kullanıcı danışma raporu hatası:', error);
    throw error;
  }
};

const getAllConsultationTypes = async () => {
  try {
    const query = 'SELECT id, name FROM consultation_types ORDER BY id ASC';
    const result = await db.query(query);
    return result.rows;
  } catch (error) {
    console.error('Consultation types fetch error:', error);
    throw error;
  }
};

const getConsultationsByDoctor = async (doctor_id) => {
  try {
    const query = `
      SELECT c.*, 
        p.first_name AS patient_first_name, p.last_name AS patient_last_name,
        u.first_name AS user_first_name, u.last_name AS user_last_name
      FROM consultations c
      JOIN patients p ON c.patient_id = p.id
      LEFT JOIN users u ON c.user_id = u.id
      WHERE c.user_id = $1
      ORDER BY c.consultation_date DESC
    `;
    const result = await db.query(query, [doctor_id]);
    return result.rows;
  } catch (error) {
    console.error('Doktor danışmalarını getirme hatası:', error);
    throw error;
  }
};
module.exports = {
  createConsultation,
  getAllConsultations,
  getConsultationById,
  getConsultationsByPatient,
  getConsultationsByUser,
  getConsultationsByDateRange,
  getConsultationsByType,
  getTodaysConsultations,
  updateConsultation,
  deleteConsultation,
  getPatientConsultationReport,
  getUserConsultationReport,
  getAllConsultationTypes,
  getConsultationsByDoctor
}; 