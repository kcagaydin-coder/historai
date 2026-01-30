const express = require('express');
const { check, query } = require('express-validator');
const laboratoryController = require('../controllers/laboratory');
const auth = require('../middleware/auth');
const checkPermission = require('../middleware/checkPermission');

const router = express.Router();

// LABORATUVAR BİRİMLERİ ROUTES
/* Birim Listeleme */
router.get('/units', auth, checkPermission('laboratory.view'), laboratoryController.getAllUnits);
router.get('/units/types', auth, checkPermission('laboratory.view'), laboratoryController.getUnitTypes);
router.get('/units/type/:type', auth, checkPermission('laboratory.view'), laboratoryController.getUnitsByType);
router.get('/units/code/:code', auth, checkPermission('laboratory.view'), laboratoryController.getUnitByCode);
router.get('/units/test/:test_id', auth, checkPermission('laboratory.view'), laboratoryController.getAllowedUnitsForTest);

/* Birim Oluşturma */
router.post(
  '/units',
  [
    auth,
    checkPermission('laboratory.create'),
    check('unit_code').notEmpty().withMessage('Birim kodu gereklidir'),
    check('unit_name').notEmpty().withMessage('Birim adı gereklidir'),
    check('unit_type')
      .notEmpty()
      .withMessage('Birim tipi gereklidir')
      .isIn(['concentration', 'molar', 'hormone', 'enzyme', 'cell_count', 'percentage', 'time', 'immunology', 'special', 'qualitative', 'ratio'])
      .withMessage('Geçersiz birim tipi'),
    check('sort_order').optional().isInt().withMessage('Sıralama değeri tamsayı olmalıdır')
  ],
  laboratoryController.createUnit
);

/* Birim Güncelleme */
router.put(
  '/units/:id',
  [
    auth,
    checkPermission('laboratory.update'),
    check('unit_code').optional().notEmpty().withMessage('Birim kodu boş olamaz'),
    check('unit_name').optional().notEmpty().withMessage('Birim adı boş olamaz'),
    check('unit_type')
      .optional()
      .isIn(['concentration', 'molar', 'hormone', 'enzyme', 'cell_count', 'percentage', 'time', 'immunology', 'special', 'qualitative', 'ratio'])
      .withMessage('Geçersiz birim tipi'),
    check('is_active').optional().isBoolean().withMessage('Aktiflik durumu boolean olmalıdır'),
    check('sort_order').optional().isInt().withMessage('Sıralama değeri tamsayı olmalıdır')
  ],
  laboratoryController.updateUnit
);

router.patch(
  '/units/test/:test_id/default',
  [
    auth,
    checkPermission('laboratory.update'),
    check('unit_id').isInt().withMessage('Birim ID tamsayı olmalıdır')
  ],
  laboratoryController.setDefaultUnitForTest
);

router.patch(
  '/units/test/:test_id/allowed',
  [
    auth,
    checkPermission('laboratory.update'),
    check('unit_ids').isArray().withMessage('Birim ID\'leri dizi olmalıdır'),
    check('unit_ids.*').isInt().withMessage('Her birim ID tamsayı olmalıdır')
  ],
  laboratoryController.setAllowedUnitsForTest
);

/* Birim Silme */
router.delete('/units/:id', auth, checkPermission('laboratory.delete'), laboratoryController.deleteUnit);

// TEST YÖNETİMİ ROUTES
/* Test Yönetimi - Listeleme */
router.get('/tests', auth, checkPermission('laboratory.view'), laboratoryController.getAllTests);

router.get('/tests/category/:category', auth, checkPermission('laboratory.view'), laboratoryController.getTestsByCategory);

/* Yeni Test Ekleme */
router.post(
  '/tests',
  [
    auth,
    checkPermission('laboratory.create'),
    check('name').notEmpty().withMessage('Test adı gereklidir'),
    check('category').notEmpty().withMessage('Kategori gereklidir'),
    check('price').optional().isNumeric().withMessage('Fiyat sayısal olmalıdır'),
    check('reference_range').optional().notEmpty().withMessage('Referans aralığı boş olamaz')
  ],
  laboratoryController.createTest
);

/* Test Güncelleme */
router.put(
  '/tests/:id',
  [
    auth,
    checkPermission('laboratory.update'),
    check('name').optional().notEmpty().withMessage('Test adı boş olamaz'),
    check('category').optional().notEmpty().withMessage('Kategori boş olamaz'),
    check('price').optional().isNumeric().withMessage('Fiyat sayısal olmalıdır')
  ],
  laboratoryController.updateTest
);

/* Test Silme */
router.delete('/tests/:id', auth, checkPermission('laboratory.delete'), laboratoryController.deleteTest);

// LABORATUVAR İSTEKLERİ ROUTES
/* Laboratuvar İstekleri - Listeleme */
router.get('/requests', auth, checkPermission('laboratory.view'), laboratoryController.getAllRequests);

router.get('/requests/patient/:patient_id', auth, checkPermission('laboratory.view'), laboratoryController.getRequestsByPatient);

router.get('/requests/status/:status', auth, checkPermission('laboratory.view'), laboratoryController.getRequestsByStatus);

/* Yeni Laboratuvar İsteği Oluşturma */
router.post(
  '/requests',
  [
    auth,
    checkPermission('laboratory.create'),
    check('patient_id').isInt().withMessage('Hasta ID geçerli bir tamsayı olmalıdır'),
    check('test_ids').isArray().withMessage('Test ID\'leri dizi olmalıdır'),
    check('test_ids.*').isInt().withMessage('Her test ID geçerli bir tamsayı olmalıdır')
  ],
  laboratoryController.createRequest
);

/* İstek Durumu Güncelleme */
router.patch(
  '/requests/:id/status',
  [
    auth,
    checkPermission('laboratory.update'),
    check('status')
      .isIn(['pending', 'sample_taken', 'processing', 'completed', 'cancelled'])
      .withMessage('Geçersiz durum. "pending", "sample_taken", "processing", "completed" veya "cancelled" kullanın')
  ],
  laboratoryController.updateRequestStatus
);

/* İstek Silme */
router.delete('/requests/:id', auth, checkPermission('laboratory.delete'), laboratoryController.deleteRequest);

// TEST SONUÇLARI ROUTES
/* Sonuçlar - Detay */
router.get('/requests/:request_id/details', auth, checkPermission('laboratory.view_details'), laboratoryController.getRequestDetails);

/* Test Sonucu Güncelleme */
router.patch(
  '/results/:detail_id',
  [
    auth,
    checkPermission('laboratory.update'),
    check('result_value').optional().notEmpty().withMessage('Sonuç değeri boş olamaz'),
    check('result_unit').optional().notEmpty().withMessage('Sonuç birimi boş olamaz'),
    check('is_abnormal').optional().isBoolean().withMessage('Anormal durumu boolean olmalıdır')
  ],
  laboratoryController.updateTestResult
);

/* Test Sonucu Onaylama */
router.patch('/results/:detail_id/approve', auth, checkPermission('laboratory.update'), laboratoryController.approveTestResult);

// RAPORLAR ROUTES
router.get('/reports/patient/:patient_id', auth, checkPermission('laboratory.view'), laboratoryController.getPatientReport);

router.get('/reports/statistics', auth, checkPermission('laboratory.view'), laboratoryController.getStatistics);

router.get(
  '/reports/date-range',
  [
    auth,
    checkPermission('laboratory.view'),
    query('start_date').isDate().withMessage('Başlangıç tarihi geçerli bir tarih olmalıdır (YYYY-MM-DD)'),
    query('end_date').isDate().withMessage('Bitiş tarihi geçerli bir tarih olmalıdır (YYYY-MM-DD)')
  ],
  laboratoryController.getReportByDateRange
);

// DİNAMİK :id ROUTE'LARI (EN SONA)
router.get('/units/:id', auth, checkPermission('laboratory.view'), laboratoryController.getUnitById);
router.get('/tests/:id', auth, checkPermission('laboratory.view'), laboratoryController.getTestById);
router.get('/requests/:id', auth, checkPermission('laboratory.view'), laboratoryController.getRequestById);

module.exports = router;