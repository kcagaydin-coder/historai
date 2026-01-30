const express = require('express');
const { check } = require('express-validator');
const financeController = require('../controllers/finance');
const auth = require('../middleware/auth');
const checkPermission = require('../middleware/checkPermission');

const router = express.Router();

/**
 * @swagger
 * components:
 *   schemas:
 *     Invoice:
 *       type: object
 *       required:
 *         - patient_id
 *         - due_date
 *         - total_amount
 *       properties:
 *         id:
 *           type: integer
 *           description: Fatura ID'si
 *         patient_id:
 *           type: integer
 *           description: Hastanın ID'si
 *         invoice_date:
 *           type: string
 *           format: date-time
 *           description: Fatura tarihi
 *         due_date:
 *           type: string
 *           format: date-time
 *           description: Son ödeme tarihi
 *         total_amount:
 *           type: number
 *           description: Toplam fatura tutarı
 *         discount:
 *           type: number
 *           description: İndirim tutarı
 *         tax:
 *           type: number
 *           description: Vergi tutarı
 *         notes:
 *           type: string
 *           description: Fatura notları
 *         status:
 *           type: string
 *           enum: [pending, partially_paid, paid, cancelled]
 *           description: Fatura durumu
 *         treatment_ids:
 *           type: array
 *           items:
 *             type: integer
 *           description: Faturaya bağlı tedavi ID'leri
 *       example:
 *         id: 1
 *         patient_id: 5
 *         invoice_date: "2023-10-15T10:00:00Z"
 *         due_date: "2023-11-15T10:00:00Z"
 *         total_amount: 1200.00
 *         discount: 100.00
 *         tax: 216.00
 *         notes: "Diş tedavisi sonrası fatura"
 *         status: "pending"
 *         treatment_ids: [10, 11]
 *
 *     Payment:
 *       type: object
 *       required:
 *         - invoice_id
 *         - amount
 *         - payment_method
 *       properties:
 *         id:
 *           type: integer
 *           description: Ödeme ID'si
 *         invoice_id:
 *           type: integer
 *           description: Fatura ID'si
 *         amount:
 *           type: number
 *           description: Ödeme tutarı
 *         payment_date:
 *           type: string
 *           format: date-time
 *           description: Ödeme tarihi
 *         payment_method:
 *           type: string
 *           enum: [cash, credit_card, bank_transfer, insurance]
 *           description: Ödeme yöntemi
 *         reference:
 *           type: string
 *           description: Ödeme referans numarası
 *         notes:
 *           type: string
 *           description: Ödeme notları
 *       example:
 *         id: 1
 *         invoice_id: 5
 *         amount: 500.00
 *         payment_date: "2023-10-20T14:30:00Z"
 *         payment_method: "credit_card"
 *         reference: "TR123456789"
 *         notes: "Kredi kartı ile kısmi ödeme"
 *
 *     IncomeReport:
 *       type: object
 *       properties:
 *         total_income:
 *           type: number
 *           description: Toplam gelir
 *         payment_count:
 *           type: integer
 *           description: Toplam ödeme sayısı
 *         invoice_count:
 *           type: integer
 *           description: Toplam fatura sayısı
 *         patient_count:
 *           type: integer
 *           description: Ödeme yapan toplam hasta sayısı
 *         payment_methods:
 *           type: array
 *           items:
 *             type: object
 *           description: Ödeme yöntemlerine göre dağılım
 *         daily_income:
 *           type: array
 *           items:
 *             type: object
 *           description: Günlük gelir dağılımı
 *         treatment_type_income:
 *           type: array
 *           items:
 *             type: object
 *           description: Tedavi türüne göre gelir dağılımı
 *       example:
 *         total_income: 25000.00
 *         payment_count: 45
 *         invoice_count: 30
 *         patient_count: 25
 *
 *     FinancialSummary:
 *       type: object
 *       properties:
 *         total_invoiced:
 *           type: number
 *           description: Toplam faturalandırılan tutar
 *         total_received:
 *           type: number
 *           description: Toplam tahsil edilen tutar
 *         total_pending:
 *           type: number
 *           description: Toplam bekleyen tutar
 *         paid_invoice_count:
 *           type: integer
 *           description: Ödenmiş fatura sayısı
 *         pending_invoice_count:
 *           type: integer
 *           description: Bekleyen fatura sayısı
 *         partially_paid_invoice_count:
 *           type: integer
 *           description: Kısmen ödenmiş fatura sayısı
 *         overdue_invoice_count:
 *           type: integer
 *           description: Vadesi geçmiş fatura sayısı
 *       example:
 *         total_invoiced: 45000.00
 *         total_received: 30000.00
 *         total_pending: 15000.00
 *         paid_invoice_count: 25
 *         pending_invoice_count: 10
 *         partially_paid_invoice_count: 5
 *         overdue_invoice_count: 3
 */

/**
 * @swagger
 * /api/finance/invoices:
 *   get:
 *     summary: Tüm faturaları getir
 *     tags: [Finance]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Faturaların listesi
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
 *                     $ref: '#/components/schemas/Invoice'
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.get('/invoices', auth, checkPermission('invoices.view'), financeController.getAllInvoices);

/**
 * @swagger
 * /api/finance/invoices/{id}:
 *   get:
 *     summary: ID'ye göre fatura getir
 *     tags: [Finance]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *         description: Fatura ID'si
 *     responses:
 *       200:
 *         description: Fatura detayları
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Invoice'
 *       404:
 *         description: Fatura bulunamadı
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.get('/invoices/:id', auth, checkPermission('invoices.view'), financeController.getInvoiceById);

/**
 * @swagger
 * /api/finance/invoices/patient/{patient_id}:
 *   get:
 *     summary: Hastaya göre faturaları getir
 *     tags: [Finance]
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
 *         description: Hastanın faturaları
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
 *                     $ref: '#/components/schemas/Invoice'
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.get('/invoices/patient/:patient_id', auth, checkPermission('invoices.view'), financeController.getInvoicesByPatient);

/**
 * @swagger
 * /api/finance/invoices/status/{status}:
 *   get:
 *     summary: Duruma göre faturaları getir
 *     tags: [Finance]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, partially_paid, paid, cancelled]
 *         required: true
 *         description: Fatura durumu
 *     responses:
 *       200:
 *         description: Belirli durumdaki faturalar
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
 *                     $ref: '#/components/schemas/Invoice'
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.get('/invoices/status/:status', auth, checkPermission('invoices.view'), financeController.getInvoicesByStatus);

/**
 * @swagger
 * /api/finance/invoices/date-range:
 *   post:
 *     summary: Tarih aralığına göre faturaları getir
 *     tags: [Finance]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - start_date
 *               - end_date
 *             properties:
 *               start_date:
 *                 type: string
 *                 format: date
 *                 example: "2023-10-01"
 *               end_date:
 *                 type: string
 *                 format: date
 *                 example: "2023-10-31"
 *     responses:
 *       200:
 *         description: Tarih aralığındaki faturalar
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
 *                     $ref: '#/components/schemas/Invoice'
 *       400:
 *         description: Geçersiz istek
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.post(
  '/invoices/date-range', auth, checkPermission('invoices.view'),
  [
    check('start_date', 'Başlangıç tarihi gereklidir').not().isEmpty(),
    check('end_date', 'Bitiş tarihi gereklidir').not().isEmpty()
  ],
  financeController.getInvoicesByDateRange
);

/**
 * @swagger
 * /api/finance/invoices/overdue:
 *   get:
 *     summary: Vadesi geçmiş faturaları getir
 *     tags: [Finance]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Vadesi geçmiş faturalar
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
 *                     $ref: '#/components/schemas/Invoice'
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.get('/invoices/overdue', auth, financeController.getOverdueInvoices);

/**
 * @swagger
 * /api/finance/invoices:
 *   post:
 *     summary: Yeni fatura oluştur
 *     tags: [Finance]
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
 *               - due_date
 *               - total_amount
 *             properties:
 *               patient_id:
 *                 type: integer
 *                 example: 5
 *               invoice_date:
 *                 type: string
 *                 format: date-time
 *                 example: "2023-10-15T10:00:00Z"
 *               due_date:
 *                 type: string
 *                 format: date-time
 *                 example: "2023-11-15T10:00:00Z"
 *               total_amount:
 *                 type: number
 *                 example: 1200.00
 *               discount:
 *                 type: number
 *                 example: 100.00
 *               tax:
 *                 type: number
 *                 example: 216.00
 *               notes:
 *                 type: string
 *                 example: "Diş tedavisi sonrası fatura"
 *               status:
 *                 type: string
 *                 enum: [pending, partially_paid, paid, cancelled]
 *                 example: "pending"
 *               treatment_ids:
 *                 type: array
 *                 items:
 *                   type: integer
 *                 example: [10, 11]
 *     responses:
 *       201:
 *         description: Fatura başarıyla oluşturuldu
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Invoice'
 *       400:
 *         description: Geçersiz istek
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.post(
  '/invoices', auth, checkPermission('invoices.create'),
  [
    check('patient_id', 'Hasta ID\'si gereklidir').isInt(),
    check('due_date', 'Geçerli bir son ödeme tarihi gereklidir').isISO8601(),
    check('total_amount', 'Geçerli bir toplam tutar gereklidir').isFloat({ min: 0 })
  ],
  financeController.createInvoice
);

/**
 * @swagger
 * /api/finance/invoices/{id}:
 *   put:
 *     summary: Fatura güncelle
 *     tags: [Finance]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *         description: Fatura ID'si
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               patient_id:
 *                 type: integer
 *                 example: 5
 *               invoice_date:
 *                 type: string
 *                 format: date-time
 *                 example: "2023-10-15T10:00:00Z"
 *               due_date:
 *                 type: string
 *                 format: date-time
 *                 example: "2023-11-15T10:00:00Z"
 *               total_amount:
 *                 type: number
 *                 example: 1200.00
 *               discount:
 *                 type: number
 *                 example: 100.00
 *               tax:
 *                 type: number
 *                 example: 216.00
 *               notes:
 *                 type: string
 *                 example: "Diş tedavisi sonrası fatura - Güncellendi"
 *               status:
 *                 type: string
 *                 enum: [pending, partially_paid, paid, cancelled]
 *                 example: "partially_paid"
 *               treatment_ids:
 *                 type: array
 *                 items:
 *                   type: integer
 *                 example: [10, 11, 12]
 *     responses:
 *       200:
 *         description: Fatura başarıyla güncellendi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Invoice'
 *       400:
 *         description: Geçersiz istek
 *       401:
 *         description: Yetkisiz erişim
 *       404:
 *         description: Fatura bulunamadı
 *       500:
 *         description: Sunucu hatası
 */
router.put(
  '/invoices/:id', auth, checkPermission('invoices.update'),
  [
    check('patient_id', 'Hasta ID\'si geçerli olmalıdır').optional().isInt(),
    check('due_date', 'Geçerli bir son ödeme tarihi olmalıdır').optional().isISO8601(),
    check('total_amount', 'Toplam tutar 0\'dan büyük olmalıdır').optional().isFloat({ min: 0 })
  ],
  financeController.updateInvoice
);

/**
 * @swagger
 * /api/finance/invoices/{id}/status:
 *   patch:
 *     summary: Fatura durumu güncelle
 *     tags: [Finance]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *         description: Fatura ID'si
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
 *                 enum: [pending, partially_paid, paid, cancelled]
 *                 example: "paid"
 *     responses:
 *       200:
 *         description: Fatura durumu başarıyla güncellendi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Invoice'
 *       400:
 *         description: Geçersiz istek
 *       401:
 *         description: Yetkisiz erişim
 *       404:
 *         description: Fatura bulunamadı
 *       500:
 *         description: Sunucu hatası
 */
router.patch(
  '/invoices/:id/status', auth, checkPermission('invoices.update'),
  [
    check('status', 'Geçerli bir durum değeri gereklidir').isIn(['pending', 'partially_paid', 'paid', 'cancelled'])
  ],
  financeController.updateInvoiceStatus
);

/**
 * @swagger
 * /api/finance/invoices/{id}:
 *   delete:
 *     summary: Fatura sil
 *     tags: [Finance]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *         description: Fatura ID'si
 *     responses:
 *       200:
 *         description: Fatura başarıyla silindi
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
 *                   example: "Fatura başarıyla silindi"
 *                 data:
 *                   $ref: '#/components/schemas/Invoice'
 *       401:
 *         description: Yetkisiz erişim
 *       404:
 *         description: Fatura bulunamadı
 *       500:
 *         description: Sunucu hatası
 */
router.delete('/invoices/:id', auth, checkPermission('invoices.delete'), financeController.deleteInvoice);

/**
 * @swagger
 * /api/finance/payments:
 *   post:
 *     summary: Yeni ödeme oluştur
 *     tags: [Finance]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - invoice_id
 *               - amount
 *               - payment_method
 *             properties:
 *               invoice_id:
 *                 type: integer
 *                 example: 5
 *               amount:
 *                 type: number
 *                 example: 500.00
 *               payment_date:
 *                 type: string
 *                 format: date-time
 *                 example: "2023-10-20T14:30:00Z"
 *               payment_method:
 *                 type: string
 *                 enum: [cash, credit_card, bank_transfer, insurance]
 *                 example: "credit_card"
 *               reference:
 *                 type: string
 *                 example: "TR123456789"
 *               notes:
 *                 type: string
 *                 example: "Kredi kartı ile kısmi ödeme"
 *     responses:
 *       201:
 *         description: Ödeme başarıyla oluşturuldu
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
 *                     payment:
 *                       $ref: '#/components/schemas/Payment'
 *                     invoice:
 *                       $ref: '#/components/schemas/Invoice'
 *       400:
 *         description: Geçersiz istek
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.post(
  '/payments',
  [
    auth,
    check('invoice_id', 'Fatura ID\'si gereklidir').isInt(),
    check('amount', 'Geçerli bir ödeme tutarı gereklidir').isFloat({ min: 0.01 }),
    check('payment_method', 'Geçerli bir ödeme yöntemi gereklidir').isIn(['cash', 'credit_card', 'bank_transfer', 'insurance'])
  ],
  financeController.createPayment
);

/**
 * @swagger
 * /api/finance/payments/{id}:
 *   get:
 *     summary: ID'ye göre ödeme getir
 *     tags: [Finance]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *         description: Ödeme ID'si
 *     responses:
 *       200:
 *         description: Ödeme detayları
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Payment'
 *       404:
 *         description: Ödeme bulunamadı
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.get('/payments/:id', auth, financeController.getPaymentById);

/**
 * @swagger
 * /api/finance/payments/invoice/{invoice_id}:
 *   get:
 *     summary: Faturaya göre ödemeleri getir
 *     tags: [Finance]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: invoice_id
 *         schema:
 *           type: integer
 *         required: true
 *         description: Fatura ID'si
 *     responses:
 *       200:
 *         description: Faturaya ait ödemeler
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
 *                     $ref: '#/components/schemas/Payment'
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.get('/payments/invoice/:invoice_id', auth, financeController.getPaymentsByInvoice);

/**
 * @swagger
 * /api/finance/payments/date-range:
 *   post:
 *     summary: Tarih aralığına göre ödemeleri getir
 *     tags: [Finance]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - start_date
 *               - end_date
 *             properties:
 *               start_date:
 *                 type: string
 *                 format: date
 *                 example: "2023-10-01"
 *               end_date:
 *                 type: string
 *                 format: date
 *                 example: "2023-10-31"
 *     responses:
 *       200:
 *         description: Tarih aralığındaki ödemeler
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
 *                     $ref: '#/components/schemas/Payment'
 *       400:
 *         description: Geçersiz istek
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.post(
  '/payments/date-range',
  [
    auth,
    check('start_date', 'Başlangıç tarihi gereklidir').not().isEmpty(),
    check('end_date', 'Bitiş tarihi gereklidir').not().isEmpty()
  ],
  financeController.getPaymentsByDateRange
);

/**
 * @swagger
 * /api/finance/payments/{id}:
 *   put:
 *     summary: Ödeme güncelle
 *     tags: [Finance]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *         description: Ödeme ID'si
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               amount:
 *                 type: number
 *                 example: 600.00
 *               payment_date:
 *                 type: string
 *                 format: date-time
 *                 example: "2023-10-21T10:30:00Z"
 *               payment_method:
 *                 type: string
 *                 enum: [cash, credit_card, bank_transfer, insurance]
 *                 example: "cash"
 *               reference:
 *                 type: string
 *                 example: "TR987654321"
 *               notes:
 *                 type: string
 *                 example: "Nakit ödeme - Güncellendi"
 *     responses:
 *       200:
 *         description: Ödeme başarıyla güncellendi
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
 *                     payment:
 *                       $ref: '#/components/schemas/Payment'
 *                     invoice:
 *                       $ref: '#/components/schemas/Invoice'
 *       400:
 *         description: Geçersiz istek
 *       401:
 *         description: Yetkisiz erişim
 *       404:
 *         description: Ödeme bulunamadı
 *       500:
 *         description: Sunucu hatası
 */
router.put(
  '/payments/:id',
  [
    auth,
    check('amount', 'Ödeme tutarı 0\'dan büyük olmalıdır').optional().isFloat({ min: 0.01 }),
    check('payment_method', 'Geçerli bir ödeme yöntemi olmalıdır').optional().isIn(['cash', 'credit_card', 'bank_transfer', 'insurance'])
  ],
  financeController.updatePayment
);

/**
 * @swagger
 * /api/finance/payments/{id}:
 *   delete:
 *     summary: Ödeme sil
 *     tags: [Finance]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *         description: Ödeme ID'si
 *     responses:
 *       200:
 *         description: Ödeme başarıyla silindi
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
 *                   example: "Ödeme başarıyla silindi"
 *                 data:
 *                   type: object
 *                   properties:
 *                     payment:
 *                       $ref: '#/components/schemas/Payment'
 *                     invoice:
 *                       $ref: '#/components/schemas/Invoice'
 *       401:
 *         description: Yetkisiz erişim
 *       404:
 *         description: Ödeme bulunamadı
 *       500:
 *         description: Sunucu hatası
 */
router.delete('/payments/:id', auth, financeController.deletePayment);

/**
 * @swagger
 * /api/finance/reports/income:
 *   post:
 *     summary: Gelir raporu oluştur
 *     tags: [Finance]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - start_date
 *               - end_date
 *             properties:
 *               start_date:
 *                 type: string
 *                 format: date
 *                 example: "2023-10-01"
 *               end_date:
 *                 type: string
 *                 format: date
 *                 example: "2023-10-31"
 *     responses:
 *       200:
 *         description: Gelir raporu başarıyla oluşturuldu
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/IncomeReport'
 *       400:
 *         description: Geçersiz istek
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.post(
  '/reports/income',
  [
    auth,
    check('start_date', 'Başlangıç tarihi gereklidir').not().isEmpty(),
    check('end_date', 'Bitiş tarihi gereklidir').not().isEmpty()
  ],
  financeController.getIncomeReport
);

/**
 * @swagger
 * /api/finance/summary:
 *   get:
 *     summary: Finansal özet getir
 *     tags: [Finance]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Finansal özet
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/FinancialSummary'
 *       401:
 *         description: Yetkisiz erişim
 *       500:
 *         description: Sunucu hatası
 */
router.get('/summary', auth, financeController.getFinancialSummary);

// @route   POST /api/finance/transactions
// @desc    Yeni finansal işlem ekle (gelir/gider)
// @access  Private
router.post(
  '/transactions',
  auth,
  [
    check('type', 'İşlem tipi gerekli').not().isEmpty(), // gelir/gider
    check('amount', 'Tutar gerekli').isNumeric(),
    check('date', 'Tarih gerekli').isISO8601(),
    check('description', 'Açıklama gerekli').optional().isLength({ min: 3 }),
    check('category', 'Kategori gerekli').optional().notEmpty(),
    check('payment_method', 'Ödeme yöntemi gerekli').optional().notEmpty(),
    check('status', 'Durum gerekli').optional().isIn(['tamamlandı', 'beklemede', 'iptaEdildi']),
    check('related_id', 'İlişkili ID geçersiz').optional().isString(),
    check('notes', 'Notlar geçersiz').optional().isString(),
    check('tax_rate', 'KDV oranı geçersiz').optional().isNumeric(),
    check('discount', 'İndirim oranı geçersiz').optional().isNumeric(),
  ],
  financeController.addTransaction
);


// @route   GET /api/finance/transactions
// @desc    Tüm finansal işlemleri getir
// @access  Private
router.get('/transactions', auth, checkPermission('transaction.view'), financeController.getTransactions);

/**
 * @swagger
 * /api/finance/transactions/{id}:
 *   delete:
 *     summary: Finansal işlemi sil
 *     tags: [Finance]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *         description: İşlem ID'si
 *     responses:
 *       200:
 *         description: İşlem başarıyla silindi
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
 *                   example: "İşlem başarıyla silindi"
 *                 data:
 *                   $ref: '#/components/schemas/Transaction'
 *       401:
 *         description: Yetkisiz erişim
 *       404:
 *         description: İşlem bulunamadı
 *       500:
 *         description: Sunucu hatası
 */

router.get('/', auth, checkPermission('transaction.view'), financeController.getAllTransactions);

router.delete('/transactions/:id', auth,  checkPermission('transaction.delete'), financeController.deleteTransaction);

router.put('/transactions/:id', auth,  checkPermission('transaction.update'), financeController.updateTransaction);

router.get('/transactions/categories', auth, checkPermission('transaction.view'), financeController.getTransactionCategories);

router.get('/transactions/payment-methods', auth, checkPermission('transaction.view'), financeController.getPaymentMethods);

router.get('/transactions/:id', auth,  checkPermission('transaction.view'), financeController.getTransactionById);

module.exports = router; 