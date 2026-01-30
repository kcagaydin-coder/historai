const { validationResult } = require('express-validator');
const userModel = require('../models/user');
const { generateToken, generateRefreshToken, verifyRefreshToken } = require('../config/jwt');
const redisClient = require('../config/redis');
const emailService = require('../services/emailService');
const logService = require('../services/logService');
const { trackFailedLogin, resetFailedLogin } = require('../middleware/rateLimitMiddleware');

// Kullanıcı kaydı
const register = async (req, res) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  const { email, password, first_name, last_name, phone_number, role, birth_date, tenant_id } = req.body;
  const clientIp = req.ip || req.connection.remoteAddress;
  const userAgent = req.headers['user-agent'];

  const rolesWithoutTenantRequirement = ['master_admin', 'optiva_support'];

  if (!rolesWithoutTenantRequirement.includes(role) && !tenant_id) {
    return res.status(400).json({ 
      success: false, 
      message: 'Tenant ID gereklidir' 
    });
  }
  
  try {
    // Kullanıcının daha önce kaydolup olmadığını kontrol et
    const existingUser = await userModel.findUserByEmail(email);
    
    if (existingUser) {
      // ✅ Başarısız kayıt denemesini logla (email zaten var)
      await logService.logActivity({
        tenant_id: tenant_id || null,
        user_id: null,
        action_type: 'user_registration_failed',
        action_details: {
          email,
          reason: 'email_already_exists',
          attempted_role: role,
          ip_address: clientIp
        },
        ip_address: clientIp,
        user_agent: userAgent
      });
      
      return res.status(400).json({
        success: false,
        message: 'Bu e-posta adresi zaten kullanılıyor'
      });
    }
    
    // Yeni kullanıcı oluştur
    const user = await userModel.createUser({
      email,
      password,
      first_name,
      last_name,
      phone_number,
      role,
      birth_date,
      tenant_id: ['master_admin', 'optiva_support'].includes(role) ? null : tenant_id
    });

    // ✅ Başarılı kullanıcı oluşturmayı logla
    await logService.logActivity({
      tenant_id: user.tenant_id,
      user_id: user.id,
      action_type: 'user_created',
      action_details: {
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        role: user.role,
        created_by: req.user ? req.user.id : null, // Eğer admin oluşturuyorsa
        registration_method: req.user ? 'admin_created' : 'self_registration',
        ip_address: clientIp
      },
      ip_address: clientIp,
      user_agent: userAgent
    });
    
    // Doğrulama e-postası gönder
    const verificationUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verify-email/${user.verification_token}`;
    
    let emailPreviewUrl = null;
    
    try {
      // E-posta göndermeyi dene, preview URL'i al
      const emailResult = await emailService.sendEmail(
        user.email,
        'HistorAI Clinic E-posta Doğrulama',
        emailService.getVerificationEmailTemplate(user.first_name, verificationUrl, user.tenant_id )
      );
      
      console.log('Doğrulama e-postası gönderildi:', user.email);
      
      // Ethereal preview URL'i varsa kaydet
      if (emailResult && emailResult.previewUrl) {
        emailPreviewUrl = emailResult.previewUrl;
        console.log('Doğrulama e-postası önizleme linki:', emailPreviewUrl);
      }
      
      // ✅ E-posta gönderimini logla
      await logService.logActivity({
        tenant_id: user.tenant_id,
        user_id: user.id,
        action_type: 'verification_email_sent',
        action_details: {
          email: user.email,
          email_type: 'verification',
          ip_address: clientIp
        },
        ip_address: clientIp,
        user_agent: userAgent
      });
      
    } catch (emailError) {
      console.error('E-posta gönderme hatası (işleme devam ediliyor):', emailError.message);
      
      // ✅ E-posta gönderme hatasını logla
      await logService.logActivity({
        tenant_id: user.tenant_id,
        user_id: user.id,
        action_type: 'verification_email_failed',
        action_details: {
          email: user.email,
          error: emailError.message,
          ip_address: clientIp
        },
        ip_address: clientIp,
        user_agent: userAgent
      });
    }
    
    // Başarılı yanıt
    const responseData = {
      success: true,
      message: 'Kullanıcı kaydı başarıyla oluşturuldu. Lütfen e-posta adresinizi doğrulayın.',
      user: {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        role: user.role
      }
    };
    
    // Geliştirme ortamında preview URL'i de gönder
    if (process.env.NODE_ENV === 'development' && emailPreviewUrl) {
      responseData.emailPreview = emailPreviewUrl;
    }
    
    res.status(201).json(responseData);
  } catch (error) {
    console.error('Kayıt hatası:', error);
    
    // ✅ Sistem hatasını logla
    await logService.logActivity({
      tenant_id: tenant_id || null,
      user_id: null,
      action_type: 'user_registration_error',
      action_details: {
        email,
        error: error.message,
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
        ip_address: clientIp
      },
      ip_address: clientIp,
      user_agent: userAgent
    });
    
    res.status(500).json({
      success: false,
      message: 'Kayıt işlemi sırasında bir hata oluştu',
      error: error.message
    });
  }
};

// Kullanıcı girişi
const login = async (req, res) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  const { email, password } = req.body;
  const clientIp = req.ip || req.connection.remoteAddress;
  const userAgent = req.headers['user-agent'];
  
  try {
    // Kullanıcıyı e-posta ile bul
    const user = await userModel.findUserByEmail(email);
    
    if (!user) {
      // Başarısız denemeyi kaydet
      await trackFailedLogin(redisClient, email, clientIp);

      // ✅ Başarısız giriş denemesini logla
      await logService.logActivity({
        tenant_id: null,
        user_id: null,
        action_type: 'login_failed',
        action_details: {
          email,
          reason: 'user_not_found',
          ip_address: clientIp
        },
        ip_address: clientIp,
        user_agent: userAgent
      });
      
      return res.status(401).json({
        success: false,
        message: 'Geçersiz kullanıcı bilgileri'
      });
    }
    
    // Şifreyi kontrol et
    const isMatch = await userModel.validatePassword(password, user.password);
    
    if (!isMatch) {
      await trackFailedLogin(redisClient, email, clientIp);
      
      await logService.logActivity({
        tenant_id: user.tenant_id,
        user_id: user.id,
        action_type: 'login_failed',
        action_details: {
          email,
          reason: 'invalid_password',
          ip_address: clientIp
        },
        ip_address: clientIp,
        user_agent: userAgent
      });
      
      return res.status(401).json({
        success: false,
        message: 'Parola bilgileri yanlış'
      });
    }
    
    // ✅ E-posta doğrulaması kontrol et
    if (!user.email_verified) {
      return res.status(403).json({
        success: false,
        message: 'Lütfen hesabınızı kullanmaya başlamadan önce e-posta adresinizi doğrulayın',
        needsVerification: true
      });
    }
    
    // ✅ Hesap aktif mi kontrol et (Clinic admin için önemli!)
    if (!user.is_active) {
      // Clinic admin ise onay bekliyor mesajı
      if (user.role === 'clinic_admin') {
        await logService.logActivity({
          tenant_id: user.tenant_id,
          user_id: user.id,
          action_type: 'login_failed',
          action_details: {
            email,
            reason: 'awaiting_approval',
            ip_address: clientIp
          },
          ip_address: clientIp,
          user_agent: userAgent
        });
        
        return res.status(403).json({
          success: false,
          message: 'Hesabınız yönetici onayı bekliyor. E-posta adresinizi doğruladıysanız, lütfen yönetici onayını bekleyin. Onay sonrası giriş bilgileriniz e-posta ile gönderilecektir.',
          needsApproval: true
        });
      }
      
      // Diğer roller için genel mesaj
      await logService.logActivity({
        tenant_id: user.tenant_id,
        user_id: user.id,
        action_type: 'login_failed',
        action_details: {
          email,
          reason: 'account_inactive',
          ip_address: clientIp
        },
        ip_address: clientIp,
        user_agent: userAgent
      });
      
      return res.status(403).json({
        success: false,
        message: 'Hesabınız aktif değil. Lütfen yönetici ile iletişime geçin.'
      });
    }
    
    // ✅ Başarılı giriş - failed attempts sayacını sıfırla
    await resetFailedLogin(redisClient, email, clientIp);
    
    // JWT token oluştur
    const accessToken = generateToken(user);
    const refreshToken = generateRefreshToken(user);
    
    // Redis'e refresh token'ı kaydet
    if (redisClient.isReady) {
      const refreshKey = `refresh_${user.id}`;
      await redisClient.set(refreshKey, refreshToken, {
        EX: 60 * 60 * 24 * 7 // 7 gün
      });
    }
    
    // ✅ Başarılı girişi logla
    await logService.logActivity({
      tenant_id: user.tenant_id,
      user_id: user.id,
      action_type: 'login',
      action_details: {
        email: user.email,
        login_method: 'email_password',
        ip_address: clientIp
      },
      ip_address: clientIp,
      user_agent: userAgent
    });

    res.status(200).json({
      success: true,
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Giriş hatası:', error);
    
    // Sistem hatasını logla    
    await logService.logActivity({
      tenant_id: null,
      user_id: null,
      action_type: 'login_error',
      action_details: {
        email,
        error: error.message,
        ip_address: clientIp
      },
      ip_address: clientIp,
      user_agent: userAgent
    });
    
    res.status(500).json({
      success: false,
      message: 'Giriş işlemi sırasında bir hata oluştu',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

const logout = async (req, res) => {
  try {
    const user = req.user;

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Kullanıcı doğrulanamadı"
      });
    }

    console.log('🔍 Logout user:', user);
    console.log('🔍 Tenant ID:', user.tenant_id);

    console.log('🔥 logService.logActivity çağrılıyor...');
    
    try {
      const logResult = await logService.logActivity({
        tenant_id: user.tenant_id || null,
        user_id: user.id,
        action_type: 'logout',
        action_details: {
          email: user.email
        },
        ip_address: req.ip || req.connection.remoteAddress,
        user_agent: req.headers['user-agent']
      });
      
      console.log('✅ Log kaydedildi:', logResult);
    } catch (logError) {
      console.error('❌ Log kaydetme hatası:', logError);
      // Hata detaylarını göster
      console.error('❌ Log hatası detayı:', {
        message: logError.message,
        stack: logError.stack,
        user_id: user.id,
        tenant_id: user.tenant_id
      });
    }

    if (redisClient.isReady) {
      try {
        const refreshKey = `refresh_${user.id}`;
        await redisClient.del(refreshKey);
        console.log('✅ Redis token silindi');
      } catch (redisError) {
        console.error('❌ Redis silme hatası:', redisError);
      }
    }

    return res.status(200).json({
      success: true,
      message: "Çıkış başarılı"
    });

  } catch (error) {
    console.error("❌ Logout hatası:", error);
    res.status(500).json({
      success: false,
      message: "Çıkış yapılırken bir hata oluştu",
      error: error.message
    });
  }
};

// Yeni token almak için refresh token endpoint'i
const refreshToken = async (req, res) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return res.status(400).json({
      success: false,
      message: 'Refresh token gereklidir'
    });
  }

  try {
    // Refresh token'ı doğrula
    const decoded = verifyRefreshToken(refreshToken);
    const userId = decoded.id;

    // Kullanıcıyı bul
    const user = await userModel.findUserById(userId);
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Geçersiz token'
      });
    }

    // Hesap aktif mi kontrol et
    if (!user.is_active) {
      return res.status(403).json({
        success: false,
        message: 'Hesabınız aktif değil. Lütfen yönetici ile iletişime geçin.'
      });
    }

    // Redis'ten token kontrolü (isteğe bağlı güvenlik katmanı)
    if (redisClient.isReady) {
      const redisToken = await redisClient.get(`refresh_${user.id}`);
      if (!redisToken || redisToken !== refreshToken) {
        return res.status(401).json({
          success: false,
          message: 'Geçersiz veya süresi dolmuş token'
        });
      }
    }

    // Yeni access token oluştur
    const accessToken = generateToken(user);

    // Yanıt
    res.status(200).json({
      success: true,
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Token yenileme hatası:', error);
    res.status(401).json({
      success: false,
      message: 'Geçersiz refresh token',
      error: error.message
    });
  }
};

const getMe = async (req, res) => {
  try {
    const user = await userModel.findUserById(req.user.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Kullanıcı bulunamadı'
      });
    }
    
    // Tenant bilgisini getir
    let tenantName = 'HistorAI Clinic'; // Default
    if (user.tenant_id) {
      const tenant = await userModel.getTenantById(user.tenant_id); 
      if (tenant) {
        tenantName = tenant.clinic_name || tenant.name || 'HistorAI Clinic'; 
      }
    }
    
    res.status(200).json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        phone_number: user.phone_number,
        role: user.role,
        birth_date: user.birth_date,
        tenant_name: tenantName,
        created_at: user.created_at,
        is_active: user.is_active,
        email_verified: user.email_verified,
      }
    });
  } catch (error) {
    console.error('Kullanıcı bilgisi getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Kullanıcı bilgileri getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// E-posta doğrulama
const verifyEmail = async (req, res) => {
  const { token } = req.params;
  const clientIp = req.ip || req.connection.remoteAddress;
  const userAgent = req.headers['user-agent'];
  
  try {
    const db = require('../config/db');
    
    console.log('🔍 Email doğrulama token:', token.substring(0, 20) + '...');
    
    // Token'a göre kullanıcıyı bul
    const user = await userModel.findUserByVerificationToken(token);
    
    if (!user) {
      // ✅ Başarısız doğrulama denemesini logla
      await logService.logActivity({
        tenant_id: null,
        user_id: null,
        action_type: 'email_verification_failed',
        action_details: {
          reason: 'invalid_token',
          token: token.substring(0, 10) + '...', // Güvenlik için sadece başını logla
          ip_address: clientIp
        },
        ip_address: clientIp,
        user_agent: userAgent
      });
      
      return res.status(400).json({
        success: false,
        message: 'Geçersiz veya süresi dolmuş doğrulama bağlantısı'
      });
    }
    
    console.log('✅ Kullanıcı bulundu:', {
      id: user.id,
      email: user.email,
      role: user.role,
      tenant_id: user.tenant_id,
      email_verified: user.email_verified
    });
    
    // Zaten doğrulanmış mı kontrol et
    if (user.email_verified) {
      console.log('⚠️ Email zaten doğrulanmış');
      return res.status(400).json({
        success: false,
        message: 'Bu e-posta adresi zaten doğrulanmış'
      });
    }
    
    // ✅ E-posta adresi doğrula (ama aktif etme!)
    const updatedUser = await userModel.verifyEmail(token);
    
    console.log('✅ Email doğrulandı:', {
      email: updatedUser.email,
      role: updatedUser.role,
      tenant_id: updatedUser.tenant_id
    });
    
    await logService.logActivity({
      tenant_id: updatedUser.tenant_id,
      user_id: updatedUser.id,
      action_type: 'email_verified',
      action_details: {
        email: updatedUser.email,
        verification_method: 'email_link',
        ip_address: clientIp
      },
      ip_address: clientIp,
      user_agent: userAgent
    });
    
    // ✅ KULLANICI ROLÜNE GÖRE FARKLI YANITLAR
    if (updatedUser.role === 'clinic_admin') {
      console.log('🔵 Clinic admin - Admin onayı bekleniyor');
      
      // Şifre gönderme! Sadece bilgilendirme
      res.status(200).json({
        success: true,
        message: 'E-posta adresiniz doğrulandı. Hesabınız yönetici onayı bekliyor. Onaylandıktan sonra giriş bilgileriniz e-posta ile gönderilecektir.',
        user: {
          email: updatedUser.email,
          first_name: updatedUser.first_name,
          last_name: updatedUser.last_name
        },
        requiresApproval: true
      });
      
    } else {
      // Diğer roller için normal akış
      res.status(200).json({
        success: true,
        message: 'E-posta adresiniz başarıyla doğrulandı. Şimdi giriş yapabilirsiniz.',
        user: {
          email: updatedUser.email,
          first_name: updatedUser.first_name,
          last_name: updatedUser.last_name
        }
      });
    }
    
  } catch (error) {
    console.error('❌❌❌ E-posta doğrulama hatası:', error);
    console.error('Stack:', error.stack);
    
    await logService.logActivity({
      tenant_id: null,
      user_id: null,
      action_type: 'email_verification_error',
      action_details: {
        error: error.message,
        ip_address: clientIp
      },
      ip_address: clientIp,
      user_agent: userAgent
    });
    
    res.status(500).json({
      success: false,
      message: 'E-posta doğrulama işlemi sırasında bir hata oluştu',
      error: error.message
    });
  }
};

// Yeni doğrulama e-postası gönder
const resendVerificationEmail = async (req, res) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  const { email } = req.body;
  const clientIp = req.ip || req.connection.remoteAddress;
  const userAgent = req.headers['user-agent'];
  
  try {
    // Kullanıcıyı e-posta ile bul
    const user = await userModel.findUserByEmail(email);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Bu e-posta adresiyle kayıtlı bir kullanıcı bulunamadı'
      });
    }
    
    // Kullanıcı zaten doğrulanmış mı kontrol et
    if (user.email_verified) {
      return res.status(400).json({
        success: false,
        message: 'Bu e-posta adresi zaten doğrulanmış'
      });
    }
    
    // Yeni doğrulama tokeni oluştur
    const updatedUser = await userModel.generateNewVerificationToken(user.id);
    
    // Doğrulama e-postası gönder
    const verificationUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verify-email/${updatedUser.verification_token}`;
    
    let emailPreviewUrl = null;
    
    try {
      const emailResult = await emailService.sendEmail(
        updatedUser.email,
        'HistorAI Clinic E-posta Doğrulama',
        emailService.getVerificationEmailTemplate(updatedUser.first_name, verificationUrl, updatedUser.tenant_id )
      );
      
      console.log('Doğrulama e-postası tekrar gönderildi:', updatedUser.email);
      
      // Ethereal preview URL'i varsa kaydet
      if (emailResult && emailResult.previewUrl) {
        emailPreviewUrl = emailResult.previewUrl;
        console.log('Doğrulama e-postası önizleme linki:', emailPreviewUrl);
      }
      
      // ✅ E-posta yeniden gönderimini logla
      await logService.logActivity({
        tenant_id: updatedUser.tenant_id,
        user_id: updatedUser.id,
        action_type: 'verification_email_resent',
        action_details: {
          email: updatedUser.email,
          ip_address: clientIp
        },
        ip_address: clientIp,
        user_agent: userAgent
      });
      
    } catch (emailError) {
      console.error('E-posta gönderme hatası (işleme devam ediliyor):', emailError.message);
      
      // ✅ E-posta gönderme hatasını logla
      await logService.logActivity({
        tenant_id: updatedUser.tenant_id,
        user_id: updatedUser.id,
        action_type: 'verification_email_resend_failed',
        action_details: {
          email: updatedUser.email,
          error: emailError.message,
          ip_address: clientIp
        },
        ip_address: clientIp,
        user_agent: userAgent
      });
    }
    
    // Başarılı yanıt
    const responseData = {
      success: true,
      message: 'Doğrulama e-postası tekrar gönderildi. Lütfen gelen kutunuzu kontrol edin.'
    };
    
    // Geliştirme ortamında preview URL'i de gönder
    if (process.env.NODE_ENV === 'development' && emailPreviewUrl) {
      responseData.emailPreview = emailPreviewUrl;
    }
    
    res.status(200).json(responseData);
  } catch (error) {
    console.error('Doğrulama e-postası yeniden gönderme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Doğrulama e-postası gönderilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Şifre sıfırlama isteği (forgotPassword fonksiyonu)
const forgotPassword = async (req, res) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  const { email } = req.body;
  const clientIp = req.ip || req.connection.remoteAddress;
  const userAgent = req.headers['user-agent'];
  
  try {
    const user = await userModel.findUserByEmail(email);
    
    let emailPreviewUrl = null;
    
    if (user) {
      // 6 haneli rastgele kod oluştur
      const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
      
      // Redis'e kaydet (15 dakika geçerlilik)
      if (redisClient.isReady) {
        await redisClient.set(`reset_${email}`, resetCode, {
          EX: 60 * 15 // 15 dakika
        });
        
        console.log('✅ Şifre sıfırlama kodu Redis\'e kaydedildi:', {
          email,
          code: resetCode,
          expiresIn: '15 dakika'
        });
      } else {
        throw new Error('Redis bağlantısı mevcut değil');
      }
      
      // Email gönder
      try {
        const emailResult = await emailService.sendEmail(
          user.email,
          'Şifre Sıfırlama',
          await emailService.getPasswordResetEmailTemplate(user.first_name, resetCode, user.tenant_id)
        );
        
        console.log('✅ Şifre sıfırlama emaili gönderildi:', user.email);
        
        if (emailResult && emailResult.previewUrl) {
          emailPreviewUrl = emailResult.previewUrl;
          console.log('📧 Email önizleme linki:', emailPreviewUrl);
        }
        
        // ✅ Şifre sıfırlama isteğini logla
        await logService.logActivity({
          tenant_id: user.tenant_id,
          user_id: user.id,
          action_type: 'password_reset_requested',
          action_details: {
            email,
            reset_method: 'email_code',
            ip_address: clientIp
          },
          ip_address: clientIp,
          user_agent: userAgent
        });
        
      } catch (emailError) {
        console.error('❌ Email gönderme hatası:', emailError);
        
        // Email gönderilemezse Redis'ten kodu sil
        await redisClient.del(`reset_${email}`);
        
        // ✅ Email hatası logla
        await logService.logActivity({
          tenant_id: user.tenant_id,
          user_id: user.id,
          action_type: 'password_reset_email_failed',
          action_details: {
            email,
            error: emailError.message,
            ip_address: clientIp
          },
          ip_address: clientIp,
          user_agent: userAgent
        });
        
        return res.status(500).json({
          success: false,
          message: 'Şifre sıfırlama emaili gönderilemedi. Lütfen daha sonra tekrar deneyin.'
        });
      }
    }
    
    // Başarılı yanıt (güvenlik için her durumda aynı mesaj)
    const responseData = {
      success: true,
      message: 'Eğer bu e-posta adresi sistemde kayıtlı ise, şifre sıfırlama kodu gönderildi. Lütfen email kutunuzu kontrol edin.'
    };
    
    // Geliştirme ortamında preview URL'i de gönder
    if (process.env.NODE_ENV === 'development' && emailPreviewUrl) {
      responseData.emailPreview = emailPreviewUrl;
    }
    
    res.status(200).json(responseData);
    
  } catch (error) {
    console.error('❌ Forgot password hatası:', error);
    
    // Sistem hatasını logla
    await logService.logActivity({
      tenant_id: null,
      user_id: null,
      action_type: 'password_reset_request_error',
      action_details: {
        email,
        error: error.message,
        ip_address: clientIp
      },
      ip_address: clientIp,
      user_agent: userAgent
    });
    
    res.status(500).json({
      success: false,
      message: 'Şifre sıfırlama işlemi sırasında bir hata oluştu. Lütfen daha sonra tekrar deneyin.'
    });
  }
};

// Yeni şifre belirleme
const resetPassword = async (req, res) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: errors.array()[0].msg,
      errors: errors.array()
    });
  }
  
  const { email, code, newPassword } = req.body;
  const clientIp = req.ip || req.connection.remoteAddress;
  const userAgent = req.headers['user-agent'];
  
  try {
    // Redis'ten kodu kontrol et
    if (!redisClient.isReady) {
      return res.status(500).json({
        success: false,
        message: 'Redis bağlantısı mevcut değil'
      });
    }
    
    const storedCode = await redisClient.get(`reset_${email}`);
    
    if (!storedCode) {
      return res.status(400).json({
        success: false,
        message: 'Kod bulunamadı veya süresi dolmuş'
      });
    }
    
    if (storedCode !== code) {
      return res.status(400).json({
        success: false,
        message: 'Geçersiz doğrulama kodu'
      });
    }
    
    // Kullanıcıyı bul
    const user = await userModel.findUserByEmail(email);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Kullanıcı bulunamadı'
      });
    }
    
    // Şifreyi güncelle
    await userModel.updatePassword(user.id, newPassword);
    
    // Redis'ten kodu sil
    await redisClient.del(`reset_${email}`);
    
    console.log('✅ Şifre başarıyla değiştirildi:', user.email);
    
    // Şifre değişikliğini logla
    await logService.logActivity({
      tenant_id: user.tenant_id,
      user_id: user.id,
      action_type: 'password_changed',
      action_details: {
        email,
        reset_method: 'email_code',
        ip_address: clientIp
      },
      ip_address: clientIp,
      user_agent: userAgent
    });
    
    // Bilgilendirme emaili gönder
    try {
      await emailService.sendEmail(
        user.email,
        'Şifre Değiştirildi',
        await emailService.getPasswordChangedEmailTemplate(user.first_name, user.tenant_id)
      );
    } catch (emailError) {
      console.error('❌ Şifre değişikliği bildirimi gönderilemedi:', emailError);
    }
    
    res.status(200).json({
      success: true,
      message: 'Şifreniz başarıyla değiştirildi. Giriş yapabilirsiniz.'
    });
    
  } catch (error) {
    console.error('❌ Reset password hatası:', error);
    
    // Sistem hatasını logla
    await logService.logActivity({
      tenant_id: null,
      user_id: null,
      action_type: 'password_reset_error',
      action_details: {
        email,
        error: error.message,
        ip_address: clientIp
      },
      ip_address: clientIp,
      user_agent: userAgent
    });
    
    res.status(500).json({
      success: false,
      message: 'Şifre değiştirme sırasında bir hata oluştu'
    });
  }
};


const verifyResetCode = async (req, res) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  const { email, code } = req.body;
  
  try {
    // Redis'ten kodu kontrol et
    if (!redisClient.isReady) {
      return res.status(500).json({
        success: false,
        message: 'Redis bağlantısı mevcut değil'
      });
    }
    
    const storedCode = await redisClient.get(`reset_${email}`);
    
    if (!storedCode) {
      return res.status(400).json({
        success: false,
        message: 'Kod bulunamadı veya süresi dolmuş. Lütfen yeni bir kod talep edin.'
      });
    }
    
    if (storedCode !== code) {
      return res.status(400).json({
        success: false,
        message: 'Geçersiz doğrulama kodu'
      });
    }
    
    // Kod doğru, başarılı yanıt dön
    res.status(200).json({
      success: true,
      message: 'Kod doğrulandı'
    });
    
  } catch (error) {
    console.error('❌ Verify reset code hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Kod doğrulama sırasında bir hata oluştu'
    });
  }
};

// Şifre değiştirme (oturum açmış kullanıcı için)
const changePassword = async (req, res) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }

  const { currentPassword, newPassword } = req.body;
  const clientIp = req.ip || req.connection.remoteAddress;
  const userAgent = req.headers['user-agent'];

  try {
    // Kullanıcıyı bul
    const user = await userModel.findUserByEmail(req.user.email);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Kullanıcı bulunamadı'
      });
    }

    // Mevcut şifreyi kontrol et
    const isMatch = await userModel.validatePassword(currentPassword, user.password);

    if (!isMatch) {
      // ✅ Başarısız şifre değiştirme denemesini logla
      await logService.logActivity({
        tenant_id: user.tenant_id,
        user_id: user.id,
        action_type: 'password_change_failed',
        action_details: {
          reason: 'incorrect_current_password',
          ip_address: clientIp
        },
        ip_address: clientIp,
        user_agent: userAgent
      });
      
      return res.status(401).json({
        success: false,
        message: 'Mevcut şifre yanlış'
      });
    }

    // Şifreyi güncelle
    await userModel.updatePassword(user.id, newPassword);

    // ✅ Başarılı şifre değiştirmeyi logla
    await logService.logActivity({
      tenant_id: user.tenant_id,
      user_id: user.id,
      action_type: 'password_changed',
      action_details: {
        email: user.email,
        change_method: 'authenticated_user',
        ip_address: clientIp
      },
      ip_address: clientIp,
      user_agent: userAgent
    });

    res.status(200).json({
      success: true,
      message: 'Şifreniz başarıyla güncellendi'
    });
  } catch (error) {
    console.error('Şifre değiştirme hatası:', error);
    
    // ✅ Sistem hatasını logla
    await logService.logActivity({
      tenant_id: req.user?.tenant_id || null,
      user_id: req.user?.id || null,
      action_type: 'password_change_error',
      action_details: {
        error: error.message,
        ip_address: clientIp
      },
      ip_address: clientIp,
      user_agent: userAgent
    });
    
    res.status(500).json({
      success: false,
      message: 'Şifre değiştirme işlemi sırasında bir hata oluştu',
      error: error.message
    });
  }
};

const updateMe = async (req, res) => {
  const userId = req.user.id;
  const { firstName, lastName, email, phone, birthDate } = req.body;
  const clientIp = req.ip || req.connection.remoteAddress;
  const userAgent = req.headers['user-agent'];

  try {
    // Eski kullanıcı bilgilerini al
    const oldUser = await userModel.findUserById(userId);
    
    if (!oldUser) {
      return res.status(404).json({
        success: false,
        message: 'Kullanıcı bulunamadı'
      });
    }

    // Email değişti mi kontrol et
    const emailChanged = oldUser.email !== email;
    
    // Email değiştiyse, yeni email'in kullanılıp kullanılmadığını kontrol et
    if (emailChanged) {
      const existingUser = await userModel.findUserByEmail(email);
      if (existingUser && existingUser.id !== userId) {
        return res.status(400).json({
          success: false,
          message: 'Bu e-posta adresi zaten kullanılıyor'
        });
      }
    }

    // Kullanıcı bilgilerini güncelle
    const updateData = {
      first_name: firstName,
      last_name: lastName,
      email: email,
      phone_number: phone,
      birth_date: birthDate
    };

    // Email değiştiyse, email_verified'ı false yap ve yeni token oluştur
    if (emailChanged) {
      const crypto = require('crypto');
      const verificationToken = crypto.randomBytes(32).toString('hex');
      const verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 saat
      
      updateData.email_verified = false;
      updateData.verification_token = verificationToken;
      updateData.verification_token_expires_at = verificationExpires;
    }

    const updatedUser = await userModel.updateUser(userId, updateData);
    
    // Değişen alanları tespit et
    const changes = {};
    if (oldUser.first_name !== firstName) changes.first_name = { old: oldUser.first_name, new: firstName };
    if (oldUser.last_name !== lastName) changes.last_name = { old: oldUser.last_name, new: lastName };
    if (oldUser.email !== email) changes.email = { old: oldUser.email, new: email };
    if (oldUser.phone_number !== phone) changes.phone_number = { old: oldUser.phone_number, new: phone };
    if (oldUser.birth_date !== birthDate) changes.birth_date = { old: oldUser.birth_date, new: birthDate };
    
    // ✅ Profil güncelleme işlemini logla
    await logService.logActivity({
      tenant_id: req.user.tenant_id,
      user_id: userId,
      action_type: 'profile_updated',
      action_details: {
        changed_fields: Object.keys(changes),
        changes: changes,
        email_changed: emailChanged,
        ip_address: clientIp
      },
      ip_address: clientIp,
      user_agent: userAgent
    });

    // Email değiştiyse doğrulama maili gönder
    if (emailChanged) {
      const verificationUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verify-email/${updatedUser.verification_token}`;
      
      try {
        await emailService.sendEmail(
          updatedUser.email,
          'E-posta Doğrulama',
          emailService.getVerificationEmailTemplate(updatedUser.first_name, verificationUrl, updatedUser.tenant_id)
        );
        
        console.log('✅ E-posta değişikliği doğrulama maili gönderildi:', updatedUser.email);
        
        // Email gönderimini logla
        await logService.logActivity({
          tenant_id: req.user.tenant_id,
          user_id: userId,
          action_type: 'email_change_verification_sent',
          action_details: {
            old_email: oldUser.email,
            new_email: updatedUser.email,
            ip_address: clientIp
          },
          ip_address: clientIp,
          user_agent: userAgent
        });
        
      } catch (emailError) {
        console.error('❌ E-posta gönderme hatası:', emailError);
        
        // Email hatası olsa bile profil güncellendi
        await logService.logActivity({
          tenant_id: req.user.tenant_id,
          user_id: userId,
          action_type: 'email_change_verification_failed',
          action_details: {
            new_email: updatedUser.email,
            error: emailError.message,
            ip_address: clientIp
          },
          ip_address: clientIp,
          user_agent: userAgent
        });
      }
    }
    
    res.json({ 
      success: true, 
      user: updatedUser,
      emailChanged: emailChanged,
      message: emailChanged 
        ? 'Profiliniz güncellendi. Yeni e-posta adresinizi doğrulamak için lütfen gelen kutunuzu kontrol edin.' 
        : 'Profiliniz başarıyla güncellendi.'
    });
  } catch (err) {
    console.error('updateMe error:', err);
    
    // ✅ Sistem hatasını logla
    await logService.logActivity({
      tenant_id: req.user?.tenant_id || null,
      user_id: userId,
      action_type: 'profile_update_error',
      action_details: {
        error: err.message,
        ip_address: clientIp
      },
      ip_address: clientIp,
      user_agent: userAgent
    });
    
    res.status(500).json({ 
      success: false, 
      message: 'Profil güncellenirken hata oluştu', 
      error: err.message 
    });
  }
};

// Hesabı dondur
const freezeAccount = async (req, res) => {
  const userId = req.user.id;
  const clientIp = req.ip || req.connection.remoteAddress;
  const userAgent = req.headers['user-agent'];

  try {
    // Kullanıcıyı bul
    const user = await userModel.findUserById(userId);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Kullanıcı bulunamadı'
      });
    }

    // Hesabı pasife çek
    await userModel.updateUser(userId, {
      is_active: false
    });

    // Log kaydet
    await logService.logActivity({
      tenant_id: user.tenant_id,
      user_id: userId,
      action_type: 'account_frozen',
      action_details: {
        email: user.email,
        frozen_by: 'self',
        ip_address: clientIp
      },
      ip_address: clientIp,
      user_agent: userAgent
    });

    // Redis'ten refresh token'ı sil
    if (redisClient.isReady) {
      try {
        const refreshKey = `refresh_${userId}`;
        await redisClient.del(refreshKey);
        console.log('✅ Redis token silindi (hesap donduruldu)');
      } catch (redisError) {
        console.error('❌ Redis silme hatası:', redisError);
      }
    }

    res.status(200).json({
      success: true,
      message: 'Hesabınız donduruldu. Tekrar aktifleştirmek için destek ekibi ile iletişime geçin.'
    });

  } catch (error) {
    console.error('Hesap dondurma hatası:', error);
    
    await logService.logActivity({
      tenant_id: req.user?.tenant_id || null,
      user_id: userId,
      action_type: 'account_freeze_error',
      action_details: {
        error: error.message,
        ip_address: clientIp
      },
      ip_address: clientIp,
      user_agent: userAgent
    });
    
    res.status(500).json({
      success: false,
      message: 'Hesap dondurulurken bir hata oluştu',
      error: error.message
    });
  }
};

const getDoctors = async (req, res) => {
  try {
    const { tenant_id, role } = req.user;

    const doctors = await userModel.getDoctors(tenant_id, role);

    res.status(200).json({
      success: true,
      count: doctors.length,
      data: doctors
    });
  } catch (error) {
    console.error('Doktorları getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Doktorlar alınamadı',
      error: error.message
    });
  }
};

const getNotificationPreferences = async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Kullanıcının bildirim tercihlerini al
    const preferences = await userModel.getUserNotificationPreferences(userId);
    
    res.status(200).json({
      success: true,
      data: preferences || {
        emailNotifications: true,
        smsNotifications: true,
        appointmentReminders: true,
        appUpdates: false,
        marketingEmails: false
      }
    });
  } catch (error) {
    console.error('Bildirim tercihleri getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Bildirim tercihleri alınamadı',
      error: error.message
    });
  }
};

const updateNotificationPreferences = async (req, res) => {
  try {
    const userId = req.user.id;
    const preferences = req.body;
    
    // Kullanıcının bildirim tercihlerini güncelle
    await userModel.updateUserNotificationPreferences(userId, preferences);
    
    await logService.logActivity({
      tenant_id: req.user.tenant_id,
      user_id: userId,
      action_type: 'notification_preferences_updated',
      action_details: {
        preferences: preferences,
        ip_address: req.ip || req.connection.remoteAddress
      },
      ip_address: req.ip || req.connection.remoteAddress,
      user_agent: req.headers['user-agent']
    });
    
    res.status(200).json({
      success: true,
      message: 'Bildirim tercihleri başarıyla güncellendi',
      data: preferences
    });
  } catch (error) {
    console.error('Bildirim tercihleri güncelleme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Bildirim tercihleri güncellenemedi',
      error: error.message
    });
  }
};

module.exports = {
  register,
  login,
  logout,
  getMe,
  verifyEmail,
  resendVerificationEmail,
  forgotPassword,
  verifyResetCode,
  resetPassword,
  changePassword,
  refreshToken,
  updateMe,
  freezeAccount,
  getDoctors,
  getNotificationPreferences,
  updateNotificationPreferences
};