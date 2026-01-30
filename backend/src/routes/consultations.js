const express = require('express');
const { check, query } = require('express-validator');
const consultationController = require('../controllers/consultations');
const auth = require('../middleware/auth');

const router = express.Router();

router.get('/doctor/:doctor_id', auth, consultationController.getConsultationsByDoctor);

//konsültasyon tipleri içim
router.get('/types', consultationController.getAllConsultationTypes);
/**
 * @swagger
 * components:
 *   schemas:
 *     Consultation:
 *       type: object
 *       required:
 *         - patient_id
 *         - consultation_date
 *         - consultation_type
 *       properties:
 *         id:
 *           type: integer
 *           description: Danışma ID'si
 *         patient_id:
 *           type: integer
 *           description: Hasta ID'si
 *         user_id:
 *           type: integer
 *           description: Danışmayı oluşturan kullanıcı ID'si
 *         consultation_date:
 *           type: string
 *           format: date-time
 *           description: Danışma tarihi ve saati
 *         consultation_type:
 *           type: string
 *           description: Danışma türü (İlk Muayene, Kontrol, Acil, vs.)
 *         notes:
 *           type: string
 *           description: Danışma notları
 *         created_at:
 *           type: string
 *           format: date-time
 *           description: Oluşturulma tarihi
 *         updated_at:
 *           type: string
 *           format: date-time
 *           description: Güncellenme tarihi
 *       example:
 *         id: 1
 *         patient_id: 5
 *         user_id: 2
 *         consultation_date: "2023-05-15T14:30:00Z"
 *         consultation_type: "İlk Muayene"
 *         notes: "Hasta diş ağrısı şikayeti ile geldi. Sağ alt molar bölgesinde hassasiyet mevcut."
 *         created_at: "2023-05-15T10:00:00Z"
 *         updated_at: "2023-05-15T10:00:00Z"
 *
 *     ConsultationReport:
 *       type: object
 *       properties:
 *         patient_id:
 *           type: integer
 *           description: Hasta ID'si
 *         patient_first_name:
 *           type: string
 *           description: Hastanın adı
 *         patient_last_name:
 *           type: string
 *           description: Hastanın soyadı
 *         total_consultations:
 *           type: integer
 *           description: Toplam danışma sayısı
 *         unique_consultation_types:
 *           type: integer
 *           description: Farklı danışma türü sayısı
 *         first_consultation_date:
 *           type: string
 *           format: date-time
 *           description: İlk danışma tarihi
 *         last_consultation_date:
 *           type: string
 *           format: date-time
 *           description: Son danışma tarihi
 *       example:
 *         patient_id: 5
 *         patient_first_name: "Ahmet"
 *         patient_last_name: "Yılmaz"
 *         total_consultations: 8
 *         unique_consultation_types: 3
 *         first_consultation_date: "2022-01-15T10:00:00Z"
 *         last_consultation_date: "2023-05-15T14:30:00Z"
 */

/**
 * @swagger
 * tags:
 *   name: Consultations
 *   description: Danışma yönetimi
 */

/**
 * @swagger
 * /api/consultations:
 *   get:
 *     summary: Tüm danışmaları listeler
 *     tags: [Consultations]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Danışmalar başarıyla getirildi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 count:
 *                   type: integer
 *                   example: 10
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Consultation'
 *       500:
 *         description: Sunucu hatası
 */
router.get('/', auth, consultationController.getAllConsultations);

/**
 * @swagger
 * /api/consultations/patient/{patient_id}:
 *   get:
 *     summary: Belirli bir hastanın tüm danışmalarını getirir
 *     tags: [Consultations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: patient_id
 *         schema:
 *           type: integer
 *         required: true
 *         description: Hasta ID'si
 *     responses:
 *       200:
 *         description: Hasta danışmaları başarıyla getirildi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 count:
 *                   type: integer
 *                   example: 5
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Consultation'
 *       500:
 *         description: Sunucu hatası
 */
router.get('/patient/:patient_id', auth, consultationController.getConsultationsByPatient);

/**
 * @swagger
 * /api/consultations/user/{user_id}:
 *   get:
 *     summary: Belirli bir kullanıcının tüm danışmalarını getirir
 *     tags: [Consultations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: user_id
 *         schema:
 *           type: integer
 *         required: true
 *         description: Kullanıcı ID'si
 *     responses:
 *       200:
 *         description: Kullanıcı danışmaları başarıyla getirildi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 count:
 *                   type: integer
 *                   example: 15
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Consultation'
 *       500:
 *         description: Sunucu hatası
 */
router.get('/user/:user_id', auth, consultationController.getConsultationsByUser);

/**
 * @swagger
 * /api/consultations/date-range:
 *   get:
 *     summary: Belirli bir tarih aralığındaki tüm danışmaları getirir
 *     tags: [Consultations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: start_date
 *         schema:
 *           type: string
 *           format: date
 *         required: true
 *         description: Başlangıç tarihi (YYYY-MM-DD)
 *       - in: query
 *         name: end_date
 *         schema:
 *           type: string
 *           format: date
 *         required: true
 *         description: Bitiş tarihi (YYYY-MM-DD)
 *     responses:
 *       200:
 *         description: Danışmalar başarıyla getirildi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 count:
 *                   type: integer
 *                   example: 8
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Consultation'
 *       400:
 *         description: Geçersiz tarih formatı
 *       500:
 *         description: Sunucu hatası
 */
router.get(
  '/date-range',
  [
    auth,
    query('start_date').isDate().withMessage('Başlangıç tarihi geçerli bir tarih olmalıdır (YYYY-MM-DD)'),
    query('end_date').isDate().withMessage('Bitiş tarihi geçerli bir tarih olmalıdır (YYYY-MM-DD)')
  ],
  consultationController.getConsultationsByDateRange
);

/**
 * @swagger
 * /api/consultations/type/{consultation_type}:
 *   get:
 *     summary: Belirli türdeki tüm danışmaları getirir
 *     tags: [Consultations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: consultation_type
 *         schema:
 *           type: string
 *         required: true
 *         description: Danışma türü
 *     responses:
 *       200:
 *         description: Danışmalar başarıyla getirildi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 count:
 *                   type: integer
 *                   example: 6
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Consultation'
 *       500:
 *         description: Sunucu hatası
 */
router.get('/type/:consultation_type', auth, consultationController.getConsultationsByType);

/**
 * @swagger
 * /api/consultations/today:
 *   get:
 *     summary: Bugünkü tüm danışmaları getirir
 *     tags: [Consultations]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Bugünkü danışmalar başarıyla getirildi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 count:
 *                   type: integer
 *                   example: 4
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Consultation'
 *       500:
 *         description: Sunucu hatası
 */
router.get('/today/list', auth, consultationController.getTodaysConsultations);

/**
 * @swagger
 * /api/consultations:
 *   post:
 *     summary: Yeni bir danışma oluşturur
 *     tags: [Consultations]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - patient_id
 *               - consultation_date
 *               - consultation_type
 *             properties:
 *               patient_id:
 *                 type: integer
 *                 description: Hasta ID'si
 *               consultation_date:
 *                 type: string
 *                 format: date-time
 *                 description: Danışma tarihi ve saati
 *               consultation_type:
 *                 type: string
 *                 description: Danışma türü
 *               notes:
 *                 type: string
 *                 description: Danışma notları
 *               user_id:
 *                 type: integer
 *                 description: Kullanıcı ID'si (opsiyonel, belirtilmezse oturum açan kullanıcı kullanılır)
 *     responses:
 *       201:
 *         description: Danışma başarıyla oluşturuldu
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
 *                   example: "Danışma başarıyla oluşturuldu"
 *                 data:
 *                   $ref: '#/components/schemas/Consultation'
 *       400:
 *         description: Geçersiz giriş verileri
 *       500:
 *         description: Sunucu hatası
 */
router.post(
  '/',
  [
    auth,
    check('patient_id').isInt().withMessage('Hasta ID\'si geçerli bir tamsayı olmalıdır'),
    check('consultation_date').isISO8601().toDate().withMessage('Geçerli bir tarih formatı olmalıdır'),
    check('consultation_type').notEmpty().withMessage('Danışma türü gereklidir')
  ],
  consultationController.createConsultation
);

/**
 * @swagger
 * /api/consultations/reports/patient/{patient_id}:
 *   get:
 *     summary: Belirli bir hastanın danışma raporunu getirir
 *     tags: [Consultations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: patient_id
 *         schema:
 *           type: integer
 *         required: true
 *         description: Hasta ID'si
 *     responses:
 *       200:
 *         description: Hasta danışma raporu başarıyla getirildi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/ConsultationReport'
 *       404:
 *         description: Hasta bulunamadı veya danışma kaydı yok
 *       500:
 *         description: Sunucu hatası
 */
router.get('/reports/patient/:patient_id', auth, consultationController.getPatientConsultationReport);

/**
 * @swagger
 * /api/consultations/reports/user/{user_id}:
 *   get:
 *     summary: Belirli bir kullanıcının danışma raporunu getirir
 *     tags: [Consultations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: user_id
 *         schema:
 *           type: integer
 *         required: true
 *         description: Kullanıcı ID'si
 *     responses:
 *       200:
 *         description: Kullanıcı danışma raporu başarıyla getirildi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     user_id:
 *                       type: integer
 *                       example: 2
 *                     user_first_name:
 *                       type: string
 *                       example: "Mehmet"
 *                     user_last_name:
 *                       type: string
 *                       example: "Demir"
 *                     total_consultations:
 *                       type: integer
 *                       example: 45
 *                     unique_consultation_types:
 *                       type: integer
 *                       example: 4
 *                     unique_patients:
 *                       type: integer
 *                       example: 30
 *                     first_consultation_date:
 *                       type: string
 *                       format: date-time
 *                       example: "2022-01-01T10:00:00Z"
 *                     last_consultation_date:
 *                       type: string
 *                       format: date-time
 *                       example: "2023-05-20T15:30:00Z"
 *       404:
 *         description: Kullanıcı bulunamadı veya danışma kaydı yok
 *       500:
 *         description: Sunucu hatası
 */
router.get('/reports/user/:user_id', auth, consultationController.getUserConsultationReport);

/**
 * @swagger
 * /api/consultations/{id}:
 *   get:
 *     summary: Belirli bir danışmayı getirir
 *     tags: [Consultations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *         description: Danışma ID'si
 *     responses:
 *       200:
 *         description: Danışma başarıyla getirildi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Consultation'
 *       404:
 *         description: Danışma bulunamadı
 *       500:
 *         description: Sunucu hatası
 */
router.get('/:id', auth, consultationController.getConsultationById);
/**
 * @swagger
 * /api/consultations/{id}:
 *   put:
 *     summary: Mevcut bir danışmayı günceller
 *     tags: [Consultations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *         description: Danışma ID'si
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               patient_id:
 *                 type: integer
 *                 description: Hasta ID'si
 *               consultation_date:
 *                 type: string
 *                 format: date-time
 *                 description: Danışma tarihi ve saati
 *               consultation_type:
 *                 type: string
 *                 description: Danışma türü
 *               notes:
 *                 type: string
 *                 description: Danışma notları
 *               user_id:
 *                 type: integer
 *                 description: Kullanıcı ID'si
 *     responses:
 *       200:
 *         description: Danışma başarıyla güncellendi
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
 *                   example: "Danışma başarıyla güncellendi"
 *                 data:
 *                   $ref: '#/components/schemas/Consultation'
 *       400:
 *         description: Geçersiz giriş verileri
 *       404:
 *         description: Danışma bulunamadı
 *       500:
 *         description: Sunucu hatası
 */
router.put(
  '/:id',
  [
    auth,
    check('patient_id').optional().isInt().withMessage('Hasta ID\'si geçerli bir tamsayı olmalıdır'),
    check('consultation_date').optional().isISO8601().toDate().withMessage('Geçerli bir tarih formatı olmalıdır'),
    check('consultation_type').optional().notEmpty().withMessage('Danışma türü boş olamaz')
  ],
  consultationController.updateConsultation
);

/**
 * @swagger
 * /api/consultations/{id}:
 *   delete:
 *     summary: Bir danışmayı siler
 *     tags: [Consultations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *         description: Danışma ID'si
 *     responses:
 *       200:
 *         description: Danışma başarıyla silindi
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
 *                   example: "Danışma başarıyla silindi"
 *                 data:
 *                   type: object
 *                   example: {}
 *       404:
 *         description: Danışma bulunamadı
 *       500:
 *         description: Sunucu hatası
 */
router.delete('/:id', auth, consultationController.deleteConsultation);

module.exports = router; 