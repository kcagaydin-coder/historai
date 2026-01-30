const jwt = require('jsonwebtoken');
const db = require('../config/db'); 

/**
 * Kimlik doğrulama middleware'i
 * 1. Authorization header'ındaki token'ı kontrol eder.
 * 2. Token'ı doğrular.
 * 3. Token'daki ID ile users tablosundan kullanıcının tam bilgilerini çeker.
 * 4. Eksiksiz kullanıcı objesini req.user'a atar.
 * 5. Email doğrulama kontrolü yapar
 */
const auth = async (req, res, next) => {
  // Authorization header'ı kontrol et
  const authHeader = req.header('Authorization');
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    console.log('HATA: Yetkilendirme token\'ı bulunamadı veya geçersiz format.');
    return res.status(401).json({
      success: false,
      message: 'Yetkilendirme token\'ı bulunamadı veya geçersiz format, erişim reddedildi'
    });
  }
  
  const token = authHeader.substring(7);
  
  try {
    // 1. Token'ı doğrula
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // 2. KULLANICIYI users TABLOSUNDAN ÇEK
    const userResult = await db.query(
      `SELECT 
        id, 
        email, 
        first_name, 
        last_name, 
        phone_number, 
        role, 
        tenant_id, 
        is_active,
        email_verified,
        created_at 
      FROM users 
      WHERE id = $1`,
      [decoded.id]
    );

    if (userResult.rows.length === 0) {
      console.log(`HATA: Token geçerli ama ID ${decoded.id} ile kullanıcı bulunamadı.`);
      return res.status(401).json({ 
        success: false,
        message: 'Yetkilendirme reddedildi. Kullanıcı bulunamadı.' 
      });
    }

    const user = userResult.rows[0];

    // 3. Email doğrulama kontrolü
    if (!user.email_verified) {
      console.log(`HATA: Kullanıcı ${user.email} email doğrulaması yapmamış`);
      return res.status(403).json({
        success: false,
        message: 'Lütfen önce e-posta adresinizi doğrulayın',
        needsVerification: true
      });
    }

    // ⚠️ is_active kontrolü KALDIRILDI - Sadece login'de kontrol edilecek
    
    // 4. Eksiksiz kullanıcı bilgilerini req.user'a ekle
    req.user = user; 
    
    // loadTenant middleware'i için tenantId'yi de atayalım
    req.tenantId = user.tenant_id;

    console.log(`AuthMiddleware: Kullanıcı başarıyla yüklendi: ${user.first_name} ${user.last_name}`);
    
    next();
  } catch (error) {
    console.error('Token doğrulama hatası:', error.message);
    
    // JWT hata mesajlarını kullanıcı dostu yap
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token süresi dolmuş. Lütfen tekrar giriş yapın.',
        expired: true
      });
    }
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Geçersiz token. Lütfen tekrar giriş yapın.',
        invalid: true
      });
    }
    
    return res.status(401).json({
      success: false,
      message: 'Geçersiz token, erişim reddedildi'
    });
  }
};

module.exports = auth;