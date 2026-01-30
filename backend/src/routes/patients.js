const express = require('express');
const router = express.Router();
const { check } = require('express-validator');
const patientController = require('../controllers/patients');
const authMiddleware = require('../middleware/auth');
const { loadTenant, requireTenant } = require('../middleware/tenantIsolation');
const checkPermission = require('../middleware/checkPermission');
const { maskPatientData } = require('../middleware/dataMasking');
const {ROLES} = require('../config/permissions')

/**
 * @swagger
 * components:
 *   schemas:
 *     Patient:
 *       type: object
 *       required:
 *         - first_name
 *         - last_name
 *         - phone_number
 *         - identity_number
 *         - birth_date
 *       properties:
 *         id:
 *           type: integer
 *           description: Hasta ID'si
 *         first_name:
 *           type: string
 *           description: Hastanın adı
 *         last_name:
 *           type: string
 *           description: Hastanın soyadı
 *         phone_number:
 *           type: string
 *           description: Hastanın telefon numarası
 *         identity_number:
 *           type: string
 *           description: Hastanın TC Kimlik No
 *         birth_date:
 *           type: string
 *           format: date
 *           description: Hastanın doğum tarihi
 *         birth_place:
 *           type: string
 *           description: Hastanın doğum yeri
 *         sms_permission:
 *           type: boolean
 *           description: SMS gönderim izni
 *         nationality:
 *           type: string
 *           description: Hastanın uyruğu
 *         protocol_number:
 *           type: string
 *           description: Protokol numarası
 *         doctor_id:
 *           type: integer
 *           description: İlgili doktor ID'si
 *         patient_group:
 *           type: string
 *           description: Hasta grubu
 *         important_note:
 *           type: string
 *           description: Önemli not
 *         profession:
 *           type: string
 *           description: Meslek
 *         reference:
 *           type: string
 *           description: Referans
 *         gender:
 *           type: string
 *           description: Cinsiyet
 *         blood_type:
 *           type: string
 *           description: Kan grubu
 *         face_shape:
 *           type: string
 *           description: Hastanın yüz şekli
 *         patient_type:
 *           type: string
 *           description: Hastanın türü
 *         health_type:
 *           type: string
 *           description: Sağlık türü
 *         discount_percentage:
 *           type: integer
 *           description: İndirim yüzdesi
 *         created_at:
 *           type: string
 *           format: date-time
 *           description: Oluşturulma tarihi
 *         updated_at:
 *           type: string
 *           format: date-time
 *           description: Güncelleme tarihi
 *       example:
 *         first_name: Ahmet
 *         last_name: Yılmaz
 *         phone_number: "05301234567"
 *         identity_number: "12345678901"
 *         birth_date: "1980-01-01"
 *         birth_place: "Ankara"
 *         sms_permission: true
 *         nationality: "TC"
 *         protocol_number: "P12345"
 *         gender: "Erkek"
 *         blood_type: "A Rh+"
 *     
 *     EmergencyContact:
 *       type: object
 *       required:
 *         - first_name
 *         - last_name
 *         - phone_number
 *         - relationship
 *       properties:
 *         first_name:
 *           type: string
 *           description: Acil durumda aranacak kişinin adı
 *         last_name:
 *           type: string
 *           description: Acil durumda aranacak kişinin soyadı
 *         phone_number:
 *           type: string
 *           description: Acil durumda aranacak kişinin telefon numarası
 *         relationship:
 *           type: string
 *           description: Yakınlık durumu
 *     
 *     Anamnesis:
 *       type: object
 *       properties:
 *         current_treatment:
 *           type: boolean
 *           description: Şu anda herhangi bir tedavi görüyor mu?
 *         current_medication:
 *           type: string
 *           description: Kullanılan ilaçlar
 *         has_disease:
 *           type: boolean
 *           description: Herhangi bir hastalığı var mı?
 *         disease_details:
 *           type: string
 *           description: Hastalık detayları
 *         radiotherapy:
 *           type: boolean
 *           description: Baş ve boyun bölgesinde radyoterapi gördü mü?
 *         bleeding_problem:
 *           type: boolean
 *           description: Cerrahi müdahale veya yaralanma sonrası kanama uzun sürer mi?
 *         drug_allergy:
 *           type: boolean
 *           description: İlaç alerjisi var mı?
 *         allergy_details:
 *           type: string
 *           description: Alerji detayları
 *         other_medical_issues:
 *           type: string
 *           description: Diğer tıbbi sorunlar
 *         pregnancy_info:
 *           type: string
 *           description: Hamilelik, düşük, adet ve menapoz bilgileri
 *         bad_habits:
 *           type: string
 *           description: Kötü alışkanlıklar
 *         last_dental_visit:
 *           type: string
 *           format: date
 *           description: En son dişhekimi muayenesi/tedavisi
 *     
 *     ContactInfo:
 *       type: object
 *       properties:
 *         secondary_phone:
 *           type: string
 *           description: GSM2
 *         work_phone:
 *           type: string
 *           description: İş telefonu
 *         fax:
 *           type: string
 *           description: Fax
 *         home_phone:
 *           type: string
 *           description: Ev telefonu
 *         email:
 *           type: string
 *           description: E-posta
 *         home_address:
 *           type: string
 *           description: Ev adresi
 *         city:
 *           type: string
 *           description: Şehir
 *         district:
 *           type: string
 *           description: İlçe
 *         neighborhood:
 *           type: string
 *           description: Semt
 *         work_address:
 *           type: string
 *           description: İş adresi
 */

/**
 * @swagger
 * tags:
 *   name: Patients
 *   description: Hasta yönetimi API'leri
 */

/**
 * @swagger
 * /api/patients:
 *   get:
 *     summary: Tüm hastaları getir
 *     tags: [Patients]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Hastaların listesi başarıyla getirildi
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
 *                     $ref: '#/components/schemas/Patient'
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.get('/', 
  authMiddleware, 
  loadTenant, 
  requireTenant,
  (req, res, next) => {
    // Support ise view_masked, diğerleri view_full
    const permission = req.user.role === 'optiva_support' 
      ? 'patients.view_masked' 
      : 'patients.view_full';
    
    return checkPermission(permission)(req, res, next);
  },
  patientController.getAllPatients
);router.get('/doctor/:doctor_id', authMiddleware, loadTenant, requireTenant, checkPermission('patients.view_full'), patientController.getPatientsByDoctor);

/**
 * @swagger
 * /api/patients:
 *   post:
 *     summary: Yeni hasta oluştur
 *     tags: [Patients]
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
 *               - phone_number
 *               - identity_number
 *               - birth_date
 *             properties:
 *               first_name:
 *                 type: string
 *               last_name:
 *                 type: string
 *               phone_number:
 *                 type: string
 *               identity_number:
 *                 type: string
 *               birth_date:
 *                 type: string
 *                 format: date
 *               birth_place:
 *                 type: string
 *               sms_permission:
 *                 type: boolean
 *               nationality:
 *                 type: string
 *               protocol_number:
 *                 type: string
 *               doctor_id:
 *                 type: integer
 *               patient_group:
 *                 type: string
 *               important_note:
 *                 type: string
 *               profession:
 *                 type: string
 *               reference:
 *                 type: string
 *               gender:
 *                 type: string
 *               blood_type:
 *                 type: string
 *               face_shape:
 *                 type: string
 *               patient_type:
 *                 type: string
 *               health_type:
 *                 type: string
 *               discount_percentage:
 *                 type: integer
 *               emergency_contact:
 *                 $ref: '#/components/schemas/EmergencyContact'
 *               anamnesis:
 *                 $ref: '#/components/schemas/Anamnesis'
 *               contact_info:
 *                 $ref: '#/components/schemas/ContactInfo'
 *               note:
 *                 type: string
 *                 description: Hasta notu
 *     responses:
 *       201:
 *         description: Hasta başarıyla oluşturuldu
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Patient'
 *       400:
 *         description: Geçersiz veri
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.post(
  '/',
  authMiddleware, loadTenant, requireTenant,checkPermission('patients.create'),
  [
    check('first_name', 'Ad alanı gereklidir').not().isEmpty(),
    check('last_name', 'Soyad alanı gereklidir').not().isEmpty(),
    check('phone_number', 'Telefon numarası gereklidir').not().isEmpty(),
    check('identity_number', 'TC Kimlik No gereklidir').not().isEmpty(),
    check('birth_date', 'Geçerli bir doğum tarihi gereklidir').isDate()
  ],
  patientController.createPatient
);

router.get('/dropdown-options', authMiddleware, loadTenant, requireTenant,checkPermission('patients.view_full'), patientController.getDropdownOptions);


/**
 * @swagger
 * /api/patients/bulk:
 *   post:
 *     summary: Toplu hasta ekleme
 *     tags: [Patients]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - patients
 *             properties:
 *               patients:
 *                 type: array
 *                 items:
 *                   $ref: '#/components/schemas/Patient'
 *     responses:
 *       201:
 *         description: Hastalar başarıyla eklendi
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
 *                   example: 3
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Patient'
 *       400:
 *         description: Geçersiz veri
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.post('/bulk', authMiddleware, loadTenant, requireTenant, checkPermission('patients.create'), patientController.bulkCreatePatients);

/**
 * @swagger
 * /api/patients/birthdays/today:
 *   get:
 *     summary: Bugün doğan hastaları getir
 *     tags: [Patients]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Bugün doğan hastaların listesi başarıyla getirildi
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
 *                     $ref: '#/components/schemas/Patient'
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.get('/birthdays/today', authMiddleware, loadTenant, requireTenant, checkPermission('patients.view_full'), patientController.getBirthdayPatients);

/**
 * @swagger
 * /api/patients/overdue/controls:
 *   get:
 *     summary: Kontrol tarihi geçen hastaları getir
 *     tags: [Patients]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Kontrol tarihi geçen hastaların listesi başarıyla getirildi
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
 *                     $ref: '#/components/schemas/Patient'
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.get('/overdue/controls', authMiddleware, loadTenant, requireTenant,checkPermission('patients.view_full'), patientController.getOverduePatients);

/**
 * @swagger
 * /api/patients/{id}:
 *   get:
 *     summary: Belirli bir hastayı ID'sine göre getir
 *     tags: [Patients]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *         description: Hasta ID'si
 *     responses:
 *       200:
 *         description: Hasta başarıyla getirildi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Patient'
 *       404:
 *         description: Hasta bulunamadı
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.get('/:id', authMiddleware, loadTenant, requireTenant, checkPermission('patients.view_full'), patientController.getPatientById);
/**
 * @swagger
 * /api/patients/{id}:
 *   put:
 *     summary: Hastayı güncelle
 *     tags: [Patients]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *         description: Hasta ID'si
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               first_name:
 *                 type: string
 *               last_name:
 *                 type: string
 *               phone_number:
 *                 type: string
 *               identity_number:
 *                 type: string
 *               birth_date:
 *                 type: string
 *                 format: date
 *               birth_place:
 *                 type: string
 *               sms_permission:
 *                 type: boolean
 *               nationality:
 *                 type: string
 *               protocol_number:
 *                 type: string
 *               doctor_id:
 *                 type: integer
 *               patient_group:
 *                 type: string
 *               important_note:
 *                 type: string
 *               profession:
 *                 type: string
 *               reference:
 *                 type: string
 *               gender:
 *                 type: string
 *               blood_type:
 *                 type: string
 *               face_shape:
 *                 type: string
 *               patient_type:
 *                 type: string
 *               health_type:
 *                 type: string
 *               discount_percentage:
 *                 type: integer
 *               emergency_contact:
 *                 $ref: '#/components/schemas/EmergencyContact'
 *               anamnesis:
 *                 $ref: '#/components/schemas/Anamnesis'
 *               contact_info:
 *                 $ref: '#/components/schemas/ContactInfo'
 *               note:
 *                 type: string
 *                 description: Hasta notu
 *     responses:
 *       200:
 *         description: Hasta başarıyla güncellendi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Patient'
 *       400:
 *         description: Geçersiz veri
 *       404:
 *         description: Hasta bulunamadı
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.put('/:id', authMiddleware, loadTenant, requireTenant, checkPermission('patients.update'), patientController.updatePatient);

/**
 * @swagger
 * /api/patients/{id}:
 *   delete:
 *     summary: Hastayı sil
 *     tags: [Patients]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *         description: Hasta ID'si
 *     responses:
 *       200:
 *         description: Hasta başarıyla silindi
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
 *                   example: Hasta başarıyla silindi
 *                 data:
 *                   $ref: '#/components/schemas/Patient'
 *       404:
 *         description: Hasta bulunamadı
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.delete('/:id', authMiddleware, loadTenant, requireTenant, checkPermission('patients.delete'), patientController.deletePatient);
router.get('/:id/notes', authMiddleware, loadTenant, requireTenant, checkPermission('patients.view_full'), patientController.getPatientNotes);
router.post('/:id/notes', authMiddleware, loadTenant, requireTenant, checkPermission('patients.create'), patientController.addPatientNote);

module.exports = router; 