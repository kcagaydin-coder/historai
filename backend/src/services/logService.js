const db = require('../config/db');

const logActivity = async ({
  tenant_id,
  user_id,
  action_type,
  action_details = {},
  target_id = null,
  target_type = null,
  ip_address = null,
  user_agent = null
}) => {
  try {
    const config = await getLogConfig(tenant_id);

    const safeTenantId = tenant_id || null;
    const safeUserId = user_id || null;

    // Loglama kapalıysa atla
    if (
      (['login', 'logout'].includes(action_type) && !config.login_logout_logging_enabled) ||
      (['view_patient','update_patient','create_patient','delete_patient'].includes(action_type) && !config.patient_access_logging_enabled) ||
      (['create_appointment','update_appointment','delete_appointment'].includes(action_type) && !config.appointment_action_logging_enabled) ||
      (['create_treatment','update_treatment','delete_treatment'].includes(action_type) && !config.treatment_action_logging_enabled) ||
      (['create_transaction','update_transaction','delete_transaction'].includes(action_type) && !config.transaction_action_logging_enabled) ||
      (['create_invoice','update_invoice','delete_invoice'].includes(action_type) && !config.invoice_action_logging_enabled) ||
      (['user_created','user_deleted','user_updated'].includes(action_type) && !config.user_action_logging_enabled)
    ) {
      console.log(`⚠️ ${action_type} logu atlandı (ayarlarda kapalı)`);
      return null;
    }

    const query = `
      INSERT INTO logs.activity_logs (
        tenant_id, user_id, action_type, action_details,
        target_id, target_type, ip_address, user_agent
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `;

    const values = [
      safeTenantId,
      safeUserId,
      action_type,
      JSON.stringify(action_details),
      target_id,
      target_type,
      ip_address,
      user_agent
    ];

    const result = await db.query(query, values);
    console.log(`✅ Log kaydedildi: ${action_type} (tenant: ${safeTenantId}, user: ${safeUserId})`);

    return result.rows[0];
  } catch (error) {
    console.error('❌ Log kaydetme hatası:', error);
    return null;
  }
};


const getActivityLogs = async ({
  tenant_id = null,
  user_id = null,
  user_name = null,
  action_type = null,
  start_date = null,
  end_date = null,
  limit = 100,
  is_master_admin = false
}) => {
  try {
    let query = `
      SELECT 
        al.*,
        CONCAT(u.first_name, ' ', u.last_name) as user_name,
        u.email as user_email,
        c.clinic_name as clinic_name
      FROM logs.activity_logs al
      LEFT JOIN users u ON al.user_id = u.id
      LEFT JOIN tenants c ON al.tenant_id = c.id
      WHERE 1=1
    `;
    
    const values = [];
    let paramIndex = 1;
    
    if (!is_master_admin || tenant_id) {
      query += ` AND al.tenant_id = $${paramIndex}`;
      values.push(tenant_id);
      paramIndex++;
    }
    
    if (user_id) {
      query += ` AND al.user_id = $${paramIndex}`;
      values.push(user_id);
      paramIndex++;
    }

    // Kullanıcı adı filtresi - ILIKE ile case-insensitive arama
    if (user_name && user_name.trim()) {
      query += ` AND (
        CONCAT(u.first_name, ' ', u.last_name) ILIKE $${paramIndex} OR
        u.first_name ILIKE $${paramIndex} OR
        u.last_name ILIKE $${paramIndex}
      )`;
      values.push(`%${user_name.trim()}%`);
      paramIndex++;
    }
    
    if (action_type) {
      query += ` AND al.action_type = $${paramIndex}`;
      values.push(action_type);
      paramIndex++;
    }
    
    if (start_date) {
      query += ` AND DATE(al.created_at) >= $${paramIndex}::date`;
      values.push(start_date);
      paramIndex++;
    }
    
    if (end_date) {
      query += ` AND DATE(al.created_at) <= $${paramIndex}::date`;
      values.push(end_date);
      paramIndex++;
    }
    
    query += ` ORDER BY al.created_at DESC`;

    if (limit && Number(limit) > 0) {
      query += ` LIMIT $${paramIndex}`;
      values.push(limit);
      paramIndex++;
    }
    
    const result = await db.query(query, values);
    return result.rows;
  } catch (error) {
    console.error('Log getirme hatası:', error);
    throw error;
  }
};

// tenant_id NULL olabilir (master admin için)
const getLogConfig = async (tenant_id) => {
  try {
    const query = tenant_id === null
      ? 'SELECT * FROM logs.config WHERE tenant_id IS NULL LIMIT 1'
      : 'SELECT * FROM logs.config WHERE tenant_id = $1 LIMIT 1';
    
    const params = tenant_id === null ? [] : [tenant_id];
    const result = await db.query(query, params); 
    
    if (result.rows.length === 0) {
      const defaultConfig = {
        login_logout_logging_enabled: true,
        patient_access_logging_enabled: true,
        appointment_action_logging_enabled: true,
        treatment_action_logging_enabled: true,
        transaction_action_logging_enabled: true,
        invoice_action_logging_enabled:true,
        user_action_logging_enabled: true,
      };
      
      const insertQuery = `
        INSERT INTO logs.config (
          login_logout_logging_enabled, 
          patient_access_logging_enabled, 
          appointment_action_logging_enabled,
          treatment_action_logging_enabled,
          transaction_action_logging_enabled,
          invoice_action_logging_enabled,
          user_action_logging_enabled,
          tenant_id 
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING *
      `;
      
      const insertResult = await db.query(insertQuery, [
        defaultConfig.login_logout_logging_enabled,
        defaultConfig.patient_access_logging_enabled,
        defaultConfig.appointment_action_logging_enabled,
        defaultConfig.treatment_action_logging_enabled,
        defaultConfig.transaction_action_logging_enabled,
        defaultConfig.invoice_action_logging_enabled,
        defaultConfig.user_action_logging_enabled,
        tenant_id
      ]);
      
      return insertResult.rows[0];
    }
    
    return result.rows[0];
  } catch (error) {
    console.error('Log config getirme/oluşturma hatası:', error);
    throw error;
  }
};

const updateLogConfig = async ({
  login_logout,
  patient_access,
  appointment_action,
  treatment_action,
  transaction_action,
  invoice_action,
  user_action,
  tenant_id 
}) => {
  try {
    const existingConfig = await getLogConfig(tenant_id); 
    
    const whereClause = tenant_id === null 
      ? 'tenant_id IS NULL' 
      : 'tenant_id = $8';
    
    const query = `
      UPDATE logs.config 
      SET 
        login_logout_logging_enabled = $1,
        patient_access_logging_enabled = $2,
        appointment_action_logging_enabled = $3,
        treatment_action_logging_enabled = $4,
        transaction_action_logging_enabled = $5,
        invoice_action_logging_enabled = $6,
        user_action_logging_enabled = $7,
        updated_at = CURRENT_TIMESTAMP
      WHERE ${whereClause}
      RETURNING *
    `;
    
    const values = tenant_id === null
      ? [
          login_logout ?? existingConfig.login_logout_logging_enabled,
          patient_access ?? existingConfig.patient_access_logging_enabled,
          appointment_action ?? existingConfig.appointment_action_logging_enabled,
          treatment_action ?? existingConfig.treatment_action_logging_enabled,
          transaction_action ?? existingConfig.transaction_action_logging_enabled,
          invoice_action ?? existingConfig.invoice_action_logging_enabled,
          user_action ?? existingConfig.user_action_logging_enabled,
        ]
      : [
          login_logout ?? existingConfig.login_logout_logging_enabled,
          patient_access ?? existingConfig.patient_access_logging_enabled,
          appointment_action ?? existingConfig.appointment_action_logging_enabled,
          treatment_action ?? existingConfig.treatment_action_logging_enabled,
          transaction_action ?? existingConfig.transaction_action_logging_enabled,
          invoice_action ?? existingConfig.invoice_action_logging_enabled,
          user_action ?? existingConfig.user_action_logging_enabled,
          tenant_id
        ];
    
    const result = await db.query(query, values); 
    console.log(`✅ Log config güncellendi (tenant_id: ${tenant_id === null ? 'MASTER' : tenant_id})`);
    
    return result.rows[0];
  } catch (error) {
    console.error('Log config güncelleme hatası:', error);
    throw error;
  }
};

const getLogCountByTenant = async (tenant_id) => {
  try {
    const query = 'SELECT COUNT(*) as count FROM logs.activity_logs WHERE tenant_id = $1';
    const result = await db.query(query, [tenant_id]);
    return parseInt(result.rows[0].count);
  } catch (error) {
    console.error('Log sayısı getirme hatası:', error);
    throw error;
  }
};

const getLogCountByUser = async (user_id) => {
  try {
    const query = 'SELECT COUNT(*) as count FROM logs.activity_logs WHERE user_id = $1';
    const result = await db.query(query, [user_id]);
    return parseInt(result.rows[0].count);
  } catch (error) {
    console.error('Kullanıcı log sayısı getirme hatası:', error);
    throw error;
  }
};

const cleanOldLogs = async (days = 90) => {
  try {
    const query = `
      DELETE FROM logs.activity_logs 
      WHERE created_at < NOW() - INTERVAL '${days} days'
      RETURNING COUNT(*) as deleted_count
    `;
    
    const result = await db.query(query);
    console.log(`✅ ${days} günden eski ${result.rowCount} log silindi`);
    
    return result.rowCount;
  } catch (error) {
    console.error('Eski logları temizleme hatası:', error);
    throw error;
  }
};

module.exports = {
  logActivity,
  getActivityLogs,
  getLogConfig,
  updateLogConfig,
  getLogCountByTenant,
  getLogCountByUser,
  cleanOldLogs
};