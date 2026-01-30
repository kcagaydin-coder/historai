const express = require('express');
const { check, query } = require('express-validator');
const consultationController = require('../controllers/consultaions2');
const auth = require('../middleware/auth');

const router = express.Router();

/**
 * @swagger
 * components:
 *   schemas:
 *     ConsultationRequest:
 *       type: object
 *       required:
 *         - patient_id
 *         - to_doctor_id
 *         - consultation_type
 *         - template_id
 *         - content
 *       properties:
 *         id:
 *           type: integer
 *           description: Konsültasyon ID'si
 *         patient_id:
 *           type: integer
 *           description: Hasta ID'si
 *         from_doctor_id:
 *           type: integer
 *           description: Gönderen doktor ID'si
 *         to_doctor_id:
 *           type: integer
 *           description: Alıcı doktor ID'si
 *         consultation_type:
 *           type: string
 *           enum: [internal, external]
 *           description: Konsültasyon tipi
 *         template_id:
 *           type: string
 *           description: Şablon ID'si
 *         template_name:
 *           type: string
 *           description: Şablon adı
 *         from_specialty:
 *           type: string
 *           description: Gönderen branş
 *         to_specialty:
 *           type: string
 *           description: Alıcı branş
 *         content:
 *           type: string
 *           description: Konsültasyon içeriği
 *         status:
 *           type: string
 *           enum: [pending, responded, cancelled, completed]
 *           description: Konsültasyon durumu
 *         response:
 *           type: string
 *           description: Konsültasyon yanıtı
 *         priority:
 *           type: string
 *           enum: [low, normal, high, urgent]
 *           description: Öncelik
 *         created_at:
 *           type: string
 *           format: date-time
 *     ExternalDoctor:
 *       type: object
 *       required:
 *         - first_name
 *         - last_name
 *         - specialty
 *       properties:
 *         id:
 *           type: integer
 *         title:
 *           type: string
 *           example: "Prof. Dr."
 *         first_name:
 *           type: string
 *         last_name:
 *           type: string
 *         specialty:
 *           type: string
 *           example: "Kardiyoloji"
 *         hospital:
 *           type: string
 *         department:
 *           type: string
 *         phone:
 *           type: string
 *         email:
 *           type: string
 */

/**
 * @swagger
 * tags:
 *   name: Consultation Requests
 *   description: Konsültasyon yönetimi
 */

/**
 * @swagger
 * /api/consultation-requests:
 *   get:
 *     summary: Tüm konsültasyonları listeler
 *     tags: [Consultation Requests]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Konsültasyonlar başarıyla getirildi
 *       500:
 *         description: Sunucu hatası
 */
router.get('/', auth, consultationController.getAllConsultationRequests);

/**
 * @swagger
 * /api/consultation-requests/my:
 *   get:
 *     summary: Giriş yapan kullanıcının tüm konsültasyonlarını getirir (gönderilen ve alınan)
 *     tags: [Consultation Requests]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Konsültasyonlar başarıyla getirildi
 *       500:
 *         description: Sunucu hatası
 */
router.get('/my', auth, consultationController.getMyConsultations);

/**
 * @swagger
 * /api/consultation-requests/stats:
 *   get:
 *     summary: Konsültasyon istatistiklerini getirir
 *     tags: [Consultation Requests]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: doctor_id
 *         schema:
 *           type: integer
 *         description: Belirli bir doktor için istatistik (opsiyonel)
 *     responses:
 *       200:
 *         description: İstatistikler başarıyla getirildi
 *       500:
 *         description: Sunucu hatası
 */
router.get('/stats', auth, consultationController.getConsultationStats);

/**
 * @swagger
 * /api/consultation-requests/from-doctor/{doctor_id}:
 *   get:
 *     summary: Belirli bir doktorun gönderdiği konsültasyonları getirir
 *     tags: [Consultation Requests]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: doctor_id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Konsültasyonlar başarıyla getirildi
 *       500:
 *         description: Sunucu hatası
 */
router.get('/from-doctor/:doctor_id', auth, consultationController.getConsultationsByFromDoctor);

/**
 * @swagger
 * /api/consultation-requests/to-doctor/{doctor_id}:
 *   get:
 *     summary: Belirli bir doktora gönderilen konsültasyonları getirir
 *     tags: [Consultation Requests]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: doctor_id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Konsültasyonlar başarıyla getirildi
 *       500:
 *         description: Sunucu hatası
 */
router.get('/to-doctor/:doctor_id', auth, consultationController.getConsultationsByToDoctor);

/**
 * @swagger
 * /api/consultation-requests/patient/{patient_id}:
 *   get:
 *     summary: Belirli bir hastanın konsültasyonlarını getirir
 *     tags: [Consultation Requests]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: patient_id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Konsültasyonlar başarıyla getirildi
 *       500:
 *         description: Sunucu hatası
 */
router.get('/patient/:patient_id', auth, consultationController.getConsultationsByPatient);

/**
 * @swagger
 * /api/consultation-requests/status/{status}:
 *   get:
 *     summary: Duruma göre konsültasyonları getirir
 *     tags: [Consultation Requests]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: status
 *         required: true
 *         schema:
 *           type: string
 *           enum: [pending, responded, cancelled, completed]
 *     responses:
 *       200:
 *         description: Konsültasyonlar başarıyla getirildi
 *       500:
 *         description: Sunucu hatası
 */
router.get('/status/:status', auth, consultationController.getConsultationsByStatus);

/**
 * @swagger
 * /api/consultation-requests/external-doctors:
 *   get:
 *     summary: Tüm dış hekimleri listeler
 *     tags: [Consultation Requests]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dış hekimler başarıyla getirildi
 *       500:
 *         description: Sunucu hatası
 */
router.get('/external-doctors', auth, consultationController.getAllExternalDoctors);

/**
 * @swagger
 * /api/consultation-requests/external-doctors/specialty/{specialty}:
 *   get:
 *     summary: Uzmanlığa göre dış hekimleri getirir
 *     tags: [Consultation Requests]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: specialty
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Dış hekimler başarıyla getirildi
 *       500:
 *         description: Sunucu hatası
 */
router.get('/external-doctors/specialty/:specialty', auth, consultationController.getExternalDoctorsBySpecialty);

/**
 * @swagger
 * /api/consultation-requests:
 *   post:
 *     summary: Yeni konsültasyon oluşturur
 *     tags: [Consultation Requests]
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
 *               - to_doctor_id
 *               - consultation_type
 *               - template_id
 *               - content
 *             properties:
 *               patient_id:
 *                 type: integer
 *               to_doctor_id:
 *                 type: integer
 *               consultation_type:
 *                 type: string
 *                 enum: [internal, external]
 *               template_id:
 *                 type: string
 *               template_name:
 *                 type: string
 *               from_specialty:
 *                 type: string
 *               to_specialty:
 *                 type: string
 *               content:
 *                 type: string
 *               priority:
 *                 type: string
 *                 enum: [low, normal, high, urgent]
 *               notes:
 *                 type: string
 *     responses:
 *       201:
 *         description: Konsültasyon başarıyla oluşturuldu
 *       400:
 *         description: Geçersiz giriş
 *       500:
 *         description: Sunucu hatası
 */
router.post(
  '/',
  [
    auth,
    check('patient_id').isInt().withMessage('Hasta ID\'si geçerli bir tamsayı olmalıdır'),
    check('to_doctor_id').isInt().withMessage('Hekim ID\'si geçerli bir tamsayı olmalıdır'),
    check('consultation_type').isIn(['internal', 'external']).withMessage('Konsültasyon tipi internal veya external olmalıdır'),
    check('template_id').notEmpty().withMessage('Şablon ID\'si gereklidir'),
    check('content').notEmpty().withMessage('İçerik gereklidir')
  ],
  consultationController.createConsultationRequest
);

/**
 * @swagger
 * /api/consultation-requests/external-doctors:
 *   post:
 *     summary: Yeni dış hekim ekler
 *     tags: [Consultation Requests]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - first_name
 *               - last_name
 *               - specialty
 *             properties:
 *               title:
 *                 type: string
 *               first_name:
 *                 type: string
 *               last_name:
 *                 type: string
 *               specialty:
 *                 type: string
 *               hospital:
 *                 type: string
 *               department:
 *                 type: string
 *               phone:
 *                 type: string
 *               email:
 *                 type: string
 *               notes:
 *                 type: string
 *     responses:
 *       201:
 *         description: Dış hekim başarıyla eklendi
 *       400:
 *         description: Geçersiz giriş
 *       500:
 *         description: Sunucu hatası
 */
router.post(
  '/external-doctors',
  [
    auth,
    check('first_name').notEmpty().withMessage('Ad gereklidir'),
    check('last_name').notEmpty().withMessage('Soyad gereklidir'),
    check('specialty').notEmpty().withMessage('Uzmanlık alanı gereklidir')
  ],
  consultationController.createExternalDoctor
);

/**
 * @swagger
 * /api/consultation-requests/{id}:
 *   get:
 *     summary: ID'ye göre konsültasyon getirir
 *     tags: [Consultation Requests]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Konsültasyon başarıyla getirildi
 *       404:
 *         description: Konsültasyon bulunamadı
 *       500:
 *         description: Sunucu hatası
 */
router.get('/:id', auth, consultationController.getConsultationRequestById);

/**
 * @swagger
 * /api/consultation-requests/{id}:
 *   put:
 *     summary: Konsültasyon günceller
 *     tags: [Consultation Requests]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               status:
 *                 type: string
 *               priority:
 *                 type: string
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Konsültasyon başarıyla güncellendi
 *       404:
 *         description: Konsültasyon bulunamadı
 *       500:
 *         description: Sunucu hatası
 */
router.put('/:id', auth, consultationController.updateConsultationRequest);

/**
 * @swagger
 * /api/consultation-requests/{id}/respond:
 *   post:
 *     summary: Konsültasyona yanıt verir
 *     tags: [Consultation Requests]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - response
 *             properties:
 *               response:
 *                 type: string
 *     responses:
 *       200:
 *         description: Konsültasyon yanıtlandı
 *       404:
 *         description: Konsültasyon bulunamadı
 *       500:
 *         description: Sunucu hatası
 */
router.post(
  '/:id/respond',
  [
    auth,
    check('response').notEmpty().withMessage('Yanıt metni gereklidir')
  ],
  consultationController.respondToConsultation
);

/**
 * @swagger
 * /api/consultation-requests/{id}:
 *   delete:
 *     summary: Konsültasyon siler
 *     tags: [Consultation Requests]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Konsültasyon başarıyla silindi
 *       404:
 *         description: Konsültasyon bulunamadı
 *       500:
 *         description: Sunucu hatası
 */
router.delete('/:id', auth, consultationController.deleteConsultationRequest);

module.exports = router;