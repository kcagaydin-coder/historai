const express = require('express');
const router = express.Router();
const { check, query, body } = require('express-validator');
const appointmentController = require('../controllers/appointments');
const authMiddleware = require('../middleware/auth');
const checkPermission = require('../middleware/checkPermission');

/**
 * @swagger
 * components:
 *   schemas:
 *     Appointment:
 *       type: object
 *       required:
 *         - patient_id
 *         - doctor_id
 *         - appointment_type
 *         - appointment_date
 *       properties:
 *         id:
 *           type: integer
 *           description: Randevu ID'si
 *         patient_id:
 *           type: integer
 *           description: Hasta ID'si
 *         doctor_id:
 *           type: integer
 *           description: Doktor ID'si
 *         appointment_type:
 *           type: string
 *           description: Randevu türü
 *         appointment_date:
 *           type: string
 *           format: date-time
 *           description: Randevu tarihi ve saati
 *         duration:
 *           type: integer
 *           description: Randevu süresi (dakika cinsinden)
 *           default: 30
 *         status:
 *           type: string
 *           description: Randevu durumu
 *           enum: [scheduled, completed, cancelled, no-show]
 *           default: scheduled
 *         notes:
 *           type: string
 *           description: Randevu notları
 *         created_at:
 *           type: string
 *           format: date-time
 *           description: Randevu oluşturulma tarihi
 *         updated_at:
 *           type: string
 *           format: date-time
 *           description: Randevu güncelleme tarihi
 *       example:
 *         patient_id: 1
 *         doctor_id: 2
 *         appointment_type: "Muayene"
 *         appointment_date: "2023-05-15T10:30:00Z"
 *         duration: 30
 *         status: "scheduled"
 *         notes: "Dişeti şikayeti"
 */

/**
 * @swagger
 * tags:
 *   name: Appointments
 *   description: Randevu yönetimi API'leri
 */

/**
 * @swagger
 * /api/appointments:
 *   get:
 *     summary: Tüm randevuları getir
 *     tags: [Appointments]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Randevuların listesi başarıyla getirildi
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
 *                   example: 2
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Appointment'
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.get('/', authMiddleware, checkPermission('appointments.view'), appointmentController.getAllAppointments);

/**
 * @swagger
 * /api/appointments/{id}:
 *   get:
 *     summary: Belirli bir randevuyu ID'sine göre getir
 *     tags: [Appointments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *         description: Randevu ID'si
 *     responses:
 *       200:
 *         description: Randevu başarıyla getirildi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Appointment'
 *       404:
 *         description: Randevu bulunamadı
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.get('/:id', authMiddleware, checkPermission('appointments.view'), appointmentController.getAppointmentById);

/**
 * @swagger
 * /api/appointments/doctor/{doctor_id}:
 *   get:
 *     summary: Belirli bir doktorun randevularını getir
 *     tags: [Appointments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: doctor_id
 *         schema:
 *           type: integer
 *         required: true
 *         description: Doktor ID'si
 *     responses:
 *       200:
 *         description: Doktorun randevuları başarıyla getirildi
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
 *                   example: 2
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Appointment'
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.get('/doctor/:doctor_id', authMiddleware, checkPermission('appointments.view'), appointmentController.getAppointmentsByDoctor);

/**
 * @swagger
 * /api/appointments/patient/{patient_id}:
 *   get:
 *     summary: Belirli bir hastanın randevularını getir
 *     tags: [Appointments]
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
 *         description: Hastanın randevuları başarıyla getirildi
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
 *                   example: 2
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Appointment'
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.get('/patient/:patient_id', authMiddleware, checkPermission('appointments.view'), appointmentController.getAppointmentsByPatient);

/**
 * @swagger
 * /api/appointments/dates:
 *   get:
 *     summary: Tarih aralığındaki randevuları getir
 *     tags: [Appointments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: start_date
 *         schema:
 *           type: string
 *           format: date-time
 *         required: true
 *         description: Başlangıç tarihi
 *       - in: query
 *         name: end_date
 *         schema:
 *           type: string
 *           format: date-time
 *         required: true
 *         description: Bitiş tarihi
 *     responses:
 *       200:
 *         description: Tarih aralığındaki randevular başarıyla getirildi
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
 *                   example: 2
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Appointment'
 *       400:
 *         description: Geçersiz tarih aralığı
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.get(
  '/dates',
  authMiddleware, checkPermission('appointments.view'),
  [
    query('start_date', 'Geçerli bir başlangıç tarihi gereklidir').isISO8601(),
    query('end_date', 'Geçerli bir bitiş tarihi gereklidir').isISO8601()
  ],
  appointmentController.getAppointmentsByDateRange
);

/**
 * @swagger
 * /api/appointments/today:
 *   get:
 *     summary: Bugünkü randevuları getir
 *     tags: [Appointments]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Bugünkü randevular başarıyla getirildi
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
 *                   example: 2
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Appointment'
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.get('/today', authMiddleware, checkPermission('appointments.view'), appointmentController.getTodaysAppointments);

router.post('/quick', 
  authMiddleware,
  checkPermission('appointments.create'),
  [
    body('first_name').notEmpty().withMessage('Ad gereklidir'),
    body('last_name').notEmpty().withMessage('Soyad gereklidir'),
    body('identity_number')
      .notEmpty().withMessage('TC Kimlik No gereklidir')
      .isLength({ min: 11, max: 11 }).withMessage('TC Kimlik No 11 haneli olmalıdır'),
    body('phone_number')
      .notEmpty().withMessage('Telefon numarası gereklidir')
      .isLength({ min: 10, max: 10 }).withMessage('Telefon numarası 10 haneli olmalıdır'),
    body('doctor_id').notEmpty().withMessage('Doktor seçimi gereklidir'),
    body('appointment_type').notEmpty().withMessage('Randevu türü gereklidir'),
    body('appointment_date').notEmpty().withMessage('Randevu tarihi gereklidir')
  ],
  appointmentController.createQuickAppointment
);

/**
 * @swagger
 * /api/appointments:
 *   post:
 *     summary: Yeni randevu oluştur
 *     tags: [Appointments]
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
 *               - doctor_id
 *               - appointment_type
 *               - appointment_date
 *             properties:
 *               patient_id:
 *                 type: integer
 *               doctor_id:
 *                 type: integer
 *               appointment_type:
 *                 type: string
 *               appointment_date:
 *                 type: string
 *                 format: date-time
 *               duration:
 *                 type: integer
 *                 default: 30
 *               notes:
 *                 type: string
 *     responses:
 *       201:
 *         description: Randevu başarıyla oluşturuldu
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Appointment'
 *       400:
 *         description: Geçersiz veriler veya randevu çakışması
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.post(
  '/',
  authMiddleware, checkPermission('appointments.create'), 
  [
    check('patient_id', 'Hasta ID\'si gereklidir').isInt(),
    check('doctor_id', 'Doktor ID\'si gereklidir').isInt(),
    check('appointment_type', 'Randevu türü gereklidir').not().isEmpty(),
    check('appointment_date', 'Geçerli bir randevu tarihi gereklidir').isISO8601()
  ],
  appointmentController.createAppointment
);

/**
 * @swagger
 * /api/appointments/{id}:
 *   put:
 *     summary: Randevuyu güncelle
 *     tags: [Appointments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *         description: Randevu ID'si
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               patient_id:
 *                 type: integer
 *               doctor_id:
 *                 type: integer
 *               appointment_type:
 *                 type: string
 *               appointment_date:
 *                 type: string
 *                 format: date-time
 *               duration:
 *                 type: integer
 *               status:
 *                 type: string
 *                 enum: [scheduled, completed, cancelled, no-show]
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Randevu başarıyla güncellendi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Appointment'
 *       400:
 *         description: Geçersiz veriler veya randevu çakışması
 *       404:
 *         description: Randevu bulunamadı
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.put('/:id', authMiddleware, checkPermission('appointments.update'),  appointmentController.updateAppointment);

/**
 * @swagger
 * /api/appointments/{id}/status:
 *   patch:
 *     summary: Randevu durumunu güncelle
 *     tags: [Appointments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *         description: Randevu ID'si
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [scheduled, completed, cancelled, no-show]
 *     responses:
 *       200:
 *         description: Randevu durumu başarıyla güncellendi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Appointment'
 *       400:
 *         description: Geçersiz durum
 *       404:
 *         description: Randevu bulunamadı
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.patch(
  '/:id/status',
  authMiddleware, checkPermission('appointments.update'),
  [
    check('status', 'Geçerli bir durum gereklidir').isIn(['scheduled', 'completed', 'cancelled', 'no-show'])
  ],
  appointmentController.updateAppointmentStatus
);

/**
 * @swagger
 * /api/appointments/{id}:
 *   delete:
 *     summary: Randevuyu sil
 *     tags: [Appointments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *         description: Randevu ID'si
 *     responses:
 *       200:
 *         description: Randevu başarıyla silindi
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
 *                   example: "Randevu başarıyla silindi"
 *                 data:
 *                   $ref: '#/components/schemas/Appointment'
 *       404:
 *         description: Randevu bulunamadı
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.delete('/:id', authMiddleware, checkPermission('appointments.delete'), appointmentController.deleteAppointment);
/**
 * @swagger
 * /api/appointments/{id}/edit:
 *   get:
 *     summary: Randevuyu düzenlemek için bilgileri getir
 *     tags: [Appointments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *         description: Düzenlenecek randevu ID'si
 *     responses:
 *       200:
 *         description: Randevu düzenleme bilgileri başarıyla getirildi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Appointment'
 *       404:
 *         description: Randevu bulunamadı
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.get('/:id/edit', authMiddleware, checkPermission('appointments.view'), appointmentController.getAppointmentById);


module.exports = router; 