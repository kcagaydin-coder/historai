const db = require('../config/db');

// Yeni konsültasyon oluştur
const createConsultationRequest = async (data) => {
  const {
    tenant_id,
    patient_id,
    from_doctor_id,
    to_doctor_id,
    consultation_type,
    template_id,
    template_name,
    from_specialty,
    to_specialty,
    content,
    priority = 'normal',
    notes
  } = data;

  const query = `
    INSERT INTO consultation_requests (
      tenant_id, patient_id, from_doctor_id, to_doctor_id, consultation_type,
      template_id, template_name, from_specialty, to_specialty,
      content, priority, notes, status
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'pending')
    RETURNING *
  `;

  const values = [
    tenant_id, patient_id, from_doctor_id, to_doctor_id, consultation_type,
    template_id, template_name, from_specialty, to_specialty,
    content, priority, notes || null
  ];

  try {
    const result = await db.query(query, values);
    return result.rows[0];
  } catch (error) {
    console.error('Konsültasyon oluşturma hatası:', error);
    throw error;
  }
};

// Tüm konsültasyonları getir (tenant_id'ye göre)
const getAllConsultationRequests = async (tenant_id) => {
  try {
    console.log('🔍 getAllConsultationRequests - tenant_id:', tenant_id);
    
    const query = `
      SELECT 
        cr.*,
        p.first_name as patient_first_name, 
        p.last_name as patient_last_name,
        p.identity_number as patient_tc,
        fd.first_name as from_doctor_first_name,
        fd.last_name as from_doctor_last_name,
        td.first_name as to_doctor_first_name,
        td.last_name as to_doctor_last_name
      FROM consultation_requests cr
      LEFT JOIN patients p ON cr.patient_id = p.id
      LEFT JOIN users fd ON cr.from_doctor_id = fd.id
      LEFT JOIN users td ON cr.to_doctor_id = td.id
      WHERE cr.tenant_id::text = $1::text
      ORDER BY cr.created_at DESC
    `;
    
    const result = await db.query(query, [tenant_id]);
    console.log('✅ Bulunan konsültasyon sayısı:', result.rows.length);
    return result.rows;
  } catch (error) {
    console.error('❌ Konsültasyonları getirme hatası:', error);
    throw error;
  }
};

// ID'ye göre konsültasyon getir
const getConsultationRequestById = async (id, tenant_id) => {
  try {
    const query = `
      SELECT 
        cr.*,
        p.first_name as patient_first_name, 
        p.last_name as patient_last_name,
        p.identity_number as patient_tc,
        fd.first_name as from_doctor_first_name,
        fd.last_name as from_doctor_last_name,
        td.first_name as to_doctor_first_name,
        td.last_name as to_doctor_last_name
      FROM consultation_requests cr
      LEFT JOIN patients p ON cr.patient_id = p.id
      LEFT JOIN users fd ON cr.from_doctor_id = fd.id
      LEFT JOIN users td ON cr.to_doctor_id = td.id
      WHERE cr.id = $1 AND cr.tenant_id::text = $2::text
    `;
    
    const result = await db.query(query, [id, tenant_id]);
    return result.rows.length > 0 ? result.rows[0] : null;
  } catch (error) {
    console.error('Konsültasyon getirme hatası:', error);
    throw error;
  }
};

// Doktora göre konsültasyonları getir (gönderilen)
const getConsultationsByFromDoctor = async (doctor_id, tenant_id) => {
  try {
    const query = `
      SELECT 
        cr.*,
        p.first_name as patient_first_name, 
        p.last_name as patient_last_name,
        p.identity_number as patient_tc,
        td.first_name as to_doctor_first_name,
        td.last_name as to_doctor_last_name
      FROM consultation_requests cr
      LEFT JOIN patients p ON cr.patient_id = p.id
      LEFT JOIN users td ON cr.to_doctor_id = td.id
      WHERE cr.from_doctor_id = $1 AND cr.tenant_id::text = $2::text
      ORDER BY cr.created_at DESC
    `;
    
    const result = await db.query(query, [doctor_id, tenant_id]);
    return result.rows;
  } catch (error) {
    console.error('Gönderilen konsültasyonları getirme hatası:', error);
    throw error;
  }
};

// Doktora göre konsültasyonları getir (alınan)
const getConsultationsByToDoctor = async (doctor_id, tenant_id) => {
  try {
    const query = `
      SELECT 
        cr.*,
        p.first_name as patient_first_name, 
        p.last_name as patient_last_name,
        p.identity_number as patient_tc,
        fd.first_name as from_doctor_first_name,
        fd.last_name as from_doctor_last_name
      FROM consultation_requests cr
      LEFT JOIN patients p ON cr.patient_id = p.id
      LEFT JOIN users fd ON cr.from_doctor_id = fd.id
      WHERE cr.to_doctor_id = $1 AND cr.tenant_id::text = $2::text
      ORDER BY cr.created_at DESC
    `;
    
    const result = await db.query(query, [doctor_id, tenant_id]);
    return result.rows;
  } catch (error) {
    console.error('Alınan konsültasyonları getirme hatası:', error);
    throw error;
  }
};

// Hastaya göre konsültasyonları getir
const getConsultationsByPatient = async (patient_id, tenant_id) => {
  try {
    const query = `
      SELECT 
        cr.*,
        fd.first_name as from_doctor_first_name,
        fd.last_name as from_doctor_last_name,
        td.first_name as to_doctor_first_name,
        td.last_name as to_doctor_last_name
      FROM consultation_requests cr
      LEFT JOIN users fd ON cr.from_doctor_id = fd.id
      LEFT JOIN users td ON cr.to_doctor_id = td.id
      WHERE cr.patient_id = $1 AND cr.tenant_id::text = $2::text
      ORDER BY cr.created_at DESC
    `;
    
    const result = await db.query(query, [patient_id, tenant_id]);
    return result.rows;
  } catch (error) {
    console.error('Hasta konsültasyonlarını getirme hatası:', error);
    throw error;
  }
};

// Duruma göre konsültasyonları getir
const getConsultationsByStatus = async (status, tenant_id) => {
  try {
    const query = `
      SELECT 
        cr.*,
        p.first_name as patient_first_name, 
        p.last_name as patient_last_name,
        fd.first_name as from_doctor_first_name,
        fd.last_name as from_doctor_last_name,
        td.first_name as to_doctor_first_name,
        td.last_name as to_doctor_last_name
      FROM consultation_requests cr
      LEFT JOIN patients p ON cr.patient_id = p.id
      LEFT JOIN users fd ON cr.from_doctor_id = fd.id
      LEFT JOIN users td ON cr.to_doctor_id = td.id
      WHERE cr.status = $1 AND cr.tenant_id::text = $2::text
      ORDER BY cr.created_at DESC
    `;
    
    const result = await db.query(query, [status, tenant_id]);
    return result.rows;
  } catch (error) {
    console.error('Durum bazlı konsültasyonları getirme hatası:', error);
    throw error;
  }
};

// Konsültasyon güncelle
const updateConsultationRequest = async (id, data, tenant_id) => {
  try {
    const updateFields = [];
    const values = [];
    let valueIndex = 1;
    
    Object.keys(data).forEach(key => {
      if (data[key] !== undefined) {
        updateFields.push(`${key} = $${valueIndex}`);
        values.push(data[key]);
        valueIndex++;
      }
    });
    
    if (updateFields.length === 0) {
      throw new Error('Güncellenecek veri bulunamadı');
    }
    
    updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
    
    const query = `
      UPDATE consultation_requests
      SET ${updateFields.join(', ')}
      WHERE id = $${valueIndex} AND tenant_id::text = $${valueIndex + 1}::text
      RETURNING *
    `;
    
    values.push(id, tenant_id);
    
    const result = await db.query(query, values);
    return result.rows.length > 0 ? result.rows[0] : null;
  } catch (error) {
    console.error('Konsültasyon güncelleme hatası:', error);
    throw error;
  }
};

// Konsültasyona yanıt ver
const respondToConsultation = async (id, response, responder_id, tenant_id) => {
  try {
    const query = `
      UPDATE consultation_requests
      SET 
        response = $1,
        response_date = CURRENT_TIMESTAMP,
        status = 'responded',
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $2 AND tenant_id::text = $3::text
      RETURNING *
    `;
    
    const values = [response, id, tenant_id];
    const result = await db.query(query, values);
    return result.rows.length > 0 ? result.rows[0] : null;
  } catch (error) {
    console.error('Konsültasyon yanıtlama hatası:', error);
    throw error;
  }
};

// Konsültasyon sil
const deleteConsultationRequest = async (id, tenant_id) => {
  try {
    const query = 'DELETE FROM consultation_requests WHERE id = $1 AND tenant_id::text = $2::text RETURNING *';
    const result = await db.query(query, [id, tenant_id]);
    return result.rows.length > 0 ? result.rows[0] : null;
  } catch (error) {
    console.error('Konsültasyon silme hatası:', error);
    throw error;
  }
};

/*****************************/
/* DIŞ HEKİM İŞLEMLERİ */
/*****************************/

// Dış hekimleri getir
const getAllExternalDoctors = async (tenant_id) => {
  try {
    const query = `
      SELECT * FROM external_doctors 
      WHERE is_active = true AND tenant_id::text = $1::text
      ORDER BY specialty, last_name, first_name
    `;
    const result = await db.query(query, [tenant_id]);
    return result.rows;
  } catch (error) {
    console.error('Dış hekimleri getirme hatası:', error);
    throw error;
  }
};

// Uzmanlığa göre dış hekimleri getir
const getExternalDoctorsBySpecialty = async (specialty, tenant_id) => {
  try {
    const query = `
      SELECT * FROM external_doctors 
      WHERE specialty = $1 AND is_active = true AND tenant_id::text = $2::text
      ORDER BY last_name, first_name
    `;
    const result = await db.query(query, [specialty, tenant_id]);
    return result.rows;
  } catch (error) {
    console.error('Uzmanlığa göre dış hekimleri getirme hatası:', error);
    throw error;
  }
};

// Yeni dış hekim ekle
const createExternalDoctor = async (data) => {
  const {
    tenant_id,
    title, 
    first_name, 
    last_name, 
    specialty, 
    hospital, 
    department, 
    phone, 
    email, 
    notes
  } = data;

  const query = `
    INSERT INTO external_doctors (
      tenant_id, title, first_name, last_name, specialty,
      hospital, department, phone, email, notes
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
    RETURNING *
  `;

  const values = [
    tenant_id,
    title, 
    first_name, 
    last_name, 
    specialty,
    hospital || null, 
    department || null, 
    phone || null, 
    email || null, 
    notes || null
  ];

  try {
    const result = await db.query(query, values);
    return result.rows[0];
  } catch (error) {
    console.error('Dış hekim oluşturma hatası:', error);
    throw error;
  }
};

/*****************************/
/* İSTATİSTİKLER */
/*****************************/

// Konsültasyon istatistikleri
const getConsultationStats = async (tenant_id, doctor_id = null) => {
  try {
    let query = `
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending,
        COUNT(CASE WHEN status = 'responded' THEN 1 END) as responded,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed,
        COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled,
        COUNT(CASE WHEN consultation_type = 'internal' THEN 1 END) as internal,
        COUNT(CASE WHEN consultation_type = 'external' THEN 1 END) as external
      FROM consultation_requests
      WHERE tenant_id::text = $1::text
    `;
    
    const values = [tenant_id];
    
    if (doctor_id) {
      query += ` AND (from_doctor_id = $2 OR to_doctor_id = $2)`;
      values.push(doctor_id);
    }
    
    const result = await db.query(query, values);
    return result.rows[0];
  } catch (error) {
    console.error('Konsültasyon istatistikleri hatası:', error);
    throw error;
  }
};

module.exports = {
  createConsultationRequest,
  getAllConsultationRequests,
  getConsultationRequestById,
  getConsultationsByFromDoctor,
  getConsultationsByToDoctor,
  getConsultationsByPatient,
  getConsultationsByStatus,
  updateConsultationRequest,
  respondToConsultation,
  deleteConsultationRequest,
  getAllExternalDoctors,
  getExternalDoctorsBySpecialty,
  createExternalDoctor,
  getConsultationStats
};