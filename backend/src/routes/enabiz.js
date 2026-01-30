const express = require('express');
const router = express.Router();
const {
  sendExamController,
  sendDocumentController,
  getTransactionStatusController,
  retryTransactionController,
  processRetriesController
} = require('../controllers/enabiz');
const authMiddleware = require('../middleware/auth');

// Muayene gönder
router.post('/send-exam', authMiddleware, sendExamController);

// Doküman gönder
router.post('/send-document', authMiddleware, sendDocumentController);

// Transaction durumu sorgula
router.get('/transaction/:transactionId', authMiddleware, getTransactionStatusController);

// Manuel retry (tek transaction)
router.post('/retry/:transactionId', authMiddleware, retryTransactionController);

// Tüm başarısız transaction'ları retry et
router.post('/process-retries', authMiddleware, processRetriesController);

module.exports = router;