const express = require('express');
const router = express.Router();
const supportController = require('../controllers/support');
const authMiddleware = require('../middleware/auth');

// ================= FAQ ROUTES =================
router.get('/faqs', authMiddleware, supportController.getAllFaqs);
router.get('/faqs/:id', authMiddleware, supportController.getFaqById);
router.post('/faqs', authMiddleware, supportController.createFaq);
router.put('/faqs/:id', authMiddleware, supportController.updateFaq);
router.delete('/faqs/:id', authMiddleware, supportController.deleteFaq);

// ================= SUPPORTS ROUTES =================
// Özel route'lar önce gelmeli
router.get('/categories', authMiddleware, supportController.getSupportCategories); // Kategori listeleme
router.get('/assignees', authMiddleware, supportController.getSupportAssignees);   // Atanan kişiler listeleme

// Genel listeleme route
router.get('/', authMiddleware, supportController.getAllSupports);

// :id route'u en sona alınmalı, aksi takdirde 'assignees' veya 'categories' parametre olarak algılanabilir
router.get('/:id', authMiddleware, supportController.getSupportById);
router.post('/', authMiddleware, supportController.createSupport);
router.put('/:id', authMiddleware, supportController.updateSupport);
router.delete('/:id', authMiddleware, supportController.deleteSupport);

module.exports = router;
