const notificationSettingsModel = require('../models/notification');
const { 
  runAppointmentReminders, 
  runMissedAppointments, 
  runBirthdayNotifications,
  runTreatmentReminders,
  sendTestNotification,
  runPromotionNotifications,
  runCustomNotifications
} = require('../services/schedulerService');

// Bildirim ayarlarını getir
exports.getSettings = async (req, res) => {
  try {
    const tenantId = req.tenantId || req.user.tenant_id;
    
    if (!tenantId) {
      console.error('Tenant ID bulunamadı:', { 
        user: req.user, 
        tenantId: req.tenantId 
      });
      
      return res.status(400).json({
        success: false,
        message: 'Tenant bilgisi bulunamadı'
      });
    }
    
    console.log('📊 Bildirim ayarları getiriliyor, tenant:', tenantId);
    
    const settings = await notificationSettingsModel.getSettings(tenantId);
    
    // Eğer settings null/undefined ise, model'den gelen default değerleri kullan
    if (!settings) {
      console.log('⚠️ Ayarlar bulunamadı, default değerler döndürülüyor');
      return res.status(200).json({
        success: true,
        data: {
          appointment_reminder_enabled: false,
          appointment_reminder_hours: 48,
          missed_appointment_enabled: false,
          birthday_notification_enabled: false,
          treatment_reminder_enabled: false,
          treatment_reminder_hours: 48,
          promotions_enabled: false,
          send_email: false,
          send_sms: false
        },
        message: 'Varsayılan ayarlar döndürüldü'
      });
    }
    
    console.log('Ayarlar başarıyla getirildi');
    
    res.status(200).json({
      success: true,
      data: settings
    });
  } catch (error) {
    console.error('❌ Ayarlar getirilemedi:', error);
    res.status(500).json({
      success: false,
      message: 'Ayarlar getirilemedi',
      error: error.message
    });
  }
};

// Bildirim ayarlarını güncelle
exports.updateSettings = async (req, res) => {
  try {
    const tenantId = req.user.tenant_id;
    const settings = req.body;
    
    const updated = await notificationSettingsModel.upsertSettings(tenantId, settings);
    
    res.status(200).json({
      success: true,
      message: 'Ayarlar başarıyla güncellendi',
      data: updated
    });
  } catch (error) {
    console.error('❌ Ayarlar güncellenemedi:', error);
    res.status(500).json({
      success: false,
      message: 'Ayarlar güncellenemedi',
      error: error.message
    });
  }
};

// Manuel test çalıştır (tüm bildirim tiplerini)
exports.runManualTest = async (req, res) => {
  try {
    console.log('🧪 Manuel bildirim testi başlatılıyor...');
    
    Promise.all([
      runAppointmentReminders(),
      runMissedAppointments(),
      runBirthdayNotifications(),
      runTreatmentReminders(),
      runPromotionNotifications(),
      runCustomNotifications(),
    ]).then(() => {
      console.log('✅ Manuel test tamamlandı');
    }).catch(err => {
      console.error('❌ Manuel test hatası:', err);
    });
    
    res.status(200).json({
      success: true,
      message: 'Bildirim testi başlatıldı. Backend loglarını kontrol edin.'
    });
  } catch (error) {
    console.error('❌ Test başlatılamadı:', error);
    res.status(500).json({
      success: false,
      message: 'Test başlatılamadı',
      error: error.message
    });
  }
};

// SMS ayarlarını test et
exports.testSMSSettings = async (req, res) => {
  try {
    const tenantId = req.user.tenant_id;
    const { phoneNumber } = req.body;
    
    if (!phoneNumber) {
      return res.status(400).json({
        success: false,
        message: 'Telefon numarası gereklidir'
      });
    }
    
    console.log('📱 SMS test gönderimi başlatılıyor...');
    console.log('Telefon:', phoneNumber);
    console.log('Tenant:', tenantId);
    
    // Tenant ayarlarını getir
    const settings = await notificationSettingsModel.getSettings(tenantId);
    
    if (!settings.sms_api_key || !settings.sms_api_hash) {
      console.warn('⚠️ SMS API bilgileri eksik');
      return res.status(400).json({
        success: false,
        message: 'SMS API bilgileri eksik. Lütfen önce SMS ayarlarını yapılandırın.'
      });
    }
    
    console.log('✅ SMS ayarları bulundu:', {
      api_key: settings.sms_api_key.substring(0, 10) + '...',
      api_hash: settings.sms_api_hash.substring(0, 10) + '...',
      sender: settings.sms_sender_name
    });
    
    // Test mesajı gönder
    const { createSMSService } = require('../services/smsService');
    const smsService = createSMSService(settings);
    
    const testMessage = `Test mesajı - ${settings.sms_sender_name || 'Dental Clinic'}. Bu bir test mesajıdır.`;
    console.log('📤 Gönderiliyor:', testMessage);
    
    const result = await smsService.sendSMS(phoneNumber, testMessage, false);
    
    console.log('📥 SMS sonucu:', result);
    
    if (result.success) {
      res.status(200).json({
        success: true,
        message: 'Test SMS başarıyla gönderildi',
        data: {
          recipient: result.recipient,
          messageId: result.messageId,
          status: result.status
        }
      });
    } else {
      res.status(400).json({
        success: false,
        message: result.message || 'SMS gönderilemedi',
        error: result.error
      });
    }
    
  } catch (error) {
    console.error('❌ SMS test hatası:', error);
    res.status(500).json({
      success: false,
      message: 'SMS testi sırasında bir hata oluştu',
      error: error.message
    });
  }
};

// Tüm şablonları getir
exports.getTemplates = async (req, res) => {
  try {
    const tenantId = req.user.tenant_id;
    const templates = await notificationSettingsModel.getTemplates(tenantId);
    
    res.status(200).json({
      success: true,
      count: templates.length,
      data: templates
    });
  } catch (error) {
    console.error('❌ Şablonlar getirilemedi:', error);
    res.status(500).json({
      success: false,
      message: 'Şablonlar getirilemedi',
      error: error.message
    });
  }
};

// Yeni şablon oluştur
exports.createTemplate = async (req, res) => {
  try {
    const tenantId = req.user.tenant_id;
    const userId = req.user.id;
    const templateData = { ...req.body, created_by: userId };
    
    if (!templateData.name || !templateData.type || !templateData.content) {
      return res.status(400).json({
        success: false,
        message: 'Şablon adı, türü ve içeriği gereklidir'
      });
    }
    
    if (templateData.type === 'email' && !templateData.subject) {
      return res.status(400).json({
        success: false,
        message: 'Email şablonları için konu gereklidir'
      });
    }
    
    const template = await notificationSettingsModel.createTemplate(tenantId, templateData);
    
    res.status(201).json({
      success: true,
      message: 'Şablon başarıyla oluşturuldu',
      data: template
    });
  } catch (error) {
    console.error('❌ Şablon oluşturulamadı:', error);
    
    if (error.code === '23505') {
      return res.status(400).json({
        success: false,
        message: 'Bu isimde bir şablon zaten mevcut'
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Şablon oluşturulamadı',
      error: error.message
    });
  }
};

// Şablonu güncelle
exports.updateTemplate = async (req, res) => {
  try {
    const { id } = req.params;
    const tenantId = req.user.tenant_id;
    const templateData = req.body;
    
    const updated = await notificationSettingsModel.updateTemplate(id, tenantId, templateData);
    
    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'Şablon bulunamadı'
      });
    }
    
    res.status(200).json({
      success: true,
      message: 'Şablon başarıyla güncellendi',
      data: updated
    });
  } catch (error) {
    console.error('❌ Şablon güncellenemedi:', error);
    res.status(500).json({
      success: false,
      message: 'Şablon güncellenemedi',
      error: error.message
    });
  }
};

// Şablonu sil
exports.deleteTemplate = async (req, res) => {
  try {
    const { id } = req.params;
    const tenantId = req.user.tenant_id;
    
    const deleted = await notificationSettingsModel.deleteTemplate(id, tenantId);
    
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Şablon bulunamadı'
      });
    }
    
    res.status(200).json({
      success: true,
      message: 'Şablon başarıyla silindi'
    });
  } catch (error) {
    console.error('❌ Şablon silinemedi:', error);
    res.status(500).json({
      success: false,
      message: 'Şablon silinemedi',
      error: error.message
    });
  }
};

// ID ile şablon getir
exports.getTemplateById = async (req, res) => {
  try {
    const { id } = req.params;
    const tenantId = req.user.tenant_id;
    
    const template = await notificationSettingsModel.getTemplateById(id, tenantId);
    
    if (!template) {
      return res.status(404).json({
        success: false,
        message: 'Şablon bulunamadı'
      });
    }
    
    res.status(200).json({
      success: true,
      data: template
    });
  } catch (error) {
    console.error('❌ Şablon getirilemedi:', error);
    res.status(500).json({
      success: false,
      message: 'Şablon getirilemedi',
      error: error.message
    });
  }
};

// Şablon test gönderimi
exports.testTemplate = async (req, res) => {
  try {
    const { id } = req.params;
    const { patientId, appointmentId, treatmentId } = req.body;
    const tenantId = req.user.tenant_id;
    
    if (!patientId && !appointmentId && !treatmentId) {
      return res.status(400).json({
        success: false,
        message: 'Hasta ID, Randevu ID veya Tedavi ID gereklidir'
      });
    }
    
    const template = await notificationSettingsModel.getTemplateById(id, tenantId);
    if (!template) {
      return res.status(404).json({
        success: false,
        message: 'Şablon bulunamadı'
      });
    }
    
    const result = await sendTestNotification({
      tenantId,
      templateId: id,
      patientId,
      appointmentId,
      treatmentId,
      templateType: template.type
    });
    
    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: result.message || 'Test gönderilemedi'
      });
    }
    
    res.status(200).json({
      success: true,
      message: result.message,
      data: result.data
    });
    
  } catch (error) {
    console.error('❌ Şablon test hatası:', error);
    res.status(500).json({
      success: false,
      message: 'İşlem sırasında bir hata oluştu',
      error: error.message
    });
  }
};

// Toplu şablon gönderimi
exports.sendCustomTemplate = async (req, res) => {
  try {
    const { id } = req.params;
    const { patientIds, scheduleDate } = req.body;
    const tenantId = req.user.tenant_id;
    
    if (!patientIds || !Array.isArray(patientIds) || patientIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'En az bir hasta seçilmelidir'
      });
    }
    
    const template = await notificationSettingsModel.getTemplateById(id, tenantId);
    if (!template) {
      return res.status(404).json({
        success: false,
        message: 'Şablon bulunamadı'
      });
    }

    // Zamanlama varsa kaydet
    if (scheduleDate) {
      const scheduledTime = new Date(scheduleDate);
      const now = new Date();
      
      if (scheduledTime <= now) {
        return res.status(400).json({
          success: false,
          message: 'Zamanlama tarihi gelecekte olmalıdır'
        });
      }
      
      await notificationSettingsModel.scheduleNotifications({
        tenant_id: tenantId,
        template_id: id,
        patient_ids: patientIds,
        scheduled_time: scheduledTime,
        status: 'pending'
      });
      
      return res.status(200).json({
        success: true,
        message: `${patientIds.length} hastaya ${scheduledTime.toLocaleString('tr-TR')} tarihinde gönderim planlandı`,
        data: {
          scheduled: patientIds.length,
          scheduled_time: scheduledTime
        }
      });
    }
    
    // Hemen gönder
    const results = {
      success: 0,
      failed: 0,
      errors: []
    };
    
    for (const patientId of patientIds) {
      try {
        const result = await sendTestNotification({
          tenantId,
          templateId: id,
          patientId,
          templateType: template.type
        });
        
        if (result.success) {
          results.success++;
        } else {
          results.failed++;
          results.errors.push({
            patientId,
            error: result.message
          });
        }
      } catch (error) {
        results.failed++;
        results.errors.push({
          patientId,
          error: error.message
        });
      }
    }
    
    res.status(200).json({
      success: true,
      message: `${results.success} başarılı, ${results.failed} başarısız`,
      data: results
    });
    
  } catch (error) {
    console.error('❌ Şablon gönderim hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Gönderim sırasında bir hata oluştu',
      error: error.message
    });
  }
};

// Zamanlanmış gönderimleri getir
exports.getScheduledNotifications = async (req, res) => {
  try {
    const tenantId = req.user.tenant_id;
    const scheduled = await notificationSettingsModel.getScheduledNotifications(tenantId);
    
    res.status(200).json({
      success: true,
      data: scheduled
    });
  } catch (error) {
    console.error('❌ Zamanlanmış bildirimler getirilemedi:', error);
    res.status(500).json({
      success: false,
      message: 'Zamanlanmış bildirimler getirilemedi',
      error: error.message
    });
  }
};

// Zamanlanmış gönderimi iptal et
exports.cancelScheduledNotification = async (req, res) => {
  try {
    const { id } = req.params;
    const tenantId = req.user.tenant_id;
    
    await notificationSettingsModel.cancelScheduledNotification(id, tenantId);
    
    res.status(200).json({
      success: true,
      message: 'Zamanlanmış gönderim iptal edildi'
    });
  } catch (error) {
    console.error('❌ İptal işlemi başarısız:', error);
    res.status(500).json({
      success: false,
      message: 'İptal işlemi başarısız',
      error: error.message
    });
  }
};