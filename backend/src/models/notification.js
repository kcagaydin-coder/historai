const db = require('../config/db');

const createNotification = async (data) => {
  const cleanContent = data.content 
    ? data.content
        .replace(/[\r\n\t]+/g, ' ')
        .replace(/\s\s+/g, ' ')
        .trim()
    : null;

  const query = `
    INSERT INTO notifications (
      tenant_id, 
      patient_id, 
      appointment_id,
      treatment_id,
      type, 
      notification_type, 
      notification_status, 
      subject, 
      content,
      sent_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, CURRENT_TIMESTAMP)
    RETURNING id, subject, type, notification_status;
  `;

  const values = [
    data.tenant_id,
    data.patient_id,
    data.appointment_id || null,
    data.treatment_id || null,
    data.type,
    data.notification_type || 'email',
    data.notification_status || 'sent',
    data.subject,
    cleanContent
  ];

  const result = await db.query(query, values);
  return result.rows[0];
};

// Tenant'ın bildirim ayarlarını getir
const getSettings = async (tenantId) => {
  const query = `
    SELECT * FROM notification_settings 
    WHERE tenant_id = $1
  `;
  
  const result = await db.query(query, [tenantId]);
  
  // Eğer ayar yoksa default değerler dön
  if (result.rows.length === 0) {
    return {
      appointment_reminder_enabled: true,
      appointment_reminder_hours: 48,
      missed_appointment_enabled: true,
      birthday_notification_enabled: true,
      treatment_reminder_enabled: false,
      treatment_reminder_hours: 48,
      promotions_enabled: false,
      send_email: true,
      send_sms: false,
      smtp_host: 'smtp.resend.com',
      smtp_port: 587,
      smtp_username: 'resend',
      smtp_use_ssl: false
    };
  }
  
  return result.rows[0];
};

// Bildirim ayarlarını oluştur veya güncelle
const upsertSettings = async (tenantId, settings) => {
  const query = `
    INSERT INTO notification_settings (
      tenant_id,
      appointment_reminder_enabled,
      appointment_reminder_hours,
      missed_appointment_enabled,
      birthday_notification_enabled,
      treatment_reminder_enabled,
      treatment_reminder_hours,
      promotions_enabled,
      send_email,
      send_sms,
      smtp_host,
      smtp_port,
      smtp_username,
      smtp_password,
      smtp_from_email,
      smtp_from_name,
      smtp_use_ssl,
      sms_api_key,
      sms_api_hash,
      sms_sender_name
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20)
    ON CONFLICT (tenant_id) 
    DO UPDATE SET
      appointment_reminder_enabled = EXCLUDED.appointment_reminder_enabled,
      appointment_reminder_hours = EXCLUDED.appointment_reminder_hours,
      missed_appointment_enabled = EXCLUDED.missed_appointment_enabled,
      birthday_notification_enabled = EXCLUDED.birthday_notification_enabled,
      treatment_reminder_enabled = EXCLUDED.treatment_reminder_enabled,
      treatment_reminder_hours = EXCLUDED.treatment_reminder_hours,
      promotions_enabled = EXCLUDED.promotions_enabled,
      send_email = EXCLUDED.send_email,
      send_sms = EXCLUDED.send_sms,
      smtp_host = EXCLUDED.smtp_host,
      smtp_port = EXCLUDED.smtp_port,
      smtp_username = EXCLUDED.smtp_username,
      smtp_password = COALESCE(EXCLUDED.smtp_password, notification_settings.smtp_password),
      smtp_from_email = EXCLUDED.smtp_from_email,
      smtp_from_name = EXCLUDED.smtp_from_name,
      smtp_use_ssl = EXCLUDED.smtp_use_ssl,
      sms_api_key = COALESCE(EXCLUDED.sms_api_key, notification_settings.sms_api_key),
      sms_api_hash = COALESCE(EXCLUDED.sms_api_hash, notification_settings.sms_api_hash),
      sms_sender_name = EXCLUDED.sms_sender_name,
      updated_at = CURRENT_TIMESTAMP
    RETURNING *
  `;
  
  const values = [
    tenantId,
    settings.appointment_reminder_enabled ?? true,
    settings.appointment_reminder_hours ?? 48,
    settings.missed_appointment_enabled ?? true,
    settings.birthday_notification_enabled ?? true,
    settings.treatment_reminder_enabled ?? false,
    settings.treatment_reminder_hours ?? 48,
    settings.promotions_enabled ?? false,
    settings.send_email ?? true,
    settings.send_sms ?? false,
    settings.smtp_host || 'smtp.resend.com',
    settings.smtp_port || 587,
    settings.smtp_username || 'resend',
    settings.smtp_password || null,
    settings.smtp_from_email || null,
    settings.smtp_from_name || null,
    settings.smtp_use_ssl ?? false,
    settings.sms_api_key || null,
    settings.sms_api_hash || null,
    settings.sms_sender_name || null
  ];
  
  const result = await db.query(query, values);
  return result.rows[0];
};

// Şablon oluştur
const createTemplate = async (tenantId, templateData) => {
  const query = `
    INSERT INTO notification_templates (
      tenant_id, name, type, subject, content, category, created_by
    ) VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING *
  `;
  
  const result = await db.query(query, [
    tenantId,
    templateData.name,
    templateData.type,
    templateData.subject || null,
    templateData.content,
    templateData.category || 'custom',
    templateData.created_by || null
  ]);
  
  return result.rows[0];
};

// Tenant'ın tüm şablonlarını getir
const getTemplates = async (tenantId) => {
  const query = `
    SELECT 
      t.*,
      CONCAT(u.first_name, ' ', u.last_name) as creator_name
    FROM notification_templates t
    LEFT JOIN users u ON t.created_by = u.id
    WHERE t.tenant_id = $1
    ORDER BY t.created_at DESC
  `;
  
  const result = await db.query(query, [tenantId]);
  return result.rows;
};

// Şablonu güncelle
const updateTemplate = async (id, tenantId, templateData) => {
  const query = `
    UPDATE notification_templates
    SET 
      name = $1,
      type = $2,
      subject = $3,
      content = $4,
      category = $5,
      is_active = $6,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = $7 AND tenant_id = $8
    RETURNING *
  `;
  
  const result = await db.query(query, [
    templateData.name,
    templateData.type,
    templateData.subject || null,
    templateData.content,
    templateData.category || 'custom',
    templateData.is_active ?? true,
    id,
    tenantId
  ]);
  
  return result.rows[0];
};

// Şablonu sil
const deleteTemplate = async (id, tenantId) => {
  const query = `
    DELETE FROM notification_templates
    WHERE id = $1 AND tenant_id = $2
    RETURNING id
  `;
  
  const result = await db.query(query, [id, tenantId]);
  return result.rows[0];
};

// ID ile şablon getir
const getTemplateById = async (id, tenantId) => {
  const query = `
    SELECT * FROM notification_templates
    WHERE id = $1 AND tenant_id = $2
  `;
  
  const result = await db.query(query, [id, tenantId]);
  return result.rows[0];
};

const scheduleNotifications = async (data) => {
  const query = `
    INSERT INTO scheduled_notifications (
      tenant_id, template_id, patient_ids, scheduled_time, status
    ) VALUES ($1, $2, $3, $4, $5)
    RETURNING *
  `;
  
  const result = await db.query(query, [
    data.tenant_id,
    data.template_id,
    data.patient_ids,
    data.scheduled_time,
    data.status
  ]);
  
  return result.rows[0];
};

// Tenant'ın zamanlanmış bildirimlerini getir
const getScheduledNotifications = async (tenantId) => {
  const query = `
    SELECT 
      sn.*,
      nt.name as template_name,
      nt.type as template_type,
      nt.category as template_category
    FROM scheduled_notifications sn
    JOIN notification_templates nt ON sn.template_id = nt.id
    WHERE sn.tenant_id = $1 
      AND sn.status IN ('pending', 'processing')
    ORDER BY sn.scheduled_time ASC
  `;
  
  const result = await db.query(query, [tenantId]);
  return result.rows;
};

// Zamanlanmış bildirimi iptal et
const cancelScheduledNotification = async (id, tenantId) => {
  const query = `
    UPDATE scheduled_notifications
    SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP
    WHERE id = $1 AND tenant_id = $2
    RETURNING *
  `;
  
  const result = await db.query(query, [id, tenantId]);
  return result.rows[0];
};

// Gönderilmesi gereken zamanlanmış bildirimleri getir
const getPendingScheduledNotifications = async () => {
  const query = `
    SELECT 
      sn.*,
      nt.name as template_name,
      nt.type as template_type,
      nt.content as template_content,
      nt.subject as template_subject
    FROM scheduled_notifications sn
    JOIN notification_templates nt ON sn.template_id = nt.id
    WHERE sn.status = 'pending'
      AND sn.scheduled_time <= NOW()
    ORDER BY sn.scheduled_time ASC
  `;
  
  const result = await db.query(query);
  return result.rows;
};

// Zamanlanmış bildirimin durumunu güncelle
const updateScheduledNotificationStatus = async (id, status, sentCount, failedCount, errorMessage = null) => {
  const query = `
    UPDATE scheduled_notifications
    SET 
      status = $2,
      sent_count = $3,
      failed_count = $4,
      error_message = $5,
      executed_at = CURRENT_TIMESTAMP,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = $1
    RETURNING *
  `;
  
  const result = await db.query(query, [id, status, sentCount, failedCount, errorMessage]);
  return result.rows[0];
};

module.exports = {
  createNotification,
  getSettings,
  upsertSettings,
  createTemplate,
  getTemplates,
  updateTemplate,
  deleteTemplate,
  getTemplateById,
  scheduleNotifications,
  getScheduledNotifications,
  cancelScheduledNotification,
  getPendingScheduledNotifications,
  updateScheduledNotificationStatus
};