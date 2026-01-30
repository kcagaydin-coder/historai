const db = require('../config/db');

//MESAJ İŞLEMLERİ
const createMessage = async (message) => {
  const { tenant_id, user_id, patient_id, conversation_id, role, content } = message;
  
  const validRoles = ['system', 'user', 'assistant'];
  if (!validRoles.includes(role)) {
    throw new Error(`Geçersiz rol: ${role}`);
  }
  
  // patient_id artık opsiyonel
  const query = `
    INSERT INTO chat_messages (tenant_id, user_id, patient_id, conversation_id, role, content) 
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING *
  `;
  
  const result = await db.query(query, [
    tenant_id, 
    user_id, 
    patient_id || null, //  null olabilir
    conversation_id, 
    role, 
    content
  ]);
  return result.rows[0];
};

const getMessageHistory = async (conversationId, tenantId, role) => {
  const hasFullAccess = ['master_admin', 'optiva_support'].includes(role);

  const query = hasFullAccess
    ? `SELECT role, content, created_at FROM chat_messages WHERE conversation_id = $1 ORDER BY created_at ASC`
    : `SELECT role, content, created_at FROM chat_messages WHERE conversation_id = $1 AND tenant_id = $2 ORDER BY created_at ASC`;
  
  const params = hasFullAccess ? [conversationId] : [conversationId, tenantId];
  const result = await db.query(query, params);
  return result.rows;
};

const getUserMessages = async (conversationId, tenantId, role) => {
  const hasFullAccess = ['master_admin', 'optiva_support'].includes(role);

  const query = hasFullAccess
    ? `SELECT role, content, created_at FROM chat_messages WHERE conversation_id = $1 AND role != 'system' ORDER BY created_at ASC`
    : `SELECT role, content, created_at FROM chat_messages WHERE conversation_id = $1 AND tenant_id = $2 AND role != 'system' ORDER BY created_at ASC`;
  
  const params = hasFullAccess ? [conversationId] : [conversationId, tenantId];
  const result = await db.query(query, params);
  return result.rows;
};

//ERİŞİM KONTROL

const checkAccess = async (conversationId, userId, tenantId, role) => {
  const hasFullAccess = ['master_admin', 'optiva_support'].includes(role);
  
  const query = hasFullAccess 
    ? `SELECT COUNT(*) FROM chat_messages WHERE conversation_id = $1 AND user_id = $2`
    : `SELECT COUNT(*) FROM chat_messages WHERE conversation_id = $1 AND user_id = $2 AND tenant_id = $3`;
  
  const params = hasFullAccess ? [conversationId, userId] : [conversationId, userId, tenantId];
  const result = await db.query(query, params);
  return result.rows[0].count !== '0';
};

const checkPatientExists = async (patientId, tenantId) => {
  const query = `SELECT id FROM patients WHERE id = $1 AND tenant_id = $2`;
  const result = await db.query(query, [patientId, tenantId]);
  return result.rows.length > 0;
};

//KONUŞMA İŞLEMLERİ 

const getConversationsList = async (userId, patientId, tenantId, role) => {
  const hasFullAccess = ['master_admin', 'optiva_support'].includes(role);

  const query = hasFullAccess
    ? `SELECT conversation_id, 
              MIN(created_at) as started_at,
              MAX(created_at) as last_message_at,
              COUNT(*) FILTER (WHERE role IN ('user', 'assistant')) as message_count
       FROM chat_messages 
       WHERE user_id = $1 AND patient_id = $2
       GROUP BY conversation_id
       HAVING COUNT(*) FILTER (WHERE role IN ('user', 'assistant')) > 0
       ORDER BY last_message_at DESC`
    : `SELECT conversation_id, 
              MIN(created_at) as started_at,
              MAX(created_at) as last_message_at,
              COUNT(*) FILTER (WHERE role IN ('user', 'assistant')) as message_count
       FROM chat_messages 
       WHERE user_id = $1 AND patient_id = $2 AND tenant_id = $3
       GROUP BY conversation_id
       HAVING COUNT(*) FILTER (WHERE role IN ('user', 'assistant')) > 0
       ORDER BY last_message_at DESC`;

  const params = hasFullAccess ? [userId, patientId] : [userId, patientId, tenantId];
  const result = await db.query(query, params);
  return result.rows;
};

const getAllConversationsList = async (userId, tenantId, role) => {
  const hasFullAccess = ['master_admin', 'optiva_support'].includes(role);

  const query = hasFullAccess
    ? `SELECT DISTINCT conversation_id, 
              MIN(created_at) as started_at,
              MAX(created_at) as last_message_at,
              COUNT(*) FILTER (WHERE role != 'system') as message_count,
              MAX(patient_id) as patient_id  -- ✅ patient_id bilgisi de gelsin
       FROM chat_messages 
       WHERE user_id = $1
       GROUP BY conversation_id
       ORDER BY last_message_at DESC`
    : `SELECT DISTINCT conversation_id, 
              MIN(created_at) as started_at,
              MAX(created_at) as last_message_at,
              COUNT(*) FILTER (WHERE role != 'system') as message_count,
              MAX(patient_id) as patient_id  -- ✅ patient_id bilgisi de gelsin
       FROM chat_messages 
       WHERE user_id = $1 AND tenant_id = $2
       GROUP BY conversation_id
       ORDER BY last_message_at DESC`;

  const params = hasFullAccess ? [userId] : [userId, tenantId];
  const result = await db.query(query, params);
  return result.rows;
};

// HASTA BİLGİLERİ 

const getPatientAnamnesis = async (patientId) => {
  const query = `
    SELECT * FROM anamnesis 
    WHERE patient_id = $1
    ORDER BY created_at DESC
    LIMIT 1
  `;
  const result = await db.query(query, [patientId]);
  return result.rows[0] || null;
};

const getPatientAppointments = async (patientId, tenantId, status = null) => {
  let query = `
    SELECT a.*, u.first_name || ' ' || u.last_name as doctor_name
    FROM appointments a
    LEFT JOIN users u ON a.doctor_id = u.id
    WHERE a.patient_id = $1 AND a.tenant_id = $2
  `;
  
  const params = [patientId, tenantId];
  
  if (status && status !== 'all') {
    query += ` AND a.status = $3`;
    params.push(status);
  }
  
  query += ` ORDER BY a.appointment_date DESC LIMIT 20`;
  
  const result = await db.query(query, params);
  return result.rows;
};

const getPatientTreatments = async (patientId, tenantId, status = null) => {
  let query = `
    SELECT t.*, tt.name as treatment_type_name, u.first_name || ' ' || u.last_name as doctor_name
    FROM treatments t
    LEFT JOIN treatment_types tt ON t.treatment_type_id = tt.id
    LEFT JOIN users u ON t.doctor_id = u.id
    WHERE t.patient_id = $1 AND t.tenant_id = $2
  `;
  
  const params = [patientId, tenantId];
  
  if (status && status !== 'all') {
    query += ` AND t.status = $3`;
    params.push(status);
  }
  
  query += ` ORDER BY t.created_at DESC LIMIT 20`;
  
  const result = await db.query(query, params);
  return result.rows;
};

const getPatientTreatmentPlans = async (patientId, tenantId) => {
  const query = `
    SELECT tp.*, tt.name as treatment_type_name
    FROM treatment_plans tp
    LEFT JOIN treatment_types tt ON tp.treatment_type_id = tt.id
    WHERE tp.patient_id = $1 AND tp.tenant_id = $2
    ORDER BY tp.treatment_date DESC
    LIMIT 20
  `;
  
  const result = await db.query(query, [patientId, tenantId]);
  return result.rows;
};

const getPatientLaboratoryRequests = async (patientId, tenantId) => {
  const query = `
    SELECT 
      lr.*,
      u.first_name || ' ' || u.last_name as doctor_name,
      json_agg(
        json_build_object(
          'test_name', lt.name,
          'result_value', lrd.result_value,
          'result_unit', lrd.result_unit,
          'is_abnormal', lrd.is_abnormal,
          'status', lrd.status
        )
      ) as test_details
    FROM laboratory_requests lr
    LEFT JOIN users u ON lr.doctor_id = u.id
    LEFT JOIN laboratory_request_details lrd ON lr.id = lrd.request_id
    LEFT JOIN laboratory_tests lt ON lrd.test_id = lt.id
    WHERE lr.patient_id = $1 AND lr.tenant_id = $2
    GROUP BY lr.id, u.first_name, u.last_name
    ORDER BY lr.request_date DESC
    LIMIT 20
  `;
  
  const result = await db.query(query, [patientId, tenantId]);
  return result.rows;
};

const getPatientFinancialSummary = async (patientId, tenantId) => {
  const paymentsQuery = `
    SELECT p.*, c.name as cashbox_name, u.first_name || ' ' || u.last_name as created_by_name
    FROM payments p
    LEFT JOIN cashboxes c ON p.cashbox_id = c.id
    LEFT JOIN users u ON p.created_by = u.id
    WHERE p.patient_id = $1 AND p.tenant_id = $2
    ORDER BY p.payment_date DESC
    LIMIT 20
  `;

  const summaryQuery = `
    SELECT 
      COALESCE(SUM(total_amount), 0) as total_invoiced,
      COALESCE(SUM(paid_amount), 0) as total_paid_from_invoices,
      COALESCE(SUM(remaining_amount), 0) as total_debt
    FROM invoices
    WHERE patient_id = $1 AND tenant_id = $2
  `;

  const paymentsResult = await db.query(paymentsQuery, [patientId, tenantId]);
  const summaryResult = await db.query(summaryQuery, [patientId, tenantId]);

  const summary = summaryResult.rows[0];

  return {
    payments: paymentsResult.rows,
    financial_summary: {
      total_invoiced: summary.total_invoiced,
      total_paid: summary.total_paid_from_invoices,
      remaining_debt: summary.total_debt 
    },
    count: paymentsResult.rows.length
  };
};

const getPatientPrescriptions = async (patientId, tenantId) => {
  const query = `
    SELECT * FROM prescriptions
    WHERE patient_id = $1 AND tenant_id = $2
    ORDER BY prescription_date DESC
    LIMIT 20
  `;
  
  const result = await db.query(query, [patientId, tenantId]);
  return result.rows;
};

const getEmergencyContacts = async (patientId) => {
  const query = `
    SELECT * FROM emergency_contacts
    WHERE patient_id = $1
    ORDER BY created_at DESC
  `;
  
  const result = await db.query(query, [patientId]);
  return result.rows;
};

const getAllAppointments = async (tenantId, date = null, status = null) => {
  let query = `
    SELECT a.*, 
           p.first_name || ' ' || p.last_name as patient_name,
           u.first_name || ' ' || u.last_name as doctor_name
    FROM appointments a
    LEFT JOIN patients p ON a.patient_id = p.id
    LEFT JOIN users u ON a.doctor_id = u.id
    WHERE a.tenant_id = $1
  `;
  
  const params = [tenantId];
  let paramIndex = 2;
  
  if (date) {
    query += ` AND DATE(a.appointment_date) = $${paramIndex}`;
    params.push(date);
    paramIndex++;
  }
  
  if (status && status !== 'all') {
    query += ` AND a.status = $${paramIndex}`;
    params.push(status);
  }
  
  query += ` ORDER BY a.appointment_date ASC LIMIT 50`;
  
  const result = await db.query(query, params);
  return result.rows;
};

const getRecentTreatments = async (tenantId, limit = 10) => {
  const query = `
    SELECT t.*, 
           tt.name as treatment_type_name, 
           p.first_name || ' ' || p.last_name as patient_name,
           u.first_name || ' ' || u.last_name as doctor_name
    FROM treatments t
    LEFT JOIN treatment_types tt ON t.treatment_type_id = tt.id
    LEFT JOIN patients p ON t.patient_id = p.id
    LEFT JOIN users u ON t.doctor_id = u.id
    WHERE t.tenant_id = $1
    ORDER BY t.created_at DESC
    LIMIT $2
  `;
  
  const result = await db.query(query, [tenantId, limit]);
  return result.rows;
};

const getPendingPayments = async (tenantId) => {
  const query = `
    SELECT i.*, 
           p.first_name || ' ' || p.last_name as patient_name,
           p.phone_number as patient_phone
    FROM invoices i
    LEFT JOIN patients p ON i.patient_id = p.id
    WHERE i.tenant_id = $1 
      AND i.remaining_amount > 0
    ORDER BY i.invoice_date DESC
    LIMIT 50
  `;
  
  const result = await db.query(query, [tenantId]);
  return result.rows;
};

const getRecentConversation = async (userId, patientId, tenantId, secondsAgo = 10) => {
  let query;
  let params;
  
  //  patientId varsa ve yoksa ayrı query'ler
  if (patientId) {
    query = `
      SELECT conversation_id, created_at
      FROM chat_messages 
      WHERE user_id = $1 
        AND patient_id = $2
        AND tenant_id = $3 
        AND created_at > NOW() - INTERVAL '${secondsAgo} seconds'
        AND role = 'system'
      ORDER BY created_at DESC 
      LIMIT 1
    `;
    params = [userId, patientId, tenantId];
  } else {
    //  Genel konuşmalar için (patient_id IS NULL)
    query = `
      SELECT conversation_id, created_at
      FROM chat_messages 
      WHERE user_id = $1 
        AND patient_id IS NULL
        AND tenant_id = $2 
        AND created_at > NOW() - INTERVAL '${secondsAgo} seconds'
        AND role = 'system'
      ORDER BY created_at DESC 
      LIMIT 1
    `;
    params = [userId, tenantId];
  }
  
  const result = await db.query(query, params);
  return result.rows[0] || null;
};

module.exports = {
  // Mesaj işlemleri
  createMessage,
  getMessageHistory,
  getUserMessages,
  
  // Erişim kontrol
  checkAccess,
  checkPatientExists,
  
  // Konuşma işlemleri
  getConversationsList,
  
  // Hasta bilgileri
  getPatientAnamnesis,
  getPatientAppointments,
  getPatientTreatments,
  getPatientTreatmentPlans,
  getPatientLaboratoryRequests,
  getPatientFinancialSummary,
  getPatientPrescriptions,
  getEmergencyContacts,

  getAllAppointments,
  getRecentTreatments,
  getPendingPayments,
  getAllConversationsList,
  getRecentConversation
};