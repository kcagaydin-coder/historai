const express = require('express');
const router = express.Router();
const supportDocumentsController = require('../controllers/supportDocuments');
const auth = require('../middleware/auth');

// Tüm rotalar authentication gerektiriyor
router.use(auth);

// Belge yükle
router.post(
  '/upload',
  supportDocumentsController.upload.single('file'),
  supportDocumentsController.uploadDocument
);

// Destek talebine ait belgeleri getir
router.get('/support/:support_id', supportDocumentsController.getDocumentsBySupportId);

// Tüm belgeleri getir
router.get('/', supportDocumentsController.getAllDocuments);

// Belgeyi indir
router.get('/download/:id', supportDocumentsController.downloadDocument);

// Belge sil
router.delete('/:id', supportDocumentsController.deleteDocument);

module.exports = router;