const express = require('express');
const router = express.Router();
const { check, query } = require('express-validator');
const documentController = require('../controllers/patientDocument');
const authMiddleware = require('../middleware/auth');
const checkPermission = require('../middleware/checkPermission');
const upload = require('../middleware/upload');

/**
 * @swagger
 * components:
 *   schemas:
 *     PatientDocument:
 *       type: object
 *       required:
 *         - patient_id
 *         - name
 *         - file
 *       properties:
 *         id:
 *           type: integer
 *           description: Belge ID'si
 *         patient_id:
 *           type: integer
 *           description: Hasta ID'si
 *         name:
 *           type: string
 *           description: Belge adı
 *         type:
 *           type: string
 *           enum: [image, document]
 *           description: Belge türü
 *         file_path:
 *           type: string
 *           description: Dosya yolu
 *         file_type:
 *           type: string
 *           description: MIME türü
 *         file_size:
 *           type: integer
 *           description: Dosya boyutu (byte)
 *         description:
 *           type: string
 *           description: Belge açıklaması
 *         uploaded_by:
 *           type: integer
 *           description: Yükleyen kullanıcı ID'si
 *         created_at:
 *           type: string
 *           format: date-time
 *           description: Oluşturulma tarihi
 *         updated_at:
 *           type: string
 *           format: date-time
 *           description: Güncellenme tarihi
 *       example:
 *         patient_id: 1
 *         name: "Panoramik Röntgen"
 *         type: "image"
 *         file_type: "image/jpeg"
 *         file_size: 2048576
 *         description: "Panoramik diş röntgeni"
 */

/**
 * @swagger
 * tags:
 *   name: Patient Documents
 *   description: Hasta belgeleri yönetimi API'leri
 */

/**
 * @swagger
 * /api/documents/upload:
 *   post:
 *     summary: Hasta belgesi yükle
 *     tags: [Patient Documents]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - patient_id
 *               - name
 *               - file
 *             properties:
 *               patient_id:
 *                 type: integer
 *                 description: Hasta ID'si
 *               name:
 *                 type: string
 *                 description: Belge adı
 *               description:
 *                 type: string
 *                 description: Belge açıklaması
 *               file:
 *                 type: string
 *                 format: binary
 *                 description: Yüklenecek dosya
 *     responses:
 *       201:
 *         description: Belge başarıyla yüklendi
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
 *                   example: "Belge başarıyla yüklendi"
 *                 data:
 *                   $ref: '#/components/schemas/PatientDocument'
 *       400:
 *         description: Geçersiz istek
 *       401:
 *         description: Yetkisiz erişim
 *       404:
 *         description: Hasta bulunamadı
 *       500:
 *         description: Sunucu hatası
 */
router.post(
  '/upload',
  authMiddleware,
  checkPermission('documents.create'),
  upload.single('file'),
  [
    check('patient_id').isInt().withMessage('Geçerli bir hasta ID\'si girin'),
    check('name').trim().notEmpty().withMessage('Belge adı gerekli')
  ],
  documentController.uploadDocument
);

/**
 * @swagger
 * /api/documents/patient/{patientId}:
 *   get:
 *     summary: Hastaya ait tüm belgeleri getir
 *     tags: [Patient Documents]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: patientId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Hasta ID'si
 *     responses:
 *       200:
 *         description: Belgeler başarıyla getirildi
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
 *                     $ref: '#/components/schemas/PatientDocument'
 *       401:
 *         description: Yetkisiz erişim
 *       404:
 *         description: Hasta bulunamadı
 *       500:
 *         description: Sunucu hatası
 */
router.get(
  '/patient/:patientId',
  authMiddleware,
  checkPermission('documents.view'),
  documentController.getDocumentsByPatient
);

/**
 * @swagger
 * /api/documents/{id}:
 *   get:
 *     summary: ID'ye göre belge detayını getir
 *     tags: [Patient Documents]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Belge ID'si
 *     responses:
 *       200:
 *         description: Belge başarıyla getirildi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/PatientDocument'
 *       401:
 *         description: Yetkisiz erişim
 *       404:
 *         description: Belge bulunamadı
 *       500:
 *         description: Sunucu hatası
 */
router.get(
  '/:id',
  authMiddleware,
  checkPermission('documents.view'),
  documentController.getDocumentById
);

/**
 * @swagger
 * /api/documents/{id}/view:
 *   get:
 *     summary: Belgeyi görüntüle veya indir
 *     tags: [Patient Documents]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Belge ID'si
 *       - in: query
 *         name: download
 *         schema:
 *           type: boolean
 *         description: İndirme mi yapılacak (true) yoksa görüntüleme mi (false)
 *     responses:
 *       200:
 *         description: Belge başarıyla döndürüldü
 *         content:
 *           application/octet-stream:
 *             schema:
 *               type: string
 *               format: binary
 *       401:
 *         description: Yetkisiz erişim
 *       404:
 *         description: Belge bulunamadı
 *       500:
 *         description: Sunucu hatası
 */
router.get(
  '/:id/view',
  authMiddleware,
  checkPermission('documents.view'),
  documentController.viewDocument
);

/**
 * @swagger
 * /api/documents/{id}/download:
 *   get:
 *     summary: Belgeyi indir
 *     tags: [Patient Documents]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Belge ID'si
 *     responses:
 *       200:
 *         description: Belge başarıyla indirildi
 *       401:
 *         description: Yetkisiz erişim
 *       404:
 *         description: Belge bulunamadı
 *       500:
 *         description: Sunucu hatası
 */
router.get(
  '/:id/download',
  authMiddleware,
  checkPermission('documents.view'),
  (req, res, next) => {
    req.query.download = 'true';
    next();
  },
  documentController.viewDocument
);

/**
 * @swagger
 * /api/documents/{id}:
 *   put:
 *     summary: Belge bilgilerini güncelle (sadece metadata)
 *     tags: [Patient Documents]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Belge ID'si
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 description: Belge adı
 *               description:
 *                 type: string
 *                 description: Belge açıklaması
 *     responses:
 *       200:
 *         description: Belge başarıyla güncellendi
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
 *                   example: "Belge başarıyla güncellendi"
 *                 data:
 *                   $ref: '#/components/schemas/PatientDocument'
 *       400:
 *         description: Geçersiz istek
 *       401:
 *         description: Yetkisiz erişim
 *       404:
 *         description: Belge bulunamadı
 *       500:
 *         description: Sunucu hatası
 */
router.put(
  '/:id',
  authMiddleware,
  checkPermission('documents.update'),
  [
    check('name').optional().trim().notEmpty().withMessage('Belge adı boş olamaz'),
    check('description').optional().trim()
  ],
  documentController.updateDocument
);

/**
 * @swagger
 * /api/documents/{id}:
 *   delete:
 *     summary: Belgeyi sil
 *     tags: [Patient Documents]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Belge ID'si
 *     responses:
 *       200:
 *         description: Belge başarıyla silindi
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
 *                   example: "Belge başarıyla silindi"
 *       401:
 *         description: Yetkisiz erişim
 *       404:
 *         description: Belge bulunamadı
 *       500:
 *         description: Sunucu hatası
 */
router.delete(
  '/:id',
  authMiddleware,
  checkPermission('documents.delete'),
  documentController.deleteDocument
);

/**
 * @swagger
 * /api/documents:
 *   get:
 *     summary: Tüm belgeleri getir (tenant bazlı)
 *     tags: [Patient Documents]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Belgeler başarıyla getirildi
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
 *                     $ref: '#/components/schemas/PatientDocument'
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.get(
  '/',
  authMiddleware,
  checkPermission('documents.view'),
  documentController.getAllDocuments
);

module.exports = router;