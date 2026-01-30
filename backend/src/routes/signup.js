const express = require('express');
const router = express.Router();
const db = require('../config/db');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { signupLimiter } = require('../middleware/rateLimitMiddleware');
const emailService = require('../services/emailService');
const logService = require('../services/logService');

const validateSignupData = (data) => {
  const errors = [];
  
  if (!data.clinic_name || data.clinic_name.trim().length < 2) {
    errors.push('Klinik adı en az 2 karakter olmalıdır');
  }
  
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!data.contact_email || !emailRegex.test(data.contact_email)) {
    errors.push('Geçerli bir email adresi giriniz');
  }
  
  if (!data.admin_first_name || data.admin_first_name.trim().length < 2) {
    errors.push('Admin adı en az 2 karakter olmalıdır');
  }
  
  if (!data.admin_last_name || data.admin_last_name.trim().length < 2) {
    errors.push('Admin soyadı en az 2 karakter olmalıdır');
  }
  
  return errors;
};

router.post('/clinic-signup', signupLimiter, async (req, res) => {
  console.log('🏥 CLINIC SIGNUP İŞLEMİ BAŞLADI');
  
  const { 
    clinic_name, 
    contact_email, 
    contact_phone, 
    admin_first_name, 
    admin_last_name 
  } = req.body;
  
  console.log('📝 Clinic Signup Bilgileri:', {
    clinic_name,
    contact_email,
    contact_phone,
    admin_first_name,
    admin_last_name
  });
  
  const validationErrors = validateSignupData(req.body);
  if (validationErrors.length > 0) {
    console.log('❌ Validation hatası:', validationErrors);
    return res.status(400).json({
      success: false,
      message: 'Validasyon hatası',
      errors: validationErrors
    });
  }
  
  const clientIp = req.ip || req.connection.remoteAddress;
  const userAgent = req.headers['user-agent'];
  
  try {
    console.log('🔍 Email kontrolü yapılıyor:', contact_email);
    
    const existingTenant = await db.query(
      'SELECT id FROM tenants WHERE contact_email = $1',
      [contact_email.toLowerCase().trim()]
    );
    
    if (existingTenant.rows.length > 0) {
      console.log('⚠️ Email zaten kayıtlı:', contact_email);
      return res.status(409).json({
        success: false,
        message: 'Bu email adresi ile daha önce başvuru yapılmış'
      });
    }
    
    console.log('🔵 Tenant oluşturuluyor...');
    
    const tenantResult = await db.query(
      `INSERT INTO tenants (clinic_name, contact_email, contact_phone, status, is_active) 
       VALUES ($1, $2, $3, 'pending', false) 
       RETURNING id`,
      [
        clinic_name.trim(), 
        contact_email.toLowerCase().trim(), 
        contact_phone?.trim() || null
      ]
    );
    
    const tenantId = tenantResult.rows[0].id;
    console.log('✅ Tenant oluşturuldu, ID:', tenantId);
    
    console.log('🔵 Admin kullanıcısı oluşturuluyor...');
    
    // ✅ Geçici dummy şifre (zaten kullanılamayacak çünkü is_active=false)
    const dummyPassword = crypto.randomBytes(32).toString('hex');
    const hashedPassword = await bcrypt.hash(dummyPassword, 10);
    
    // ✅ Verification token oluştur
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    
    console.log('🔐 Token oluşturuldu:', verificationToken.substring(0, 20) + '...');
    
    const userResult = await db.query(
      `INSERT INTO users (
        tenant_id, 
        email, 
        password, 
        first_name, 
        last_name, 
        role, 
        is_active,
        email_verified,
        verification_token,
        verification_token_expires_at
      ) VALUES ($1, $2, $3, $4, $5, 'clinic_admin', false, false, $6, $7)
      RETURNING id, email, first_name, last_name, verification_token`,
      [
        tenantId, 
        contact_email.toLowerCase().trim(), 
        hashedPassword, 
        admin_first_name.trim(), 
        admin_last_name.trim(),
        verificationToken,
        verificationExpires
      ]
    );
    
    const user = userResult.rows[0];
    console.log('✅ Admin kullanıcısı oluşturuldu:', {
      id: user.id,
      email: user.email,
      verification_token: user.verification_token ? 'MEVCUT ✓' : 'YOK ✗'
    });
    
    console.log('🔵 Log config oluşturuluyor...');
    
    const defaultConfig = {
      login_logout_logging_enabled: true,
      patient_access_logging_enabled: true,
      appointment_action_logging_enabled: true,
      treatment_action_logging_enabled: true,
      transaction_action_logging_enabled: true,
      invoice_action_logging_enabled: true,
      user_action_logging_enabled: true,
    };
    
    await db.query(
      `INSERT INTO logs.config (
        tenant_id,
        login_logout_logging_enabled, 
        patient_access_logging_enabled, 
        appointment_action_logging_enabled,
        treatment_action_logging_enabled,
        transaction_action_logging_enabled,
        invoice_action_logging_enabled,
        user_action_logging_enabled
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        tenantId,
        defaultConfig.login_logout_logging_enabled,
        defaultConfig.patient_access_logging_enabled,
        defaultConfig.appointment_action_logging_enabled,
        defaultConfig.treatment_action_logging_enabled,
        defaultConfig.transaction_action_logging_enabled,
        defaultConfig.invoice_action_logging_enabled,
        defaultConfig.user_action_logging_enabled
      ]
    );
    
    console.log('✅ Tenant log ayarları oluşturuldu');
    
    // ✅ E-POSTA GÖNDER (Sadece doğrulama linki, şifre yok!)
    console.log('\n📧 DOĞRULAMA E-POSTASI GÖNDERİLİYOR...');
    
    const verificationUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verify-email/${user.verification_token}`;
    
    console.log('   To:', user.email);
    console.log('   Name:', user.first_name);
    console.log('   URL:', verificationUrl.substring(0, 80) + '...');
    
    let emailPreviewUrl = null;
    let emailSent = false;
    
    try {
      console.log('🔵 emailService.sendEmail çağrılıyor...');
      
      const emailTemplate = await emailService.getVerificationEmailTemplate(
        user.first_name, 
        verificationUrl,
        tenantId 
      );
      
      const emailResult = await emailService.sendEmail(
        user.email,
        'E-posta Doğrulama',
        emailTemplate 
      );
      
      emailSent = true;
      console.log('✅✅✅ E-POSTA BAŞARIYLA GÖNDERİLDİ! ✅✅✅');
      console.log('Message ID:', emailResult.messageId);
      
      if (emailResult && emailResult.previewUrl) {
        emailPreviewUrl = emailResult.previewUrl;
        console.log('📧 Preview URL:', emailPreviewUrl);
      }
      
      await logService.logActivity({
        tenant_id: tenantId,
        user_id: user.id,
        action_type: 'clinic_signup_verification_email_sent',
        action_details: {
          email: user.email,
          email_type: 'clinic_signup_verification',
          ip_address: clientIp
        },
        ip_address: clientIp,
        user_agent: userAgent
      });
      
    } catch (emailError) {
      console.error('\n❌❌❌ E-POSTA GÖNDERME HATASI! ❌❌❌');
      console.error('Hata:', emailError.message);
      console.error('Code:', emailError.code);
      console.error('Stack:', emailError.stack);
      
      await logService.logActivity({
        tenant_id: tenantId,
        user_id: user.id,
        action_type: 'clinic_signup_verification_email_failed',
        action_details: {
          email: user.email,
          error: emailError.message,
          error_code: emailError.code,
          ip_address: clientIp
        },
        ip_address: clientIp,
        user_agent: userAgent
      });
    }
    
    console.log('\n✅✅✅ CLINIC SIGNUP TAMAMLANDI ✅✅✅');
    console.log('Email Gönderildi:', emailSent);

    const responseData = {
      success: true,
      message: emailSent 
        ? 'Başvurunuz başarıyla alındı. Lütfen e-posta adresinizi doğrulayın. Doğrulama sonrası yönetici onayından sonra giriş bilgileriniz e-posta ile gönderilecektir.'
        : 'Başvurunuz alındı ancak doğrulama e-postası gönderilemedi. Lütfen daha sonra tekrar deneyin.',
      data: {
        tenant_id: tenantId,
        clinic_name: clinic_name.trim()
      },
      emailSent: emailSent
    };
    
    // DEV ortamında preview URL
    if (process.env.NODE_ENV === 'development' && emailPreviewUrl) {
      responseData.emailPreview = emailPreviewUrl;
    }
    
    res.status(201).json(responseData);
    
  } catch (error) {
    console.error('\n❌❌❌ CLINIC SIGNUP HATASI ❌❌❌');
    console.error('Hata:', error.message);
    console.error('Stack:', error.stack);
    
    res.status(500).json({
      success: false,
      message: 'Kayıt sırasında bir hata oluştu. Lütfen daha sonra tekrar deneyiniz.',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

module.exports = router;