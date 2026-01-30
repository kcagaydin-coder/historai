const db = require('../config/db');

const createAppointment = async (data) => {
  const {
    tenant_id,
    patient_id,
    patient_name,
    phone_number,
    is_quick_appointment,
    doctor_id,
    appointment_type,
    appointment_date,
    duration,
    status,
    notes,
    patient_condition,
    tooth_number,
    tooth_count
  } = data;

  const query = `
    INSERT INTO appointments (
      tenant_id, 
      patient_id, 
      patient_name, 
      phone_number, 
      is_quick_appointment,
      doctor_id, 
      appointment_type, 
      appointment_date, 
      duration, 
      status, 
      notes,
      patient_condition,
      tooth_number,
      tooth_count
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
    RETURNING *
  `;
  
  const values = [
    tenant_id,
    patient_id,
    patient_name,
    phone_number,
    is_quick_appointment || false,
    doctor_id,
    appointment_type,
    appointment_date,
    duration,
    status,
    notes,
    patient_condition,
    tooth_number,
    tooth_count
  ];

  const result = await db.query(query, values);
  return result.rows[0];
};

// Tüm randevuları getir (tenant_id'ye göre)
const getAllAppointments = async (tenant_id, userRole) => {
  try {
    let query = `
      SELECT 
        a.*,
        CASE 
          WHEN a.is_quick_appointment = true THEN a.patient_name
          ELSE p.first_name
        END as patient_first_name,
        CASE 
          WHEN a.is_quick_appointment = true THEN NULL
          ELSE p.last_name
        END as patient_last_name,
        CASE 
          WHEN a.is_quick_appointment = true THEN a.phone_number
          ELSE p.phone_number
        END as patient_phone,
        CASE 
          WHEN a.is_quick_appointment = true THEN NULL
          ELSE p.identity_number
        END as patient_identity_number,
        u.first_name as doctor_first_name,
        u.last_name as doctor_last_name
      FROM appointments a
      LEFT JOIN patients p ON a.patient_id = p.id AND a.is_quick_appointment = false
      LEFT JOIN users u ON a.doctor_id = u.id
    `;

    const values = [];
    const hasFullAccess = ['master_admin', 'optiva_support'].includes(userRole);

    // Master admin ve optiva_support hariç herkes için tenant filtresi
    if (!hasFullAccess && tenant_id) {
      query += ' WHERE a.tenant_id = $1';
      values.push(tenant_id);
    }

    query += ' ORDER BY a.appointment_date DESC';

    const result = await db.query(query, values);
    return result.rows;
  } catch (error) {
    console.error('Randevuları getirme hatası:', error);
    throw error;
  }
};

// Randevu ID'si ile randevu getir (tenant_id kontrolü ile)
const getAppointmentById = async (id, tenant_id, userRole) => {
  try {
    let query = `
      SELECT 
        a.*,
        CASE 
          WHEN a.is_quick_appointment = true THEN a.patient_name
          ELSE p.first_name
        END as patient_first_name,
        CASE 
          WHEN a.is_quick_appointment = true THEN NULL
          ELSE p.last_name
        END as patient_last_name,
        CASE 
          WHEN a.is_quick_appointment = true THEN a.phone_number
          ELSE p.phone_number
        END as patient_phone,
        CASE 
          WHEN a.is_quick_appointment = true THEN NULL
          ELSE p.identity_number
        END as patient_identity_number,
        u.first_name as doctor_first_name,
        u.last_name as doctor_last_name
      FROM appointments a
      LEFT JOIN patients p ON a.patient_id = p.id AND a.is_quick_appointment = false
      LEFT JOIN users u ON a.doctor_id = u.id
      WHERE a.id = $1
    `;

    const values = [id];
    const hasFullAccess = ['master_admin', 'optiva_support'].includes(userRole);

    // Master admin ve optiva_support hariç herkes için tenant filtresi
    if (!hasFullAccess && tenant_id) {
      query += ' AND a.tenant_id = $2';
      values.push(tenant_id);
    }

    const result = await db.query(query, values);
    return result.rows[0] || null;
  } catch (error) {
    console.error('Randevu getirme hatası:', error);
    throw error;
  }
};


// Doktora göre randevuları getir (tenant_id kontrolü ile)
const getAppointmentsByDoctor = async (doctor_id, tenant_id) => {
  try {
    const query = `
      SELECT a.*, 
        p.first_name as patient_first_name, 
        p.last_name as patient_last_name,
        p.identity_number as patient_identity_number,
        u.first_name as doctor_first_name, 
        u.last_name as doctor_last_name
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id AND p.tenant_id = a.tenant_id
      JOIN users u ON a.doctor_id = u.id AND u.tenant_id = a.tenant_id
      WHERE a.doctor_id = $1 AND a.tenant_id = $2
      ORDER BY a.appointment_date ASC
    `;
    
    const result = await db.query(query, [doctor_id, tenant_id]);
    return result.rows;
  } catch (error) {
    console.error('Doktor randevularını getirme hatası:', error);
    throw error;
  }
};

// Hastaya göre randevuları getir (tenant_id kontrolü ile)
const getAppointmentsByPatient = async (patient_id, tenant_id) => {
  try {
    const query = `
      SELECT a.*, 
        p.first_name as patient_first_name, 
        p.last_name as patient_last_name,
        p.identity_number as patient_identity_number,
        u.first_name as doctor_first_name, 
        u.last_name as doctor_last_name
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id AND p.tenant_id = a.tenant_id
      JOIN users u ON a.doctor_id = u.id AND u.tenant_id = a.tenant_id
      WHERE a.patient_id = $1 AND a.tenant_id = $2
      ORDER BY a.appointment_date ASC
    `;
    
    const result = await db.query(query, [patient_id, tenant_id]);
    return result.rows;
  } catch (error) {
    console.error('Hasta randevularını getirme hatası:', error);
    throw error;
  }
};

// Tarih aralığına göre randevuları getir (tenant_id kontrolü ile)
const getAppointmentsByDateRange = async (start_date, end_date, tenant_id) => {
  try {
    const query = `
      SELECT a.*, 
        p.first_name as patient_first_name, 
        p.last_name as patient_last_name,
        p.identity_number as patient_identity_number,
        u.first_name as doctor_first_name, 
        u.last_name as doctor_last_name
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id AND p.tenant_id = a.tenant_id
      JOIN users u ON a.doctor_id = u.id AND u.tenant_id = a.tenant_id
      WHERE a.appointment_date BETWEEN $1 AND $2 AND a.tenant_id = $3
      ORDER BY a.appointment_date ASC
    `;
    
    const result = await db.query(query, [start_date, end_date, tenant_id]);
    return result.rows;
  } catch (error) {
    console.error('Tarih aralığına göre randevuları getirme hatası:', error);
    throw error;
  }
};

// Randevu güncelleme (tenant_id kontrolü ile)
const updateAppointment = async (id, appointmentData, tenant_id, role) => {
  try {
    const updateFields = [];
    const values = [];
    let index = 1;

    Object.keys(appointmentData).forEach(key => {
      updateFields.push(`${key} = $${index}`);
      values.push(appointmentData[key]);
      index++;
    });

    updateFields.push(`updated_at = CURRENT_TIMESTAMP`);

    let query;
    const hasFullAccess = ['master_admin', 'optiva_support'].includes(role);

    if (hasFullAccess) {
      query = `
        UPDATE appointments
        SET ${updateFields.join(', ')}
        WHERE id = $${index}
        RETURNING *
      `;
      values.push(id);

    } else {
      query = `
        UPDATE appointments
        SET ${updateFields.join(', ')}
        WHERE id = $${index} AND tenant_id = $${index + 1}
        RETURNING *
      `;
      values.push(id, tenant_id);
    }
    const result = await db.query(query, values);
    return result.rows[0] || null;

  } catch (error) {
    console.error('Randevu güncelleme hatası:', error);
    throw error;
  }
};


// Randevu durumunu güncelleme (tenant_id kontrolü ile)
const updateAppointmentStatus = async (id, status, tenant_id, role) => {
  try {
    let query;
    let params;

    const hasFullAccess = ["master_admin", "optiva_support"].includes(role);

    if (hasFullAccess) {
      // master_admin ve optiva_support → tenant filtresi YOK
      query = `
        UPDATE appointments
        SET status = $1, updated_at = CURRENT_TIMESTAMP
        WHERE id = $2
        RETURNING *
      `;
      params = [status, id];
    
    } else {
      // tenant user → tenant filtresi VAR
      query = `
        UPDATE appointments
        SET status = $1, updated_at = CURRENT_TIMESTAMP
        WHERE id = $2 AND tenant_id = $3
        RETURNING *
      `;
      params = [status, id, tenant_id];
    }

    const result = await db.query(query, params);

    if (result.rows.length === 0) {
      return null;
    }

    return result.rows[0];
  } catch (error) {
    console.error("Randevu durumu güncelleme hatası:", error);
    throw error;
  }
};

// Randevu silme (tenant_id kontrolü ile)
const deleteAppointment = async (id, tenant_id, role) => {
  try {
    let query;
    let params;

    const hasFullAccess = ['master_admin', 'optiva_support'].includes(role);

    if (hasFullAccess) {
      query = `DELETE FROM appointments WHERE id = $1 RETURNING *`;
      params = [id];
    
    } else {
      query = `DELETE FROM appointments WHERE id = $1 AND tenant_id = $2 RETURNING *`;
      params = [id, tenant_id];
    }

    const result = await db.query(query, params);
    return result.rows[0] || null;

  } catch (error) {
    console.error('Randevu silme hatası:', error);
    throw error;
  }
};

// Bugün randevusu olan hastaları getir (tenant_id kontrolü ile)
const getTodaysAppointments = async (tenant_id) => {
  try {
    const query = `
      SELECT a.*, 
        p.first_name as patient_first_name, 
        p.last_name as patient_last_name,
        p.identity_number as patient_identity_number,
        u.first_name as doctor_first_name, 
        u.last_name as doctor_last_name
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id AND p.tenant_id = a.tenant_id
      JOIN users u ON a.doctor_id = u.id AND u.tenant_id = a.tenant_id
      WHERE DATE(a.appointment_date) = CURRENT_DATE AND a.tenant_id = $1
      ORDER BY a.appointment_date ASC
    `;
    
    const result = await db.query(query, [tenant_id]);
    return result.rows;
  } catch (error) {
    console.error('Bugünkü randevuları getirme hatası:', error);
    throw error;
  }
};

// Çakışan randevuları kontrol et (tenant_id kontrolü ile)
const checkConflictingAppointments = async (doctor_id, appointment_date, duration, tenant_id, exclude_id = null) => {
  const appointmentEndTime = new Date(appointment_date);
  appointmentEndTime.setMinutes(appointmentEndTime.getMinutes() + duration);
  
  const appointment_end = appointmentEndTime.toISOString();
  
  try {
    let query = `
      SELECT *
      FROM appointments
      WHERE doctor_id = $1
        AND tenant_id = $2
        AND (
          (appointment_date <= $3 AND appointment_date + (duration * interval '1 minute') > $3)
          OR (appointment_date < $4 AND appointment_date + (duration * interval '1 minute') >= $4)
          OR (appointment_date >= $3 AND appointment_date < $4)
        )
    `;
    
    const values = [doctor_id, tenant_id, appointment_date, appointment_end];
    
    // Mevcut randevuyu hariç tut (güncelleme durumunda)
    if (exclude_id) {
      query += ` AND id != $5`;
      values.push(exclude_id);
    }
    
    const result = await db.query(query, values);
    return result.rows;
  } catch (error) {
    console.error('Çakışan randevuları kontrol etme hatası:', error);
    throw error;
  }
};

module.exports = {
  createAppointment,
  getAllAppointments,
  getAppointmentById,
  getAppointmentsByDoctor,
  getAppointmentsByPatient,
  getAppointmentsByDateRange,
  updateAppointment,
  updateAppointmentStatus,
  deleteAppointment,
  getTodaysAppointments,
  checkConflictingAppointments
};