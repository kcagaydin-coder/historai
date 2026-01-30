const express = require('express');
const router = express.Router();
const { check, query } = require('express-validator');
const treatmentController = require('../controllers/treatments');
const authMiddleware = require('../middleware/auth');
const checkPermission = require('../middleware/checkPermission');

router.post(
  '/material-usage',
  authMiddleware,
  [
    check('treatment_id', 'Tedavi ID gereklidir ve bir sayı olmalıdır').isInt().not().isEmpty(),
    check('inventory_id', 'Envanter ID gereklidir ve bir sayı olmalıdır').isInt().not().isEmpty(),
    check('quantity_used', 'Kullanılan miktar gereklidir ve bir sayı olmalıdır').isFloat({ gt: 0 }).not().isEmpty(),
    check('unit_price', 'Birim fiyat gereklidir ve bir sayı olmalıdır').isFloat({ min: 0 }).not().isEmpty(),
  ],
  treatmentController.createMaterialUsage 
);

router.get(
  '/:treatmentId/material-usage',
  authMiddleware,
  treatmentController.getTreatmentMaterialUsage
);

router.get(
  '/:treatmentId/material-cost',
  authMiddleware,
  treatmentController.getTreatmentMaterialCost
);

router.put(
  '/:treatmentId/material-usage/:inventoryId',
  authMiddleware,
  treatmentController.updateMaterialUsage
);

router.delete('/:treatmentId/material-usage/:inventoryId', 
  authMiddleware, 
  treatmentController.deleteMaterialUsage
);

/**
 * @swagger
 * components:
 *   schemas:
 *     TreatmentType:
 *       type: object
 *       required:
 *         - name
 *       properties:
 *         id:
 *           type: integer
 *           description: Tedavi tipi ID'si
 *         name:
 *           type: string
 *           description: Tedavi tipi adı
 *         description:
 *           type: string
 *           description: Tedavi tipi açıklaması
 *         created_at:
 *           type: string
 *           format: date-time
 *           description: Oluşturulma tarihi
 *         updated_at:
 *           type: string
 *           format: date-time
 *           description: Güncelleme tarihi
 *       example:
 *         name: "Diş Çekimi"
 *         description: "Zarar görmüş veya tedavi edilemeyecek dişlerin çekimi"
 *       
 *     Treatment:
 *       type: object
 *       required:
 *         - patient_id
 *         - doctor_id
 *         - treatment_type_id
 *         - description
 *         - price
 *       properties:
 *         id:
 *           type: integer
 *           description: Tedavi ID'si
 *         patient_id:
 *           type: integer
 *           description: Hasta ID'si
 *         doctor_id:
 *           type: integer
 *           description: Doktor ID'si
 *         treatment_type_id:
 *           type: integer
 *           description: Tedavi tipi ID'si
 *         description:
 *           type: string
 *           description: Tedavi açıklaması
 *         tooth_number:
 *           type: string
 *           description: Diş numarası
 *         tooth_count:
 *           type: integer
 *           description: Diş sayısı
 *           default: 1
 *         price:
 *           type: number
 *           format: float
 *           description: Tedavi fiyatı
 *         status:
 *           type: string
 *           description: Tedavi durumu
 *           enum: [planned, in-progress, completed]
 *           default: planned
 *         treatment_date:
 *           type: string
 *           format: date-time
 *           description: Tedavi tarihi
 *         control_date:
 *           type: string
 *           format: date-time
 *           description: Kontrol tarihi
 *         notes:
 *           type: string
 *           description: Tedavi notları
 *         created_at:
 *           type: string
 *           format: date-time
 *           description: Oluşturulma tarihi
 *         updated_at:
 *           type: string
 *           format: date-time
 *           description: Güncelleme tarihi
 *       example:
 *         patient_id: 1
 *         doctor_id: 2
 *         treatment_type_id: 1
 *         description: "Üst çene sol molar diş çekimi"
 *         tooth_number: "26"
 *         tooth_count: 1
 *         price: 500.00
 *         status: "planned"
 *         treatment_date: "2023-06-15T10:00:00Z"
 *         control_date: "2023-06-22T10:00:00Z"
 *         notes: "Lokal anestezi ile yapılacak"
 *
 *     TreatmentReport:
 *       type: object
 *       properties:
 *         patient_id:
 *           type: integer
 *           description: Hasta ID'si
 *         patient_first_name:
 *           type: string
 *           description: Hasta adı
 *         patient_last_name:
 *           type: string
 *           description: Hasta soyadı
 *         total_treatments:
 *           type: integer
 *           description: Toplam tedavi sayısı
 *         completed_treatments:
 *           type: integer
 *           description: Tamamlanan tedavi sayısı
 *         planned_treatments:
 *           type: integer
 *           description: Planlanan tedavi sayısı
 *         in_progress_treatments:
 *           type: integer
 *           description: Devam eden tedavi sayısı
 *         total_price:
 *           type: number
 *           format: float
 *           description: Toplam tedavi tutarı
 *         first_treatment_date:
 *           type: string
 *           format: date-time
 *           description: İlk tedavi tarihi
 *         last_treatment_date:
 *           type: string
 *           format: date-time
 *           description: Son tedavi tarihi
 */

/**
 * @swagger
 * tags:
 *   name: Treatments
 *   description: Tedavi yönetimi
 */

/**************************/
/* TEDAVİ TİPİ ROTALARI */
/**************************/

/**
 * @swagger
 * /api/treatments/types:
 *   get:
 *     summary: Tüm tedavi tiplerini listeler
 *     tags: [Treatments]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Tedavi tipleri başarıyla getirildi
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
 *                     $ref: '#/components/schemas/TreatmentType'
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.get('/types', authMiddleware, treatmentController.getAllTreatmentTypes);

/**
 * @swagger
 * /api/treatments/types:
 *   post:
 *     summary: Yeni tedavi tipi oluşturur
 *     tags: [Treatments]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *                 description: Tedavi tipi adı
 *               description:
 *                 type: string
 *                 description: Tedavi tipi açıklaması
 *     responses:
 *       201:
 *         description: Tedavi tipi başarıyla oluşturuldu
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/TreatmentType'
 *       400:
 *         description: Geçersiz giriş verileri
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.post(
  '/types',
  authMiddleware,
  checkPermission('treatmentType.create'),
  [
    check('name', 'Tedavi tipi adı gereklidir').not().isEmpty()
  ],
  treatmentController.createTreatmentType
);

/**
 * @swagger
 * /api/treatments/types/{id}:
 *   put:
 *     summary: Tedavi tipini günceller
 *     tags: [Treatments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Tedavi tipi ID'si
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *                 description: Tedavi tipi adı
 *               description:
 *                 type: string
 *                 description: Tedavi tipi açıklaması
 *     responses:
 *       200:
 *         description: Tedavi tipi başarıyla güncellendi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/TreatmentType'
 *       400:
 *         description: Geçersiz giriş verileri
 *       401:
 *         description: Yetkisiz erişim
 *       404:
 *         description: Tedavi tipi bulunamadı
 *       500:
 *         description: Sunucu hatası
 */
router.put(
  '/types/:id',
  authMiddleware,
  checkPermission('treatmentType.update'),
  [
    check('name', 'Tedavi tipi adı gereklidir').not().isEmpty()
  ],
  treatmentController.updateTreatmentType
);

/**
 * @swagger
 * /api/treatments/types/{id}:
 *   delete:
 *     summary: Tedavi tipini siler
 *     tags: [Treatments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Tedavi tipi ID'si
 *     responses:
 *       200:
 *         description: Tedavi tipi başarıyla silindi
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
 *                   example: "Tedavi tipi başarıyla silindi"
 *                 data:
 *                   $ref: '#/components/schemas/TreatmentType'
 *       400:
 *         description: Bu tedavi tipine bağlı tedaviler bulunmaktadır
 *       401:
 *         description: Yetkisiz erişim
 *       404:
 *         description: Tedavi tipi bulunamadı
 *       500:
 *         description: Sunucu hatası
 */
router.delete(
  '/types/:id', 
  authMiddleware, 
  checkPermission('treatmentType.delete'),
  treatmentController.deleteTreatmentType
);

/**********************/
/* TEDAVİ ROTALARI */
/**********************/

/**
 * @swagger
 * /api/treatments:
 *   get:
 *     summary: Tüm tedavileri listeler
 *     tags: [Treatments]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Tedaviler başarıyla getirildi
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
 *                     $ref: '#/components/schemas/Treatment'
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.get('/', authMiddleware, treatmentController.getAllTreatments);

/**
 * @swagger
 * /api/treatments/{id}:
 *   get:
 *     summary: Belirli bir tedaviyi getirir
 *     tags: [Treatments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Tedavi ID'si
 *     responses:
 *       200:
 *         description: Tedavi başarıyla getirildi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Treatment'
 *       401:
 *         description: Yetkisiz erişim
 *       404:
 *         description: Tedavi bulunamadı
 *       500:
 *         description: Sunucu hatası
 */
router.get('/:id', authMiddleware, checkPermission('treatments.view_details'), treatmentController.getTreatmentById);

/**
 * @swagger
 * /api/treatments/patient/{patient_id}:
 *   get:
 *     summary: Bir hastanın tüm tedavilerini getirir
 *     tags: [Treatments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: patient_id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Hasta ID'si
 *     responses:
 *       200:
 *         description: Hasta tedavileri başarıyla getirildi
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
 *                     $ref: '#/components/schemas/Treatment'
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.get('/patient/:patient_id', authMiddleware, checkPermission('treatments.view'), treatmentController.getTreatmentsByPatient);

/**
 * @swagger
 * /api/treatments/doctor/{doctor_id}:
 *   get:
 *     summary: Bir doktorun tüm tedavilerini getirir
 *     tags: [Treatments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: doctor_id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Doktor ID'si
 *     responses:
 *       200:
 *         description: Doktor tedavileri başarıyla getirildi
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
 *                     $ref: '#/components/schemas/Treatment'
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.get('/doctor/:doctor_id', authMiddleware, treatmentController.getTreatmentsByDoctor);

/**
 * @swagger
 * /api/treatments/status/{status}:
 *   get:
 *     summary: Belirli bir durumdaki tüm tedavileri getirir
 *     tags: [Treatments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: status
 *         required: true
 *         schema:
 *           type: string
 *           enum: [planned, in-progress, completed]
 *         description: Tedavi durumu
 *     responses:
 *       200:
 *         description: Tedaviler başarıyla getirildi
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
 *                     $ref: '#/components/schemas/Treatment'
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.get('/status/:status', authMiddleware, treatmentController.getTreatmentsByStatus);

/**
 * @swagger
 * /api/treatments/upcoming-controls:
 *   get:
 *     summary: Yaklaşan kontrol randevularını getirir
 *     tags: [Treatments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: days
 *         schema:
 *           type: integer
 *           default: 7
 *         description: Kaç gün içindeki kontrollerı getirmek istediğiniz
 *     responses:
 *       200:
 *         description: Yaklaşan kontroller başarıyla getirildi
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
 *                     $ref: '#/components/schemas/Treatment'
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.get('/upcoming-controls', authMiddleware, treatmentController.getUpcomingControlTreatments);

/**
 * @swagger
 * /api/treatments:
 *   post:
 *     summary: Yeni tedavi oluşturur
 *     tags: [Treatments]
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
 *               - treatment_type_id
 *               - description
 *               - price
 *             properties:
 *               patient_id:
 *                 type: integer
 *               doctor_id:
 *                 type: integer
 *               treatment_type_id:
 *                 type: integer
 *               description:
 *                 type: string
 *               tooth_number:
 *                 type: string
 *               tooth_count:
 *                 type: integer
 *                 default: 1
 *               price:
 *                 type: number
 *               status:
 *                 type: string
 *                 enum: [planned, in-progress, completed]
 *                 default: planned
 *               treatment_date:
 *                 type: string
 *                 format: date-time
 *               control_date:
 *                 type: string
 *                 format: date-time
 *               notes:
 *                 type: string
 *     responses:
 *       201:
 *         description: Tedavi başarıyla oluşturuldu
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Treatment'
 *       400:
 *         description: Geçersiz giriş verileri
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.post(
  '/',
  authMiddleware, checkPermission('treatments.create'),
  [
    check('patient_id', 'Hasta ID\'si gereklidir').isInt(),
    check('doctor_id', 'Doktor ID\'si gereklidir').isInt(),
    check('treatment_type_id', 'Tedavi tipi ID\'si gereklidir').isInt(),
    check('description', 'Tedavi açıklaması gereklidir').not().isEmpty(),
    check('price', 'Geçerli bir tedavi fiyatı gereklidir').isFloat({ min: 0 })
  ],
  treatmentController.createTreatment
);

/**
 * @swagger
 * /api/treatments/{id}:
 *   put:
 *     summary: Tedavi bilgilerini günceller
 *     tags: [Treatments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Tedavi ID'si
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
 *               treatment_type_id:
 *                 type: integer
 *               description:
 *                 type: string
 *               tooth_number:
 *                 type: string
 *               tooth_count:
 *                 type: integer
 *               price:
 *                 type: number
 *               status:
 *                 type: string
 *                 enum: [planned, in-progress, completed]
 *               treatment_date:
 *                 type: string
 *                 format: date-time
 *               control_date:
 *                 type: string
 *                 format: date-time
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Tedavi başarıyla güncellendi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Treatment'
 *       400:
 *         description: Geçersiz giriş verileri
 *       401:
 *         description: Yetkisiz erişim
 *       404:
 *         description: Tedavi bulunamadı
 *       500:
 *         description: Sunucu hatası
 */
router.put('/:id', authMiddleware,checkPermission('treatments.update'), treatmentController.updateTreatment);

/**
 * @swagger
 * /api/treatments/{id}/status:
 *   patch:
 *     summary: Tedavi durumunu günceller
 *     tags: [Treatments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Tedavi ID'si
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
 *                 enum: [planned, in-progress, completed]
 *     responses:
 *       200:
 *         description: Tedavi durumu başarıyla güncellendi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Treatment'
 *       400:
 *         description: Geçersiz durum
 *       401:
 *         description: Yetkisiz erişim
 *       404:
 *         description: Tedavi bulunamadı
 *       500:
 *         description: Sunucu hatası
 */
router.patch(
  '/:id/status',
  authMiddleware,
  [
    check('status', 'Geçerli bir durum gereklidir').isIn(['planned', 'in-progress', 'completed'])
  ],
  treatmentController.updateTreatmentStatus
);

/**
 * @swagger
 * /api/treatments/{id}:
 *   delete:
 *     summary: Tedaviyi siler
 *     tags: [Treatments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Tedavi ID'si
 *     responses:
 *       200:
 *         description: Tedavi başarıyla silindi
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
 *                   example: "Tedavi başarıyla silindi"
 *                 data:
 *                   $ref: '#/components/schemas/Treatment'
 *       401:
 *         description: Yetkisiz erişim
 *       404:
 *         description: Tedavi bulunamadı
 *       500:
 *         description: Sunucu hatası
 */
router.delete('/:id', authMiddleware, checkPermission('treatments.delete'), treatmentController.deleteTreatment);

/**********************/
/* RAPOR ROTALARI */
/**********************/

/**
 * @swagger
 * /api/treatments/reports/patient/{patient_id}:
 *   get:
 *     summary: Hasta tedavi raporunu getirir
 *     tags: [Treatments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: patient_id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Hasta ID'si
 *     responses:
 *       200:
 *         description: Hasta tedavi raporu başarıyla getirildi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/TreatmentReport'
 *       401:
 *         description: Yetkisiz erişim
 *       404:
 *         description: Hasta bulunamadı veya tedavisi yok
 *       500:
 *         description: Sunucu hatası
 */
router.get('/reports/patient/:patient_id', authMiddleware, treatmentController.getPatientTreatmentReport);

/**
 * @swagger
 * /api/treatments/reports/completed:
 *   get:
 *     summary: Belirli bir tarih aralığındaki tamamlanmış tedavileri getirir
 *     tags: [Treatments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: start_date
 *         required: true
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Başlangıç tarihi
 *       - in: query
 *         name: end_date
 *         required: true
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Bitiş tarihi
 *     responses:
 *       200:
 *         description: Tamamlanmış tedaviler raporu başarıyla getirildi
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
 *                     $ref: '#/components/schemas/Treatment'
 *       400:
 *         description: Geçersiz tarih aralığı
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.get(
  '/reports/completed',
  authMiddleware,
  [
    query('start_date', 'Geçerli bir başlangıç tarihi gereklidir').isISO8601(),
    query('end_date', 'Geçerli bir bitiş tarihi gereklidir').isISO8601()
  ],
  treatmentController.getCompletedTreatmentsReport
);

module.exports = router; 