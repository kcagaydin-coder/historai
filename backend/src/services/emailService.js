require('dotenv').config();
const nodemailer = require('nodemailer');
const db = require('../config/db');

// Resend SMTP transporter
const transporter = nodemailer.createTransport({
  host: 'smtp.resend.com',
  port: 587,
  secure: false,
  auth: {
    user: 'resend',
    pass: process.env.RESEND_API_KEY
  },
  pool: true,
  maxConnections: 1,
  maxMessages: 2,
  rateLimit: 2,
  rateDelta: 1000
});

/**
 * Tenant ID'ye göre klinik adını getir
 */
const getClinicName = async (tenantId) => {
  try {
    if (!tenantId) {
      return 'HistorAI Clinic';
    }
    
    const query = 'SELECT clinic_name FROM tenants WHERE id = $1';
    const result = await db.query(query, [tenantId]);
    
    return result.rows[0]?.clinic_name || 'HistorAI Clinic';
  } catch (error) {
    console.error('Klinik adı alınamadı:', error);
    return 'HistorAI Clinic';
  }
};

/**
 * Email gönderme fonksiyonu
 */
const sendEmail = async (to, subject, html) => {
  try {
    if (!to || typeof to !== 'string') {
      throw new Error('Geçersiz email adresi');
    }
    
    const cleanEmail = to.trim();
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    
    if (!emailRegex.test(cleanEmail)) {
      console.warn(`⚠️  Geçersiz email formatı: ${cleanEmail}`);
      throw new Error(`Geçersiz email formatı: ${cleanEmail}`);
    }
    
    const fromAddress = process.env.EMAIL_FROM_ADDRESS || 'onboarding@resend.dev';
    
    const mailOptions = {
      from: fromAddress,
      to: cleanEmail,
      subject,
      html
    };

    const info = await transporter.sendMail(mailOptions);

    console.log('✅ Email gönderildi:', {
      messageId: info.messageId,
      to: cleanEmail,
      subject: subject
    });

    return {
      success: true,
      messageId: info.messageId,
      response: info.response
    };
  } catch (error) {
    console.error('❌ Email gönderme hatası:', error);
    throw error;
  }
};

/**
 * 🎨 Minimalist CSS Stilleri
 */
const getMinimalStyles = () => {
  return `
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background-color: #ffffff;
      padding: 0;
      line-height: 1.6;
      color: #333;
    }
    .container {
      max-width: 600px;
      margin: 40px auto;
      background: #ffffff;
    }
    .header {
      padding: 30px 0;
      border-bottom: 1px solid #e5e5e5;
      margin-bottom: 30px;
    }
    .logo {
      font-size: 20px;
      font-weight: 600;
      color: #000;
      text-align: center;
    }
    .content {
      padding: 0 20px;
    }
    h1 {
      font-size: 22px;
      font-weight: 600;
      color: #000;
      margin-bottom: 20px;
    }
    p {
      font-size: 15px;
      color: #666;
      margin-bottom: 16px;
      line-height: 1.6;
    }
    .button {
      display: inline-block;
      background: #000;
      color: #fff !important;
      text-decoration: none;
      padding: 12px 24px;
      border-radius: 6px;
      font-size: 15px;
      margin: 24px 0;
      font-weight: 500;
    }
    .info-section {
      background: #f9f9f9;
      padding: 20px;
      border-radius: 8px;
      margin: 24px 0;
    }
    .info-row {
      margin: 12px 0;
    }
    .info-label {
      font-size: 12px;
      color: #999;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 4px;
    }
    .info-value {
      font-size: 15px;
      color: #000;
      font-family: monospace;
    }
    .code-box {
      text-align: center;
      padding: 30px;
      margin: 24px 0;
    }
    .code {
      font-size: 32px;
      font-weight: 600;
      color: #000;
      letter-spacing: 4px;
      font-family: monospace;
    }
    .notice {
      padding: 16px;
      border-left: 3px solid #000;
      background: #f9f9f9;
      margin: 24px 0;
      font-size: 14px;
      color: #666;
    }
    .footer {
      margin-top: 40px;
      padding-top: 20px;
      border-top: 1px solid #e5e5e5;
      text-align: center;
      color: #999;
      font-size: 13px;
    }
    .footer a {
      color: #666;
      text-decoration: none;
    }
  `;
};

/**
 * 📧 Email Doğrulama Template - Minimal
 */
const getVerificationEmailTemplate = async (firstName, verificationUrl, tenantId = null) => {
  // Eğer tenantId yoksa URL'den token alıp kullanıcıyı bul
  if (!tenantId && verificationUrl) {
    try {
      const tokenMatch = verificationUrl.match(/verify-email\/([^\/\?]+)/);
      if (tokenMatch) {
        const token = tokenMatch[1];
        const userQuery = 'SELECT tenant_id FROM users WHERE verification_token = $1 LIMIT 1';
        const userResult = await db.query(userQuery, [token]);
        tenantId = userResult.rows[0]?.tenant_id;
      }
    } catch (error) {
      console.error('Tenant ID bulunamadı, default kullanılacak:', error);
    }
  }
  
  const clinicName = await getClinicName(tenantId);
  
  return `
    <!DOCTYPE html>
    <html lang="tr">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Email Doğrulama</title>
      <style>${getMinimalStyles()}</style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <div class="logo">${clinicName}</div>
        </div>
        
        <div class="content">
          <h1>Email adresinizi doğrulayın</h1>
          
          <p>Merhaba ${firstName},</p>
          
          <p>${clinicName} hesabınızı aktifleştirmek için aşağıdaki butona tıklayın:</p>
          
          <div style="text-align: center;">
            <a href="${verificationUrl}" class="button">Email Adresimi Doğrula</a>
          </div>
          
          <div class="notice">
            Bu link 24 saat geçerlidir. Eğer bu işlemi siz yapmadıysanız, bu emaili görmezden gelebilirsiniz.
          </div>
        </div>
        
        <div class="footer">
          <p>&copy; ${new Date().getFullYear()} ${clinicName}</p>
        </div>
      </div>
    </body>
    </html>
  `;
};

/**
 * 🔑 Şifre Sıfırlama Template - Minimal
 */
const getPasswordResetEmailTemplate = async (firstName, resetCode, tenantId = null) => {
  // Eğer tenantId yoksa resetCode'dan kullanıcıyı bul
  if (!tenantId && resetCode) {
    try {
      const userQuery = 'SELECT tenant_id FROM users WHERE reset_password_token = $1 LIMIT 1';
      const userResult = await db.query(userQuery, [resetCode]);
      tenantId = userResult.rows[0]?.tenant_id;
    } catch (error) {
      console.error('Tenant ID bulunamadı, default kullanılacak:', error);
    }
  }
  
  const clinicName = await getClinicName(tenantId);
  
  return `
    <!DOCTYPE html>
    <html lang="tr">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Şifre Sıfırlama</title>
      <style>${getMinimalStyles()}</style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <div class="logo">${clinicName}</div>
        </div>
        
        <div class="content">
          <h1>Şifre sıfırlama kodu</h1>
          
          <p>Merhaba ${firstName},</p>
          
          <p>${clinicName} şifrenizi sıfırlamak için aşağıdaki kodu kullanın:</p>
          
          <div class="code-box">
            <div class="code">${resetCode}</div>
          </div>
          
          <div class="notice">
            Bu kod 15 dakika geçerlidir. Eğer bu işlemi siz yapmadıysanız, lütfen şifrenizi değiştirin.
          </div>
        </div>
        
        <div class="footer">
          <p>&copy; ${new Date().getFullYear()} ${clinicName}</p>
        </div>
      </div>
    </body>
    </html>
  `;
};

/**
 * ✅ Şifre Değiştirildi Template - Minimal
 */
const getPasswordChangedEmailTemplate = async (firstName, tenantId = null, email = null) => {
  // Eğer tenantId yoksa email'den kullanıcıyı bul
  if (!tenantId && email) {
    try {
      const userQuery = 'SELECT tenant_id FROM users WHERE email = $1 LIMIT 1';
      const userResult = await db.query(userQuery, [email.toLowerCase().trim()]);
      tenantId = userResult.rows[0]?.tenant_id;
    } catch (error) {
      console.error('Tenant ID bulunamadı, default kullanılacak:', error);
    }
  }
  
  const clinicName = await getClinicName(tenantId);
  
  return `
    <!DOCTYPE html>
    <html lang="tr">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Şifre Değiştirildi</title>
      <style>${getMinimalStyles()}</style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <div class="logo">${clinicName}</div>
        </div>
        
        <div class="content">
          <h1>Şifreniz değiştirildi</h1>
          
          <p>Merhaba ${firstName},</p>
          
          <p>${clinicName} hesabınızın şifresi başarıyla değiştirildi.</p>
          
          <div class="notice">
            Eğer bu işlemi siz yapmadıysanız, lütfen hemen bizimle iletişime geçin.
          </div>
        </div>
        
        <div class="footer">
          <p>&copy; ${new Date().getFullYear()} ${clinicName}</p>
        </div>
      </div>
    </body>
    </html>
  `;
};

/**
 * 👤 Admin Tarafından Oluşturulan Kullanıcı - Minimal
 */
const getAdminCreatedUserEmailTemplate = async (firstName, email, password, verificationUrl, tenantId = null) => {
  // Eğer tenantId yoksa email'den kullanıcıyı bul
  if (!tenantId && email) {
    try {
      const userQuery = 'SELECT tenant_id FROM users WHERE email = $1 LIMIT 1';
      const userResult = await db.query(userQuery, [email.toLowerCase().trim()]);
      tenantId = userResult.rows[0]?.tenant_id;
    } catch (error) {
      console.error('Tenant ID bulunamadı, default kullanılacak:', error);
    }
  }
  
  const clinicName = await getClinicName(tenantId);
  
  return `
    <!DOCTYPE html>
    <html lang="tr">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Hesabınız Oluşturuldu</title>
      <style>${getMinimalStyles()}</style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <div class="logo">${clinicName}</div>
        </div>
        
        <div class="content">
          <h1>Hesabınız oluşturuldu</h1>
          
          <p>Merhaba ${firstName},</p>
          
          <p>${clinicName} için sizin adınıza bir hesap oluşturuldu. Giriş bilgileriniz aşağıda:</p>
          
          <div class="info-section">
            <div class="info-row">
              <div class="info-label">Email</div>
              <div class="info-value">${email}</div>
            </div>
            
            <div class="info-row">
              <div class="info-label">Geçici Şifre</div>
              <div class="info-value">${password}</div>
            </div>
          </div>
          
          <p>Önce email adresinizi doğrulamanız gerekiyor:</p>
          
          <div style="text-align: center;">
            <a href="${verificationUrl}" class="button">Email Adresimi Doğrula</a>
          </div>
          
          <div class="notice">
            İlk girişinizden sonra şifrenizi değiştirmenizi öneririz.
          </div>
        </div>
        
        <div class="footer">
          <p>&copy; ${new Date().getFullYear()} ${clinicName}</p>
        </div>
      </div>
    </body>
    </html>
  `;
};

/**
 * 🏥 Klinik Onaylandı - Minimal
 */
const getClinicApprovedEmailTemplate = async (firstName, email, temporaryPassword, tenantId = null) => {
  // Eğer tenantId yoksa email'den tenant'ı bul
  if (!tenantId) {
    try {
      const userQuery = 'SELECT tenant_id FROM users WHERE email = $1 LIMIT 1';
      const userResult = await db.query(userQuery, [email.toLowerCase().trim()]);
      tenantId = userResult.rows[0]?.tenant_id;
    } catch (error) {
      console.error('Tenant ID bulunamadı, default kullanılacak:', error);
    }
  }
  
  const clinicName = await getClinicName(tenantId);
  
  return `
    <!DOCTYPE html>
    <html lang="tr">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Hesabınız Onaylandı</title>
      <style>${getMinimalStyles()}</style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <div class="logo">${clinicName}</div>
        </div>
        
        <div class="content">
          <h1>Hesabınız onaylandı</h1>
          
          <p>Merhaba ${firstName},</p>
          
          <p>${clinicName} başvurunuz onaylandı! Artık sisteme giriş yapabilirsiniz.</p>
          
          <div class="info-section">
            <div class="info-row">
              <div class="info-label">Email</div>
              <div class="info-value">${email}</div>
            </div>
            
            <div class="info-row">
              <div class="info-label">Geçici Şifre</div>
              <div class="info-value">${temporaryPassword}</div>
            </div>
          </div>
          
          <div style="text-align: center;">
            <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/login" class="button">Giriş Yap</a>
          </div>
          
          <div class="notice">
            İlk girişinizde şifrenizi değiştirmeyi unutmayın.
          </div>
        </div>
        
        <div class="footer">
          <p>&copy; ${new Date().getFullYear()} ${clinicName}</p>
        </div>
      </div>
    </body>
    </html>
  `;
};

/**
 * Transporter bağlantısını test et
 */
const verifyConnection = async () => {
  try {
    await transporter.verify();
    console.log('✅ Email servisi hazır');
    return true;
  } catch (error) {
    console.error('❌ Email servisi bağlantı hatası:', error);
    return false;
  }
};

module.exports = {
  sendEmail,
  getVerificationEmailTemplate,
  getPasswordResetEmailTemplate,
  getPasswordChangedEmailTemplate,
  getAdminCreatedUserEmailTemplate,
  getClinicApprovedEmailTemplate,
  verifyConnection,
  getClinicName
};