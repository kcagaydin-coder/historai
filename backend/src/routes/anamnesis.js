const express = require('express');
const router = express.Router();
const anamnesisController = require('../controllers/anamnesis');
const { body } = require('express-validator');
const auth = require('../middleware/auth');
const checkPermission = require('../middleware/checkPermission');

// Validation rules
const anamnesisValidation = [
  body('patient_id').isInt().withMessage('Geçerli bir hasta ID gereklidir'),
  body('name').notEmpty().withMessage('Ad-Soyad gereklidir'),
  body('age').isInt({ min: 0, max: 150 }).withMessage('Geçerli bir yaş gereklidir'),
  body('gender').isIn(['Erkek', 'Kadın', 'Diğer']).withMessage('Geçerli bir cinsiyet seçiniz')
];

// Anamnez formu oluştur (auth gerekmez - hasta tarafından doldurulur)
router.post('/create', anamnesisValidation, anamnesisController.createAnamnesisForm);

// Auth gerektiren route'lar
router.use(auth);

// Anamnez PDF indir
router.get('/:id/pdf',
  checkPermission('patients.view_full'),
  anamnesisController.generateAnamnesisPDF
);

// Hastanın anamnez formunu getir
router.get('/patient/:patient_id',
  checkPermission('patients.view_full'),
  anamnesisController.getPatientAnamnesis
);

// Anamnez formu linki gönder (SMS/Email)
router.post('/send-link',
  checkPermission('anamnesis.send'),
  anamnesisController.sendAnamnesisLink
);

module.exports = router;