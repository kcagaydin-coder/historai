const cron = require('node-cron');
const db = require('../config/db');
const emailService = require('./emailService');
const { sendSMSWithSettings } = require('./smsService');
const templateService = require('./templateService');
const notificationSettingsModel = require('../models/notification');

// Kullanıcı bildirim tercihlerini kontrol eden yardımcı fonksiyon
const getUserNotificationPreferences = async (userId) => {
  try {
    const query = `
      SELECT 
        email_notifications,
        sms_notifications,
        appointment_reminders,
        app_updates,
        marketing_emails
      FROM user_notification_preferences
      WHERE user_id = $1
    `;
    const result = await db.query(query, [userId]);
    
    if (result.rows.length === 0) {
      // Varsayılan değerler (tercihleri henüz ayarlanmamış)
      return {
        email_notifications: true,
        sms_notifications: true,
        appointment_reminders: true,
        app_updates: false,
        marketing_emails: false
      };
    }
    
    return result.rows[0];
  } catch (error) {
    console.error('Kullanıcı bildirimleri alınamadı:', error);
    return null;
  }
};

// Kullanıcıya bildirim gönderen yardımcı fonksiyon
const sendUserNotification = async (user, content, subject, tenantId, notificationType, appointmentId = null, treatmentId = null) => {
  const prefs = await getUserNotificationPreferences(user.id);
  
  if (!prefs || !prefs.appointment_reminders) {
    console.log(`👤 Kullanıcı ${user.email} bildirim tercihlerini kapatmış`);
    return;
  }
  
  // Email gönderimi
  if (prefs.email_notifications && user.email && user.email_verified) {
    try {
      await emailService.sendEmail(user.email, subject, content);
      console.log(`✅ Kullanıcıya email gönderildi: ${user.email}`);
    } catch (error) {
      console.error(`❌ Kullanıcıya email gönderilemedi (${user.email}):`, error.message);
    }
  }
  
  // SMS gönderimi
  if (prefs.sms_notifications && user.phone_number) {
    try {
      const smsContent = content.replace(/<[^>]*>/g, ''); // HTML taglerini temizle
      const smsResult = await sendSMSWithSettings(tenantId, user.phone_number, smsContent);
      
      if (smsResult.success) {
        console.log(`✅ Kullanıcıya SMS gönderildi: ${user.phone_number}`);
      }
    } catch (error) {
      console.error(`❌ Kullanıcıya SMS gönderilemedi (${user.phone_number}):`, error.message);
    }
  }
};

// Randevu hatırlatmaları (her saat başı)
const runAppointmentReminders = async () => {
  try {
    console.log('🔔 Randevu hatırlatmaları kontrol ediliyor...');
    
    const tenantsQuery = `
      SELECT DISTINCT tenant_id, appointment_reminder_hours, send_email, send_sms 
      FROM notification_settings 
      WHERE appointment_reminder_enabled = true 
        AND (send_email = true OR send_sms = true)
    `;
    const tenantsResult = await db.query(tenantsQuery);
    
    for (const tenant of tenantsResult.rows) {
      const hours = tenant.appointment_reminder_hours || 48;
      
      const tenantInfoQuery = `SELECT clinic_name FROM tenants WHERE id = $1`;
      const tenantInfo = await db.query(tenantInfoQuery, [tenant.tenant_id]);
      const clinicName = tenantInfo.rows[0]?.clinic_name || 'HistorAI Clinic';
      
      const now = new Date();
      const reminderWindowStart = new Date(now.getTime() + (hours * 60 * 60 * 1000));
      const reminderWindowEnd = new Date(reminderWindowStart.getTime() + (60 * 60 * 1000));
      
      const appointmentsQuery = `
        SELECT 
          a.id, a.appointment_date, a.patient_id, a.tenant_id, a.doctor_id,
          p.first_name, p.last_name, p.email, p.phone_number,
          u.first_name as doctor_first_name, u.last_name as doctor_last_name,
          u.email as doctor_email, u.phone_number as doctor_phone, u.email_verified as doctor_email_verified
        FROM appointments a
        JOIN patients p ON a.patient_id = p.id
        LEFT JOIN users u ON a.doctor_id = u.id
        WHERE a.tenant_id = $1 
          AND a.status = 'scheduled'
          AND a.appointment_date BETWEEN $2 AND $3
          AND (
            (p.email IS NOT NULL AND $4 = true) OR 
            (p.phone_number IS NOT NULL AND $5 = true)
          )
          AND NOT EXISTS (
            SELECT 1 FROM notifications nl 
            WHERE nl.appointment_id = a.id 
              AND nl.type = 'APPOINTMENT_REMINDER'
              AND nl.notification_status = 'sent'
          )
      `;
      
      console.log(`📅 Tenant ${tenant.tenant_id}: ${hours} saat öncesi hatırlatma kontrolü`);
      
      const appointments = await db.query(appointmentsQuery, [
        tenant.tenant_id, 
        reminderWindowStart, 
        reminderWindowEnd,
        tenant.send_email,
        tenant.send_sms
      ]);
      
      console.log(`📋 ${appointments.rows.length} randevu bulundu`);
      
      for (const appointment of appointments.rows) {
        const doctorName = `${appointment.doctor_first_name || ''} ${appointment.doctor_last_name || ''}`.trim() || 'Doktorunuz';
        
        const appointmentWithClinic = {
          ...appointment,
          clinic_name: clinicName,
          doctor_name: doctorName
        };
        
        // HASTAYA BİLDİRİM
        if (tenant.send_email && appointment.email) {
          try {
            const { subject, content } = await templateService.generateAppointmentReminder(
              tenant.tenant_id,
              appointmentWithClinic,
              'email'
            );
            
            await emailService.sendEmail(appointment.email, subject, content);
            
            await notificationSettingsModel.createNotification({
              tenant_id: tenant.tenant_id,
              patient_id: appointment.patient_id,
              appointment_id: appointment.id,
              type: 'APPOINTMENT_REMINDER',
              notification_type: 'email',
              notification_status: 'sent',
              subject,
              content
            });
            
            console.log(`Email randevu hatırlatma gönderildi (Hasta): ${appointment.email}`);
          } catch (error) {
            console.error(`Email gönderilemedi (${appointment.email}):`, error.message);
          }
        }
        
        if (tenant.send_sms && appointment.phone_number) {
          try {
            const { content } = await templateService.generateAppointmentReminder(
              tenant.tenant_id,
              appointmentWithClinic,
              'sms'
            );
            
            const smsResult = await sendSMSWithSettings(
              tenant.tenant_id,
              appointment.phone_number,
              content
            );
            
            if (smsResult.success) {
              await notificationSettingsModel.createNotification({
                tenant_id: tenant.tenant_id,
                patient_id: appointment.patient_id,
                appointment_id: appointment.id,
                type: 'APPOINTMENT_REMINDER',
                notification_type: 'sms',
                notification_status: 'sent',
                subject: null,
                content
              });
              
              console.log(`SMS randevu hatırlatma gönderildi (Hasta): ${appointment.phone_number}`);
            } else {
              console.error(`SMS gönderilemedi (${appointment.phone_number}):`, smsResult.error);
            }
          } catch (error) {
            console.error(`SMS gönderme hatası (${appointment.phone_number}):`, error.message);
          }
        }
        
        // DOKTORA/KULLANICIYA BİLDİRİM
        if (appointment.doctor_id) {
          const userInfo = {
            id: appointment.doctor_id,
            email: appointment.doctor_email,
            phone_number: appointment.doctor_phone,
            email_verified: appointment.doctor_email_verified
          };
          
          const patientName = `${appointment.first_name} ${appointment.last_name}`;
          const appointmentDate = new Date(appointment.appointment_date).toLocaleDateString('tr-TR', {
            day: '2-digit', month: 'long', year: 'numeric'
          });
          const appointmentTime = new Date(appointment.appointment_date).toLocaleTimeString('tr-TR', {
            hour: '2-digit', minute: '2-digit'
          });
          
          //kullanıcıya mesaj giden şablon htmli
          const userSubject = `Randevu Hatırlatması: ${patientName}`;
          const userContent = `
          <div style="font-family: Arial, Helvetica, sans-serif; background-color:#f5f6f8; padding:20px;">
            <div style="max-width:600px; margin:0 auto; background:#ffffff; border-radius:8px; overflow:hidden;">
              
              <!-- Header -->
              <div style="background:#2f80ed; color:#ffffff; padding:20px;">
                <h2 style="margin:0; font-size:20px;">Randevu Hatırlatması</h2>
              </div>
        
              <!-- Content -->
              <div style="padding:20px; color:#333;">
                <p style="font-size:14px;">Merhaba <strong>Dr. ${doctorName}</strong>,</p>
        
                <p style="font-size:14px; line-height:1.6;">
                  <strong>${patientName}</strong> isimli hastanızın yaklaşan randevu bilgileri aşağıdadır:
                </p>
        
                <table style="width:100%; border-collapse:collapse; margin:15px 0;">
                  <tr>
                    <td style="padding:10px; background:#f0f4ff; font-weight:bold; width:120px;">Tarih</td>
                    <td style="padding:10px;">${appointmentDate}</td>
                  </tr>
                  <tr>
                    <td style="padding:10px; background:#f0f4ff; font-weight:bold;">Saat</td>
                    <td style="padding:10px;">${appointmentTime}</td>
                  </tr>
                  <tr>
                    <td style="padding:10px; background:#f0f4ff; font-weight:bold;">Hasta</td>
                    <td style="padding:10px;">${patientName}</td>
                  </tr>
                </table>
        
                <p style="font-size:14px; margin-top:20px;">
                  Randevuya zamanında katılımınız için teşekkür eder, iyi çalışmalar dileriz.
                </p>
              </div>
        
              <!-- Footer -->
              <div style="background:#fafafa; padding:15px; text-align:center; font-size:12px; color:#777;">
                ${clinicName}
              </div>
        
            </div>
          </div>
        `;        
          
          await sendUserNotification(
            userInfo,
            userContent,
            userSubject,
            tenant.tenant_id,
            'APPOINTMENT_REMINDER',
            appointment.id,
            null
          );
        }
      }
    }
  } catch (error) {
    console.error('Randevu hatırlatma servisi hatası:', error);
  }
};

// Kaçırılan randevular (her 30 dakikada)
const runMissedAppointments = async () => {
  try {
    console.log('📭 Kaçırılan randevular kontrol ediliyor...');
    
    const tenantsQuery = `
      SELECT DISTINCT tenant_id, send_email, send_sms 
      FROM notification_settings 
      WHERE missed_appointment_enabled = true 
        AND (send_email = true OR send_sms = true)
    `;
    const tenantsResult = await db.query(tenantsQuery);
    
    const now = new Date();
    const twentyFourHoursAgo = new Date(now.getTime() - (24 * 60 * 60 * 1000));
    
    for (const tenant of tenantsResult.rows) {
      const tenantInfoQuery = `SELECT clinic_name FROM tenants WHERE id = $1`;
      const tenantInfo = await db.query(tenantInfoQuery, [tenant.tenant_id]);
      const clinicName = tenantInfo.rows[0]?.clinic_name || 'HistorAI Clinic';
      
      const missedQuery = `
        SELECT 
          a.id, a.appointment_date, a.patient_id, a.tenant_id, a.doctor_id,
          p.first_name, p.last_name, p.email, p.phone_number,
          u.first_name as doctor_first_name, u.last_name as doctor_last_name,
          u.email as doctor_email, u.phone_number as doctor_phone, u.email_verified as doctor_email_verified
        FROM appointments a
        JOIN patients p ON a.patient_id = p.id
        LEFT JOIN users u ON a.doctor_id = u.id
        WHERE a.tenant_id = $1 
          AND a.status IN ('scheduled', 'waiting')
          AND a.appointment_date < $2
          AND a.appointment_date >= $3
          AND (
            (p.email IS NOT NULL AND $4 = true) OR 
            (p.phone_number IS NOT NULL AND $5 = true)
          )
          AND NOT EXISTS (
            SELECT 1 FROM notifications nl 
            WHERE nl.appointment_id = a.id 
              AND nl.type = 'MISSED_APPOINTMENT'
              AND nl.notification_status = 'sent'
          )
      `;

      const missed = await db.query(missedQuery, [
        tenant.tenant_id, 
        now, 
        twentyFourHoursAgo,
        tenant.send_email,
        tenant.send_sms
      ]);
      
      console.log(`📋 ${missed.rows.length} kaçırılan randevu bulundu`);
      
      for (const appointment of missed.rows) {
        const doctorName = `${appointment.doctor_first_name || ''} ${appointment.doctor_last_name || ''}`.trim() || 'Doktorunuz';
        
        const appointmentWithClinic = {
          ...appointment,
          clinic_name: clinicName,
          doctor_name: doctorName
        };
        
        // HASTAYA BİLDİRİM
        if (tenant.send_email && appointment.email) {
          try {
            const { subject, content } = await templateService.generateMissedAppointment(
              tenant.tenant_id,
              appointmentWithClinic,
              'email'
            );
            
            await emailService.sendEmail(appointment.email, subject, content);
            
            await notificationSettingsModel.createNotification({
              tenant_id: tenant.tenant_id,
              patient_id: appointment.patient_id,
              appointment_id: appointment.id,
              type: 'MISSED_APPOINTMENT',
              notification_type: 'email',
              notification_status: 'sent',
              subject,
              content
            });
            
            console.log(`Email kaçırılan randevu bildirimi gönderildi (Hasta): ${appointment.email}`);
          } catch (error) {
            console.error(`Email gönderilemedi (${appointment.email}):`, error.message);
          }
        }
        
        if (tenant.send_sms && appointment.phone_number) {
          try {
            const { content } = await templateService.generateMissedAppointment(
              tenant.tenant_id,
              appointmentWithClinic,
              'sms'
            );
            
            const smsResult = await sendSMSWithSettings(
              tenant.tenant_id,
              appointment.phone_number,
              content
            );
            
            if (smsResult.success) {
              await notificationSettingsModel.createNotification({
                tenant_id: tenant.tenant_id,
                patient_id: appointment.patient_id,
                appointment_id: appointment.id,
                type: 'MISSED_APPOINTMENT',
                notification_type: 'sms',
                notification_status: 'sent',
                subject: null,
                content
              });
              
              console.log(`SMS kaçırılan randevu bildirimi gönderildi (Hasta): ${appointment.phone_number}`);
            }
          } catch (error) {
            console.error(`SMS gönderme hatası (${appointment.phone_number}):`, error.message);
          }
        }
        
        // DOKTORA/KULLANICIYA BİLDİRİM
        if (appointment.doctor_id) {
          const userInfo = {
            id: appointment.doctor_id,
            email: appointment.doctor_email,
            phone_number: appointment.doctor_phone,
            email_verified: appointment.doctor_email_verified
          };
          
          const patientName = `${appointment.first_name} ${appointment.last_name}`;
          const appointmentDate = new Date(appointment.appointment_date).toLocaleDateString('tr-TR', {
            day: '2-digit', month: 'long', year: 'numeric'
          });
          const appointmentTime = new Date(appointment.appointment_date).toLocaleTimeString('tr-TR', {
            hour: '2-digit', minute: '2-digit'
          });

          const userSubject = `Kaçırılan Randevu: ${patientName}`;
          const userContent = `
          <div style="font-family: Arial, Helvetica, sans-serif; background-color:#f5f6f8; padding:20px;">
            <div style="max-width:600px; margin:0 auto; background:#ffffff; border-radius:8px; overflow:hidden;">
              
              <!-- Header -->
              <div style="background:#e74c3c; color:#ffffff; padding:20px;">
                <h2 style="margin:0; font-size:20px;">Kaçırılan Randevu Bildirimi</h2>
              </div>
        
              <!-- Content -->
              <div style="padding:20px; color:#333;">
                <p style="font-size:14px;">
                  Merhaba <strong>Dr. ${doctorName}</strong>,
                </p>
        
                <p style="font-size:14px; line-height:1.6;">
                  <strong>${patientName}</strong> isimli hasta planlanan randevusuna katılım sağlamamıştır.
                </p>
        
                <table style="width:100%; border-collapse:collapse; margin:15px 0;">
                  <tr>
                    <td style="padding:10px; background:#fdecea; font-weight:bold; width:120px;">
                      Tarih
                    </td>
                    <td style="padding:10px;">
                      ${appointmentDate}
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:10px; background:#fdecea; font-weight:bold;">
                      Saat
                    </td>
                    <td style="padding:10px;">
                      ${appointmentTime}
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:10px; background:#fdecea; font-weight:bold;">
                      Hasta
                    </td>
                    <td style="padding:10px;">
                      ${patientName}
                    </td>
                  </tr>
                </table>
        
                <p style="font-size:14px; margin-top:20px;">
                  Lütfen hasta ile iletişime geçerek gerekli bilgilendirmeyi yapınız.
                </p>
              </div>
        
              <!-- Footer -->
              <div style="background:#fafafa; padding:15px; text-align:center; font-size:12px; color:#777;">
                ${clinicName}
              </div>
        
            </div>
          </div>
        `;        
          
          await sendUserNotification(
            userInfo,
            userContent,
            userSubject,
            tenant.tenant_id,
            'MISSED_APPOINTMENT',
            appointment.id,
            null
          );
        }
        
        // Randevu durumunu güncelle
        await db.query('UPDATE appointments SET status = $1 WHERE id = $2', ['missed', appointment.id]);
      }
    }
  } catch (error) {
    console.error('Kaçırılan randevu servisi hatası:', error);
  }
};

// Doğum günü bildirimleri (her gün 09:00)
const runBirthdayNotifications = async () => {
  try {
    console.log('🎂 Doğum günü bildirimleri kontrol ediliyor...');
    
    const tenantsQuery = `
      SELECT DISTINCT tenant_id, send_email, send_sms 
      FROM notification_settings 
      WHERE birthday_notification_enabled = true 
        AND (send_email = true OR send_sms = true)
    `;
    const tenantsResult = await db.query(tenantsQuery);
    
    const today = new Date();
    const todayMonth = today.getMonth() + 1;
    const todayDay = today.getDate();

    for (const tenant of tenantsResult.rows) {
      const tenantInfoQuery = `SELECT clinic_name FROM tenants WHERE id = $1`;
      const tenantInfo = await db.query(tenantInfoQuery, [tenant.tenant_id]);
      const clinicName = tenantInfo.rows[0]?.clinic_name || 'HistorAI Clinic';

      const birthdayQuery = `
        SELECT id, first_name, last_name, email, phone_number, birth_date, tenant_id
        FROM patients
        WHERE tenant_id = $1 
          AND (
            (email IS NOT NULL AND $4 = true) OR 
            (phone_number IS NOT NULL AND $5 = true)
          )
          AND EXTRACT(MONTH FROM birth_date) = $2
          AND EXTRACT(DAY FROM birth_date) = $3
          AND NOT EXISTS (
            SELECT 1 FROM notifications nl 
            WHERE nl.patient_id = patients.id 
              AND nl.type = 'BIRTHDAY'
              AND nl.notification_status = 'sent'
              AND DATE(nl.created_at) = CURRENT_DATE
          )
      `;
      
      const birthdays = await db.query(birthdayQuery, [
        tenant.tenant_id, 
        todayMonth, 
        todayDay,
        tenant.send_email,
        tenant.send_sms
      ]);
      
      console.log(`📋 ${birthdays.rows.length} doğum günü bulundu`);
      
      for (const patient of birthdays.rows) {
        const patientWithClinic = {
          ...patient,
          clinic_name: clinicName
        };
        
        // HASTAYA BİLDİRİM
        if (tenant.send_email && patient.email) {
          try {
            const { subject, content } = await templateService.generateBirthdayGreeting(
              tenant.tenant_id,
              patientWithClinic,
              'email'
            );
            
            await emailService.sendEmail(patient.email, subject, content);
            
            await notificationSettingsModel.createNotification({
              tenant_id: tenant.tenant_id,
              patient_id: patient.id,
              type: 'BIRTHDAY',
              notification_type: 'email',
              notification_status: 'sent',
              subject,
              content
            });
            
            console.log(`Email doğum günü kutlaması gönderildi: ${patient.email}`);
          } catch (error) {
            console.error(`Email gönderilemedi (${patient.email}):`, error.message);
          }
        }
        
        if (tenant.send_sms && patient.phone_number) {
          try {
            const { content } = await templateService.generateBirthdayGreeting(
              tenant.tenant_id,
              patientWithClinic,
              'sms'
            );
            
            const smsResult = await sendSMSWithSettings(
              tenant.tenant_id,
              patient.phone_number,
              content
            );
            
            if (smsResult.success) {
              await notificationSettingsModel.createNotification({
                tenant_id: tenant.tenant_id,
                patient_id: patient.id,
                type: 'BIRTHDAY',
                notification_type: 'sms',
                notification_status: 'sent',
                subject: null,
                content
              });
              
              console.log(`SMS doğum günü kutlaması gönderildi: ${patient.phone_number}`);
            }
          } catch (error) {
            console.error(`SMS gönderme hatası (${patient.phone_number}):`, error.message);
          }
        }
      }
    }
  } catch (error) {
    console.error('Doğum günü bildirimi servisi hatası:', error);
  }
};

// Tedavi hatırlatmaları (Her gün 10:00)
const runTreatmentReminders = async () => {
  try {
    console.log('💊 Tedavi hatırlatmaları kontrol ediliyor...');
    
    const tenantsQuery = `
      SELECT DISTINCT tenant_id, treatment_reminder_hours, send_email, send_sms 
      FROM notification_settings 
      WHERE treatment_reminder_enabled = true 
        AND (send_email = true OR send_sms = true)
    `;
    const tenantsResult = await db.query(tenantsQuery);
    
    for (const tenant of tenantsResult.rows) {
      const hours = tenant.treatment_reminder_hours || 48;
      
      const tenantInfoQuery = `SELECT clinic_name FROM tenants WHERE id = $1`;
      const tenantInfo = await db.query(tenantInfoQuery, [tenant.tenant_id]);
      const clinicName = tenantInfo.rows[0]?.clinic_name || 'HistorAI Clinic';
      
      const now = new Date();
      const reminderWindowStart = new Date(now.getTime() + (hours * 60 * 60 * 1000));
      const reminderWindowEnd = new Date(reminderWindowStart.getTime() + (24 * 60 * 60 * 1000));
      
      const treatmentsQuery = `
        SELECT 
          t.id, t.treatment_date, t.control_date, t.patient_id, t.tenant_id,
          t.treatment_type_id, t.description, t.tooth_number, t.doctor_id,
          p.first_name, p.last_name, p.email, p.phone_number,
          u.first_name as doctor_first_name, u.last_name as doctor_last_name,
          u.email as doctor_email, u.phone_number as doctor_phone, u.email_verified as doctor_email_verified,
          tt.name as treatment_type_name
        FROM treatments t
        JOIN patients p ON t.patient_id = p.id
        LEFT JOIN users u ON t.doctor_id = u.id
        LEFT JOIN treatment_types tt ON t.treatment_type_id = tt.id
        WHERE t.tenant_id = $1 
          AND t.status = 'planned'
          AND (
            (t.treatment_date IS NOT NULL AND t.treatment_date BETWEEN $2 AND $3)
            OR
            (t.control_date IS NOT NULL AND t.control_date BETWEEN $2 AND $3)
          )
          AND (
            (p.email IS NOT NULL AND $4 = true) OR 
            (p.phone_number IS NOT NULL AND $5 = true)
          )
          AND NOT EXISTS (
            SELECT 1 FROM notifications nl 
            WHERE nl.treatment_id = t.id 
              AND nl.type = 'TREATMENT_REMINDER'
              AND nl.notification_status = 'sent'
              AND nl.created_at > NOW() - INTERVAL '7 days'
          )
      `;
      
      const treatments = await db.query(treatmentsQuery, [
        tenant.tenant_id, 
        reminderWindowStart, 
        reminderWindowEnd,
        tenant.send_email,
        tenant.send_sms
      ]);
      
      console.log(`📋 ${treatments.rows.length} tedavi bulundu`);
      
      for (const treatment of treatments.rows) {
        const doctorName = `${treatment.doctor_first_name || ''} ${treatment.doctor_last_name || ''}`.trim() || 'Doktorunuz';
        
        const treatmentWithClinic = {
          ...treatment,
          clinic_name: clinicName,
          doctor_name: doctorName
        };
        
        // HASTAYA BİLDİRİM
        if (tenant.send_email && treatment.email) {
          try {
            const { subject, content } = await templateService.generateTreatmentReminder(
              tenant.tenant_id,
              treatmentWithClinic,
              'email'
            );
            
            await emailService.sendEmail(treatment.email, subject, content);
            
            await notificationSettingsModel.createNotification({
              tenant_id: tenant.tenant_id,
              patient_id: treatment.patient_id,
              treatment_id: treatment.id,
              type: 'TREATMENT_REMINDER',
              notification_type: 'email',
              notification_status: 'sent',
              subject,
              content
            });
            
            console.log(`Email tedavi hatırlatma gönderildi (Hasta): ${treatment.email}`);
          } catch (error) {
            console.error(`Email gönderilemedi (${treatment.email}):`, error.message);
          }
        }
        
        if (tenant.send_sms && treatment.phone_number) {
          try {
            const { content } = await templateService.generateTreatmentReminder(
              tenant.tenant_id,
              treatmentWithClinic,
              'sms'
            );
            
            const smsResult = await sendSMSWithSettings(
              tenant.tenant_id,
              treatment.phone_number,
              content
            );
            
            if (smsResult.success) {
              await notificationSettingsModel.createNotification({
                tenant_id: tenant.tenant_id,
                patient_id: treatment.patient_id,
                treatment_id: treatment.id,
                type: 'TREATMENT_REMINDER',
                notification_type: 'sms',
                notification_status: 'sent',
                subject: null,
                content
              });
              
              console.log(`SMS tedavi hatırlatma gönderildi (Hasta): ${treatment.phone_number}`);
            }
          } catch (error) {
            console.error(`SMS gönderme hatası (${treatment.phone_number}):`, error.message);
          }
        }
        
        // DOKTORA/KULLANICIYA BİLDİRİM
        if (treatment.doctor_id) {
          const userInfo = {
            id: treatment.doctor_id,
            email: treatment.doctor_email,
            phone_number: treatment.doctor_phone,
            email_verified: treatment.doctor_email_verified
          };
          
          const patientName = `${treatment.first_name} ${treatment.last_name}`;
          const treatmentDate = treatment.treatment_date 
            ? new Date(treatment.treatment_date).toLocaleDateString('tr-TR', { day: '2-digit', month: 'long', year: 'numeric' })
            : 'Belirtilmemiş';
          
          const userSubject = `Tedavi Hatırlatması: ${patientName}`;
          const userContent = `
          <div style="font-family: Arial, Helvetica, sans-serif; background-color:#f5f6f8; padding:20px;">
            <div style="max-width:600px; margin:0 auto; background:#ffffff; border-radius:8px; overflow:hidden;">
              
              <!-- Header -->
              <div style="background:#27ae60; color:#ffffff; padding:20px;">
                <h2 style="margin:0; font-size:20px;">Tedavi Hatırlatması</h2>
              </div>
        
              <!-- Content -->
              <div style="padding:20px; color:#333;">
                <p style="font-size:14px;">
                  Merhaba <strong>Dr. ${doctorName}</strong>,
                </p>
        
                <p style="font-size:14px; line-height:1.6;">
                  <strong>${patientName}</strong> isimli hastanızın yaklaşan tedavi bilgileri aşağıda yer almaktadır:
                </p>
        
                <table style="width:100%; border-collapse:collapse; margin:15px 0;">
                  <tr>
                    <td style="padding:10px; background:#eafaf1; font-weight:bold; width:140px;">
                      Tedavi Türü
                    </td>
                    <td style="padding:10px;">
                      ${treatment.treatment_type_name || 'Belirtilmemiş'}
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:10px; background:#eafaf1; font-weight:bold;">
                      Tarih
                    </td>
                    <td style="padding:10px;">
                      ${treatmentDate}
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:10px; background:#eafaf1; font-weight:bold;">
                      Diş No
                    </td>
                    <td style="padding:10px;">
                      ${treatment.tooth_number || '-'}
                    </td>
                  </tr>
                </table>
        
                <p style="font-size:14px; margin-top:20px;">
                  Planlanan tedavi için bilginize sunar, iyi çalışmalar dileriz.
                </p>
              </div>
        
              <!-- Footer -->
              <div style="background:#fafafa; padding:15px; text-align:center; font-size:12px; color:#777;">
                ${clinicName}
              </div>
        
            </div>
          </div>
        `;        
          
          await sendUserNotification(
            userInfo,
            userContent,
            userSubject,
            tenant.tenant_id,
            'TREATMENT_REMINDER',
            null,
            treatment.id
          );
        }
      }
    }
  } catch (error) {
    console.error('Tedavi hatırlatma servisi hatası:', error);
  }
};

// Promosyon bildirimleri
const runPromotionNotifications = async () => {
  try {
    console.log('📢 Promosyon bildirimleri kontrol ediliyor...');

    // Tenant ayarlarını getir
    const tenantsQuery = `
      SELECT 
        tenant_id,
        send_email,
        send_sms
      FROM notification_settings
      WHERE promotions_enabled = true
        AND (send_email = true OR send_sms = true)
    `;

    const tenants = await db.query(tenantsQuery);

    for (const tenant of tenants.rows) {
      const tenantInfoQuery = `SELECT clinic_name FROM tenants WHERE id = $1`;
      const tenantInfo = await db.query(tenantInfoQuery, [tenant.tenant_id]);
      const clinicName = tenantInfo.rows[0]?.clinic_name || 'HistorAI Clinic';
      
      if (tenant.send_email) {
        const emailTemplatesQuery = `
          SELECT id, subject, content
          FROM notification_templates
          WHERE tenant_id = $1
            AND category = 'promotion'
            AND type = 'email'
            AND is_active = true
        `;
        
        const emailTemplates = await db.query(emailTemplatesQuery, [tenant.tenant_id]);
        
        for (const template of emailTemplates.rows) {
          // Bu template için email almamış hastaları bul
          const patientsQuery = `
            SELECT id, first_name, last_name, email
            FROM patients
            WHERE tenant_id = $1
              AND email IS NOT NULL
              AND NOT EXISTS (
                SELECT 1 FROM notifications n
                WHERE n.patient_id = patients.id
                  AND n.type = 'PROMOTION'
                  AND n.notification_type = 'email'
                  AND DATE_TRUNC('month', n.created_at) = DATE_TRUNC('month', CURRENT_DATE)
              )
          `;

          const patients = await db.query(patientsQuery, [tenant.tenant_id]);

          for (const patient of patients.rows) {
            try {
              const placeholders = {
                patient_name: `${patient.first_name} ${patient.last_name}`,
                first_name: patient.first_name,
                clinic_name: clinicName
              };

              const subject = templateService.replacePlaceholders(
                template.subject || 'Özel Kampanya',
                placeholders
              );
              
              const content = templateService.replacePlaceholders(
                template.content,
                placeholders
              );

              const wrappedContent = templateService.wrapInHtmlTemplate(
                content,
                subject,
                clinicName
              );
              
              await emailService.sendEmail(patient.email, subject, wrappedContent);

              await notificationSettingsModel.createNotification({
                tenant_id: tenant.tenant_id,
                patient_id: patient.id,
                type: 'PROMOTION',
                notification_type: 'email',
                notification_status: 'sent',
                subject,
                content,
                sent_at: new Date()
              });

              console.log(`✅ Email promosyon gönderildi: ${patient.email}`);
            } catch (err) {
              console.error(`❌ Email promosyon hatası (${patient.email}):`, err.message);
            }
          }
        }
      }
      
      // SMS ŞABLONLARINI İŞLE
      if (tenant.send_sms) {
        const smsTemplatesQuery = `
          SELECT id, content
          FROM notification_templates
          WHERE tenant_id = $1
            AND category = 'promotion'
            AND type = 'sms'
            AND is_active = true
        `;
        
        const smsTemplates = await db.query(smsTemplatesQuery, [tenant.tenant_id]);
        
        for (const template of smsTemplates.rows) {
          // Bu template için SMS almamış hastaları bul
          const patientsQuery = `
            SELECT id, first_name, last_name, phone_number
            FROM patients
            WHERE tenant_id = $1
              AND phone_number IS NOT NULL
              AND NOT EXISTS (
                SELECT 1 FROM notifications n
                WHERE n.patient_id = patients.id
                  AND n.type = 'PROMOTION'
                  AND n.notification_type = 'sms'
                  AND DATE_TRUNC('month', n.created_at) = DATE_TRUNC('month', CURRENT_DATE)
              )
          `;

          const patients = await db.query(patientsQuery, [tenant.tenant_id]);

          for (const patient of patients.rows) {
            try {
              const placeholders = {
                patient_name: `${patient.first_name} ${patient.last_name}`,
                first_name: patient.first_name,
                clinic_name: clinicName
              };

              const content = templateService.replacePlaceholders(
                template.content,
                placeholders
              );
              
              const smsResult = await sendSMSWithSettings(
                tenant.tenant_id,
                patient.phone_number,
                content
              );
              
              if (smsResult.success) {
                await notificationSettingsModel.createNotification({
                  tenant_id: tenant.tenant_id,
                  patient_id: patient.id,
                  type: 'PROMOTION',
                  notification_type: 'sms',
                  notification_status: 'sent',
                  subject: null,
                  content,
                  sent_at: new Date()
                });

                console.log(`✅ SMS promosyon gönderildi: ${patient.phone_number}`);
              } else {
                console.error(`❌ SMS promosyon hatası (${patient.phone_number}):`, smsResult.error);
              }
            } catch (err) {
              console.error(`❌ SMS promosyon hatası (${patient.phone_number}):`, err.message);
            }
          }
        }
      }
    }
    
    console.log('✅ Promosyon bildirimleri tamamlandı');
  } catch (error) {
    console.error('❌ Promosyon servisi hatası:', error);
  }
};

// Özel şablon bildirimleri
const runCustomNotifications = async () => {
  try {
    console.log('📢 Özel şablon bildirimleri kontrol ediliyor...');

    const tenantsQuery = `
      SELECT 
        ns.tenant_id,
        ns.send_email,
        ns.send_sms,
        nt.id as template_id,
        nt.type as template_type,
        nt.subject,
        nt.content
      FROM notification_settings ns
      JOIN notification_templates nt 
        ON nt.tenant_id = ns.tenant_id
      WHERE (ns.send_email = true OR ns.send_sms = true)
        AND nt.category = 'custom'
        AND nt.is_active = true
    `;

    const tenants = await db.query(tenantsQuery);

    for (const tenant of tenants.rows) {
      const tenantInfoQuery = `SELECT clinic_name FROM tenants WHERE id = $1`;
      const tenantInfo = await db.query(tenantInfoQuery, [tenant.tenant_id]);
      const clinicName = tenantInfo.rows[0]?.clinic_name || 'HistorAI Clinic';
      
      const shouldSendEmail = tenant.send_email && tenant.template_type === 'email';
      const shouldSendSMS = tenant.send_sms && tenant.template_type === 'sms';
      
      const patientsQuery = `
        SELECT id, first_name, last_name, email, phone_number
        FROM patients
        WHERE tenant_id = $1
          AND (
            (email IS NOT NULL AND $2 = true) OR 
            (phone_number IS NOT NULL AND $3 = true)
          )
          AND NOT EXISTS (
            SELECT 1 FROM notifications n
            WHERE n.patient_id = patients.id
              AND n.type = 'CUSTOM'
              AND n.notification_type = $4
              AND DATE(n.created_at) = CURRENT_DATE
          )
      `;

      const patients = await db.query(patientsQuery, [
        tenant.tenant_id,
        shouldSendEmail,
        shouldSendSMS,
        tenant.template_type
      ]);

      for (const patient of patients.rows) {
        const placeholders = {
          patient_name: `${patient.first_name} ${patient.last_name}`,
          first_name: patient.first_name,
          clinic_name: clinicName
        };

        const content = templateService.replacePlaceholders(tenant.content, placeholders);

        if (shouldSendEmail && patient.email) {
          try {
            const subject = tenant.subject
              ? templateService.replacePlaceholders(tenant.subject, placeholders)
              : 'Bilgilendirme';

            const wrappedContent = templateService.wrapInHtmlTemplate(
              content,
              subject,
              clinicName
            );
            
            await emailService.sendEmail(patient.email, subject, wrappedContent);

            await notificationSettingsModel.createNotification({
              tenant_id: tenant.tenant_id,
              patient_id: patient.id,
              type: 'CUSTOM',
              notification_type: 'email',
              notification_status: 'sent',
              subject,
              content
            });

            console.log(`Email özel bildirim gönderildi: ${patient.email}`);
          } catch (err) {
            console.error(`Email özel bildirim hatası (${patient.email}):`, err.message);
          }
        }
        
        if (shouldSendSMS && patient.phone_number) {
          try {
            const smsResult = await sendSMSWithSettings(
              tenant.tenant_id,
              patient.phone_number,
              content
            );
            
            if (smsResult.success) {
              await notificationSettingsModel.createNotification({
                tenant_id: tenant.tenant_id,
                patient_id: patient.id,
                type: 'CUSTOM',
                notification_type: 'sms',
                notification_status: 'sent',
                subject: null,
                content
              });

              console.log(`SMS özel bildirim gönderildi: ${patient.phone_number}`);
            }
          } catch (err) {
            console.error(`SMS özel bildirim hatası (${patient.phone_number}):`, err.message);
          }
        }
      }
    }

    console.log('Özel şablon bildirimleri tamamlandı');
  } catch (error) {
    console.error('Özel şablon bildirimleri hatası:', error);
    throw error;
  }
};

// Test bildirimi gönderimi
const sendTestNotification = async ({ tenantId, templateId, patientId, appointmentId, treatmentId, templateType }) => {
  try {
    let realData = {};
    let targetEmail = null;
    let targetPhone = null;
    let finalPatientId = null;
    
    const tenantInfoQuery = `SELECT clinic_name FROM tenants WHERE id = $1`;
    const tenantInfo = await db.query(tenantInfoQuery, [tenantId]);
    const clinicName = tenantInfo.rows[0]?.clinic_name || 'HistorAI Clinic';
    
    const template = await notificationSettingsModel.getTemplateById(templateId, tenantId);
    if (!template) {
      return { success: false, message: 'Şablon bulunamadı' };
    }
    
    if (appointmentId) {
      const appointmentQuery = `
        SELECT 
          a.*,
          p.id as actual_patient_id, p.first_name, p.last_name, p.email, p.phone_number,
          CONCAT(u.first_name, ' ', u.last_name) as doctor_name
        FROM appointments a
        JOIN patients p ON a.patient_id = p.id
        LEFT JOIN users u ON a.doctor_id = u.id
        WHERE a.id = $1 AND a.tenant_id = $2
      `;
      
      const result = await db.query(appointmentQuery, [appointmentId, tenantId]);
      
      if (result.rows.length === 0) {
        return { success: false, message: 'Randevu bulunamadı' };
      }
      
      const appointment = result.rows[0];
      targetEmail = appointment.email;
      targetPhone = appointment.phone_number;
      finalPatientId = appointment.actual_patient_id;
      
      realData = {
        patient_name: `${appointment.first_name} ${appointment.last_name}`,
        first_name: appointment.first_name,
        appointment_date: new Date(appointment.appointment_date).toLocaleDateString('tr-TR', {
          day: '2-digit', month: 'long', year: 'numeric'
        }),
        appointment_time: new Date(appointment.appointment_date).toLocaleTimeString('tr-TR', {
          hour: '2-digit', minute: '2-digit'
        }),
        doctor_name: appointment.doctor_name || 'Doktorunuz',
        clinic_name: clinicName
      };
    } 
    else if (treatmentId) {
      const treatmentQuery = `
        SELECT 
          t.*,
          p.id as actual_patient_id, p.first_name, p.last_name, p.email, p.phone_number,
          CONCAT(u.first_name, ' ', u.last_name) as doctor_name,
          tt.name as treatment_type_name
        FROM treatments t
        JOIN patients p ON t.patient_id = p.id
        LEFT JOIN users u ON t.doctor_id = u.id
        LEFT JOIN treatment_types tt ON t.treatment_type_id = tt.id
        WHERE t.id = $1 AND t.tenant_id = $2
      `;
      
      const result = await db.query(treatmentQuery, [treatmentId, tenantId]);
      
      if (result.rows.length === 0) {
        return { success: false, message: 'Tedavi bulunamadı' };
      }
      
      const treatment = result.rows[0];
      targetEmail = treatment.email;
      targetPhone = treatment.phone_number;
      finalPatientId = treatment.actual_patient_id;
      
      realData = {
        patient_name: `${treatment.first_name} ${treatment.last_name}`,
        first_name: treatment.first_name,
        treatment_type: treatment.treatment_type_name || 'Tedavi',
        treatment_date: treatment.treatment_date 
          ? new Date(treatment.treatment_date).toLocaleDateString('tr-TR', { day: '2-digit', month: 'long', year: 'numeric' })
          : 'Belirtilmemiş',
        control_date: treatment.control_date
          ? new Date(treatment.control_date).toLocaleDateString('tr-TR', { day: '2-digit', month: 'long', year: 'numeric' })
          : 'Belirtilmemiş',
        doctor_name: treatment.doctor_name || 'Doktorunuz',
        tooth_number: treatment.tooth_number || '-',
        clinic_name: clinicName
      };
    }
    else if (patientId) {
      if (!['birthday', 'promotion', 'custom'].includes(template.category)) {
        return { 
          success: false, 
          message: `${template.category} şablonu için appointmentId veya treatmentId gereklidir` 
        };
      }
      
      const patientQuery = `SELECT * FROM patients WHERE id = $1 AND tenant_id = $2`;
      const result = await db.query(patientQuery, [patientId, tenantId]);
      
      if (result.rows.length === 0) {
        return { success: false, message: 'Hasta bulunamadı' };
      }
      
      const patient = result.rows[0];
      targetEmail = patient.email;
      targetPhone = patient.phone_number;
      finalPatientId = patient.id;
      
      realData = {
        patient_name: `${patient.first_name} ${patient.last_name}`,
        first_name: patient.first_name,
        clinic_name: clinicName
      };
    }
    else {
      return { 
        success: false, 
        message: 'patientId, appointmentId veya treatmentId gereklidir' 
      };
    }
    
    if (!finalPatientId) {
      return { success: false, message: 'Hasta bilgisi alınamadı' };
    }
    
    const subject = template.subject 
      ? templateService.replacePlaceholders(template.subject, realData)
      : 'Bildirim';
      
    const content = templateService.replacePlaceholders(template.content, realData);
    
    if (templateType === 'email') {
      if (!targetEmail) {
        return { success: false, message: 'Hastanın email adresi bulunamadı' };
      }
      
      const wrappedContent = templateService.wrapInHtmlTemplate(
        content,
        subject,
        clinicName,
        true
      );
            
      await emailService.sendEmail(targetEmail, subject, wrappedContent);
      
      const notificationType = template.category === 'appointment' ? 'APPOINTMENT_REMINDER' :
                              template.category === 'missed' ? 'MISSED_APPOINTMENT' :
                              template.category === 'birthday' ? 'BIRTHDAY' :
                              template.category === 'treatment' ? 'TREATMENT_REMINDER' :
                              template.category === 'promotion' ? 'PROMOTION' :
                              'CUSTOM';
      
      await notificationSettingsModel.createNotification({
        tenant_id: tenantId,
        patient_id: finalPatientId,
        appointment_id: appointmentId || null,
        treatment_id: treatmentId || null,
        type: notificationType,
        notification_type: 'email',
        notification_status: 'sent',
        subject: subject,
        content: content
      });
      
      return {
        success: true,
        message: `Email ${targetEmail} adresine gönderildi`,
        data: { recipient: targetEmail, subject, preview: content }
      };
    } 
    else if (templateType === 'sms') {
      if (!targetPhone) {
        return { success: false, message: 'Hastanın telefon numarası bulunamadı' };
      }
      
      const smsResult = await sendSMSWithSettings(tenantId, targetPhone, content);
      
      if (smsResult.success) {
        const notificationType = template.category === 'appointment' ? 'APPOINTMENT_REMINDER' :
                                template.category === 'missed' ? 'MISSED_APPOINTMENT' :
                                template.category === 'birthday' ? 'BIRTHDAY' :
                                template.category === 'treatment' ? 'TREATMENT_REMINDER' :
                                template.category === 'promotion' ? 'PROMOTION' :
                                'CUSTOM';
        
        await notificationSettingsModel.createNotification({
          tenant_id: tenantId,
          patient_id: finalPatientId,
          appointment_id: appointmentId || null,
          treatment_id: treatmentId || null,
          type: notificationType,
          notification_type: 'sms',
          notification_status: 'sent',
          subject: null,
          content: content
        });
        
        return {
          success: true,
          message: `SMS ${targetPhone} numarasına gönderildi`,
          data: { recipient: targetPhone, content, length: content.length }
        };
      } else {
        return {
          success: false,
          message: smsResult.message || 'SMS gönderilemedi',
          error: smsResult.error
        };
      }
    }
  } catch (error) {
    console.error('❌ Bildirim hatası:', error);
    return {
      success: false,
      message: error.message || 'Bildirim gönderilemedi'
    };
  }
};

// Zamanlanmış bildirimleri kontrol et ve gönder
const runScheduledNotifications = async () => {
  try {
    console.log('📅 Zamanlanmış bildirimler kontrol ediliyor...');
    
    const pending = await notificationSettingsModel.getPendingScheduledNotifications();
    
    console.log(`📋 ${pending.length} zamanlanmış bildirim bulundu`);
    
    for (const scheduled of pending) {
      try {
        let successCount = 0;
        let failedCount = 0;
        const errors = [];
        
        for (const patientId of scheduled.patient_ids) {
          try {
            const result = await sendTestNotification({
              tenantId: scheduled.tenant_id,
              templateId: scheduled.template_id,
              patientId: patientId,
              templateType: scheduled.template_type
            });
            
            if (result.success) {
              successCount++;
            } else {
              failedCount++;
              errors.push({ patientId, error: result.message });
            }
          } catch (error) {
            failedCount++;
            errors.push({ patientId, error: error.message });
          }
        }
        
        await notificationSettingsModel.updateScheduledNotificationStatus(
          scheduled.id,
          'sent',
          successCount,
          failedCount,
          errors.length > 0 ? JSON.stringify(errors) : null
        );
        
        console.log(`Zamanlanmış bildirim tamamlandı (ID: ${scheduled.id}): ${successCount} başarılı, ${failedCount} başarısız`);
        
      } catch (error) {
        console.error(`Zamanlanmış bildirim işlenemedi (ID: ${scheduled.id}):`, error);
        
        await notificationSettingsModel.updateScheduledNotificationStatus(
          scheduled.id,
          'failed',
          0,
          0,
          error.message
        );
      }
    }
  } catch (error) {
    console.error('Zamanlanmış bildirim servisi hatası:', error);
  }
};

// Scheduler başlatma
const startScheduler = () => {
  console.log('🚀 Bildirim scheduler başlatılıyor...');

  const options = {
    scheduled: true,
    timezone: "Europe/Istanbul"
  };
  
  // Her saat başı randevu hatırlatmaları
  cron.schedule('0 * * * *', runAppointmentReminders, options);
  
  // Her 30 dakikada kaçırılan randevular
  cron.schedule('*/30 * * * *', runMissedAppointments, options);

  // Her gün 09:00'da doğum günü bildirimleri
  cron.schedule('0 9 * * *', runBirthdayNotifications, options);
  
  // Her gün 10:00'da tedavi hatırlatmaları
  cron.schedule('0 10 * * *', runTreatmentReminders, options);
  
  // Her ayın 1'i saat 09:00 - Promosyon bildirimleri
  cron.schedule('0 9 1 * *', runPromotionNotifications, options);

  // Her 5 dakikada zamanlanmış bildirimleri kontrol et
  cron.schedule('*/5 * * * *', runScheduledNotifications, options);

  console.log('✅ Scheduler başarıyla başlatıldı');
  console.log('📋 Çalışma zamanları:');
  console.log('   - Randevu hatırlatmaları: Her saat başı (Hasta + Doktor Bildirimi)');
  console.log('   - Kaçırılan randevular: Her 30 dakikada (Hasta + Doktor Bildirimi)');
  console.log('   - Doğum günü bildirimleri: Her gün 09:00 (Sadece Hasta)');
  console.log('   - Tedavi hatırlatmaları: Her gün 10:00 (Hasta + Doktor Bildirimi)');
  console.log('   - Promosyon bildirimleri: Her ayın 1\'inde saat 09:00 (Sadece Hasta)');
  console.log('   - Zamanlanmış bildirimler: Her 5 dakikada (Hasta + İsteğe bağlı Doktor)');
};

module.exports = {
  startScheduler,
  runAppointmentReminders,
  runMissedAppointments,
  runBirthdayNotifications,
  runTreatmentReminders,
  runPromotionNotifications,
  sendTestNotification,
  runCustomNotifications,
  runScheduledNotifications
};