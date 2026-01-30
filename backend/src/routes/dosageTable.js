// routes/dosageTable.js
const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const dosageTableController = require('../controllers/dosageTable');
const authMiddleware = require('../middleware/auth');

// ================= DOSAGE TABLE ROUTES =================

// Özel route'lar önce gelmeli
router.post(
  '/calculate',
  authMiddleware,
  [
    body('medication_name').notEmpty().withMessage('İlaç adı gereklidir'),
    body('weight').isFloat({ min: 0 }).withMessage('Geçerli bir kilo giriniz')
  ],
  dosageTableController.calculateDosage
);

// Genel listeleme
router.get('/', authMiddleware, dosageTableController.getAllDosageTables);

// İlaç adına göre sorgulama
router.get('/medication/:medicationName', authMiddleware, dosageTableController.getDosageTableByMedication);

// Tekil ID ile sorgulama
router.get('/:id', authMiddleware, dosageTableController.getDosageTableById);

// Validation rules for create/update
const dosageValidation = [
  body('medication_name').notEmpty().withMessage('İlaç adı gereklidir'),
  body('dosage_type').isIn(['weight-based', 'age-based', 'fixed']).withMessage('Geçersiz doz tipi'),
  body('unit').notEmpty().withMessage('Birim gereklidir'),
  body('default_frequency').notEmpty().withMessage('Varsayılan sıklık gereklidir')
];

// CRUD işlemleri
router.post('/', authMiddleware, dosageValidation, dosageTableController.createDosageTable);
router.put('/:id', authMiddleware, dosageValidation, dosageTableController.updateDosageTable);
router.delete('/:id', authMiddleware, dosageTableController.deleteDosageTable);

module.exports = router;