const express = require('express');
const chatController = require('../controllers/aiChat');
const authMiddleware = require('../middleware/auth');
const { loadTenant, requireTenant } = require('../middleware/tenantIsolation');

const router = express.Router();

// Middleware'ler
router.use(authMiddleware);
router.use(loadTenant);
router.use(requireTenant);

router.post('/conversations', chatController.createConversation);
router.post('/messages', chatController.sendMessage);
router.get('/conversations/:conversationId', chatController.getConversation);
router.get('/conversations/patient/:patientId', authMiddleware, loadTenant, chatController.listConversationsByPatient);
router.get('/conversations', chatController.listConversations);

module.exports = router;