const express = require('express');
const router = express.Router();
const { check } = require('express-validator');
const authController = require('../controllers/auth');
const authMiddleware = require('../middleware/auth');
const { loadTenant, requireTenant, requireMasterAdmin } = require('../middleware/tenantIsolation');
const db = require('../config/db');
const {loginLimiter, loginEmailLimiter, forgotPasswordLimiter, speedLimiter} = require('../middleware/rateLimitMiddleware');
/**
 * @swagger
 * components:
 *   schemas:
 *     User:
 *       type: object
 *       required:
 *         - email
 *         - password
 *         - first_name
 *         - last_name
 *       properties:
 *         id:
 *           type: integer
 *           description: Kullanıcı ID'si
 *         email:
 *           type: string
 *           format: email
 *           description: Kullanıcı e-posta adresi
 *         password:
 *           type: string
 *           format: password
 *           description: Kullanıcı şifresi
 *         first_name:
 *           type: string
 *           description: Kullanıcının adı
 *         last_name:
 *           type: string
 *           description: Kullanıcının soyadı
 *         phone_number:
 *           type: string
 *           description: Kullanıcının telefon numarası
 *         role:
 *           type: string
 *           description: Kullanıcının rolü (admin, doctor, user)
 *         created_at:
 *           type: string
 *           format: date-time
 *           description: Kullanıcı oluşturulma tarihi
 *         email_verified:
 *           type: boolean
 *           description: Kullanıcı e-posta adresi doğrulanmış mı
 *         is_active:
 *           type: boolean
 *           description: Kullanıcı hesabı aktif mi
 *   securitySchemes:
 *     bearerAuth:
 *       type: http
 *       scheme: bearer
 *       bearerFormat: JWT
 */

/**
 * @swagger
 * tags:
 *   name: Auth
 *   description: Kullanıcı kimlik doğrulama API'leri
 */

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Yeni kullanıcı kayıt işlemi
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *               - first_name
 *               - last_name
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *                 format: password
 *                 minLength: 6
 *               first_name:
 *                 type: string
 *               last_name:
 *                 type: string
 *               phone_number:
 *                 type: string
 *               role:
 *                 type: string
 *                 enum: [admin, doctor, user]
 *                 default: user
 *     responses:
 *       201:
 *         description: Kullanıcı başarıyla oluşturuldu ve token gönderildi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 token:
 *                   type: string
 *                   example: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 *                 user:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                       example: 1
 *                     email:
 *                       type: string
 *                       example: user@example.com
 *                     first_name:
 *                       type: string
 *                       example: Ali
 *                     last_name:
 *                       type: string
 *                       example: Yılmaz
 *                     role:
 *                       type: string
 *                       example: user
 *       400:
 *         description: Geçersiz veriler
 *       500:
 *         description: Sunucu hatası
 */
router.post(
  '/register',
  [
    check('email', 'Geçerli bir e-posta giriniz').isEmail(),
    check('password', 'Şifre en az 6 karakter olmalıdır').isLength({ min: 6 }),
    check('first_name', 'Ad alanı gereklidir').not().isEmpty(),
    check('last_name', 'Soyad alanı gereklidir').not().isEmpty()
  ],
  authController.register
);

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Kullanıcı girişi
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *                 format: password
 *     responses:
 *       200:
 *         description: Başarılı giriş, token gönderildi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 token:
 *                   type: string
 *                   example: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 *                 user:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                       example: 1
 *                     email:
 *                       type: string
 *                       example: user@example.com
 *                     first_name:
 *                       type: string
 *                       example: Ali
 *                     last_name:
 *                       type: string
 *                       example: Yılmaz
 *                     role:
 *                       type: string
 *                       example: user
 *       400:
 *         description: Geçersiz veriler
 *       401:
 *         description: Geçersiz kullanıcı bilgileri
 *       500:
 *         description: Sunucu hatası
 */
router.post(
  '/login',
  loginLimiter, // IP bazlı: 5 istek / 5 dakika
  loginEmailLimiter, // Email bazlı: 10 istek / 15 dakika
  speedLimiter,
  [
    check('email', 'Geçerli bir e-posta giriniz').isEmail(),
    check('password', 'Şifre gereklidir').exists()
  ],
  authController.login
);

router.post(
  '/logout',
  speedLimiter,
  authMiddleware, 
  loadTenant,  // ✅ Bu middleware eklenmeli
  authController.logout
);
/**
 * @swagger
 * /api/auth/me:
 *   get:
 *     summary: Mevcut kullanıcının bilgilerini getir
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Kullanıcı bilgileri başarıyla getirildi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 user:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                       example: 1
 *                     email:
 *                       type: string
 *                       example: user@example.com
 *                     first_name:
 *                       type: string
 *                       example: Ali
 *                     last_name:
 *                       type: string
 *                       example: Yılmaz
 *                     phone_number:
 *                       type: string
 *                       example: "05551234567"
 *                     role:
 *                       type: string
 *                       example: user
 *                     created_at:
 *                       type: string
 *                       format: date-time
 *                       example: "2023-05-20T10:30:00Z"
 *                     email_verified:
 *                       type: boolean
 *                       example: true
 *                     is_active:
 *                       type: boolean
 *                       example: true
 *       401:
 *         description: Yetkisiz erişim
 *       404:
 *         description: Kullanıcı bulunamadı
 *       500:
 *         description: Sunucu hatası
 */
router.get('/me', authMiddleware, loadTenant, authController.getMe);

/**
 * @swagger
 * /api/auth/verify-email/{token}:
 *   get:
 *     summary: E-posta adresini doğrula
 *     tags: [Auth]
 *     parameters:
 *       - in: path
 *         name: token
 *         schema:
 *           type: string
 *         required: true
 *         description: E-posta doğrulama tokeni
 *     responses:
 *       200:
 *         description: E-posta başarıyla doğrulandı
 *       400:
 *         description: Geçersiz veya süresi dolmuş token
 */
router.get('/verify-email/:token', speedLimiter, authController.verifyEmail);

/**
 * @swagger
 * /api/auth/resend-verification:
 *   post:
 *     summary: Doğrulama e-postasını yeniden gönder
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *     responses:
 *       200:
 *         description: Doğrulama e-postası yeniden gönderildi
 *       400:
 *         description: E-posta zaten doğrulanmış
 *       404:
 *         description: Kullanıcı bulunamadı
 */
router.post(
  '/resend-verification', forgotPasswordLimiter,
  [
    check('email', 'Geçerli bir e-posta adresi giriniz').isEmail()
  ],
  authController.resendVerificationEmail
);

/**
 * @swagger
 * /api/auth/forgot-password:
 *   post:
 *     summary: Şifre sıfırlama isteği gönder
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *     responses:
 *       200:
 *         description: Şifre sıfırlama kodu başarıyla gönderildi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Şifre sıfırlama kodu e-posta adresinize gönderildi
 *       400:
 *         description: Geçersiz veriler
 *       404:
 *         description: Kullanıcı bulunamadı
 *       500:
 *         description: Sunucu hatası
 */
router.post(
  '/forgot-password', forgotPasswordLimiter,
  [
    check('email', 'Geçerli bir e-posta giriniz').isEmail()
  ],
  authController.forgotPassword
);

// Şifre sıfırlama kodunu doğrula
router.post('/verify-reset-code',
  [
    check('email').isEmail().withMessage('Geçerli bir e-posta adresi girin'),
    check('code').isLength({ min: 6, max: 6 }).withMessage('Kod 6 haneli olmalıdır')
  ],
  authController.verifyResetCode
);

// Yeni şifre belirle
router.post('/reset-password',
  [
    check('email').isEmail().withMessage('Geçerli bir e-posta adresi girin'),
    check('code')
      .notEmpty().withMessage('Doğrulama kodu gereklidir')
      .isLength({ min: 6, max: 6 }).withMessage('Kod 6 haneli olmalıdır'),
    check('newPassword')
      .notEmpty().withMessage('Yeni şifre gereklidir')
      .isLength({ min: 8 }).withMessage('Şifre en az 8 karakter olmalıdır')
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).withMessage('Şifre en az bir büyük harf, bir küçük harf ve bir rakam içermelidir')
  ],
  authController.resetPassword
);

/**
 * @swagger
 * /api/auth/change-password:
 *   post:
 *     summary: Şifre değiştirme (oturum açmış kullanıcı için)
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - currentPassword
 *               - newPassword
 *             properties:
 *               currentPassword:
 *                 type: string
 *                 format: password
 *               newPassword:
 *                 type: string
 *                 format: password
 *                 minLength: 6
 *     responses:
 *       200:
 *         description: Şifre başarıyla değiştirildi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Şifreniz başarıyla güncellendi
 *       400:
 *         description: Geçersiz veriler
 *       401:
 *         description: Mevcut şifre yanlış
 *       500:
 *         description: Sunucu hatası
 */
router.post(
  '/change-password',
  authMiddleware,
  [
    check('currentPassword', 'Mevcut şifre gereklidir').exists(),
    check('newPassword', 'Yeni şifre en az 6 karakter olmalıdır').isLength({ min: 6 })
  ],
  authController.changePassword
);

/**
 * @swagger
 * /api/auth/refresh-token:
 *   post:
 *     summary: Refresh token ile yeni access token alma
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - refreshToken
 *             properties:
 *               refreshToken:
 *                 type: string
 *     responses:
 *       200:
 *         description: Başarılı, yeni access token gönderildi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 accessToken:
 *                   type: string
 *                   example: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 *                 user:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                       example: 1
 *                     email:
 *                       type: string
 *                       example: user@example.com
 *                     first_name:
 *                       type: string
 *                       example: Ali
 *                     last_name:
 *                       type: string
 *                       example: Yılmaz
 *                     role:
 *                       type: string
 *                       example: user
 *       401:
 *         description: Geçersiz refresh token
 *       500:
 *         description: Sunucu hatası
 */
router.post('/refresh-token',loginLimiter, authController.refreshToken);
// Mevcut kullanıcıyı güncelle
router.put('/me', authMiddleware,loadTenant, authController.updateMe);

router.get('/notification-preferences', authMiddleware, loadTenant, authController.getNotificationPreferences);

router.put('/notification-preferences', authMiddleware, loadTenant, authController.updateNotificationPreferences);

router.post('/freeze-account', authMiddleware, authController.freezeAccount);

router.get('/doctors', authMiddleware, loadTenant, requireTenant, authController.getDoctors);

router.put('/change-password', authMiddleware,loadTenant, authController.changePassword);

router.get('/tenant-info', authMiddleware, loadTenant, async (req, res) => {
  try {
    const user = req.user;

    // 👉 Master admin ise özel logic
    if (user.role === 'master_admin') {
      const tenantRes = await db.query(`
        SELECT clinic_name, contact_email
        FROM tenants
        WHERE is_active = true
        LIMIT 1
      `);

      if (tenantRes.rows.length === 0) {
        return res.status(200).json({
          name: "Tüm Klinikler",
          tenantEmail: "N/A",
          userEmail: user.email,
          admin: `${user.first_name} ${user.last_name}`,
        });
      }

      const t = tenantRes.rows[0];

      return res.status(200).json({
        name: t.clinic_name,
        tenantEmail: t.contact_email,  // ❗ master admin için tenant email burada
        userEmail: user.email,
        admin: `${user.first_name} ${user.last_name}`,
      });
    }

    const tenantResult = await db.query(
      `SELECT
        clinic_name as name,
        contact_email as email
       FROM tenants
       WHERE id = $1 AND is_active = true`,
      [req.tenantId]
    );

    if (tenantResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Klinik bilgisi bulunamadı',
      });
    }

    res.json({
      name: tenantResult.rows[0].name,
      tenantEmail: tenantResult.rows[0].email,
      userEmail: user.email,
      admin: `${user.first_name} ${user.last_name}`
    });
  } catch (error) {
    console.error('Tenant info error:', error);
    res.status(500).json({
      success: false,
      message: 'Klinik bilgileri yüklenirken hata oluştu',
    });
  }
});
module.exports = router; 