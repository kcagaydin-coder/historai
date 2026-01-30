// routes/notificationSettings.js - GÜNCELLENMİŞ

const express = require('express');
const router = express.Router();
const notificationSettingsController = require('../controllers/notifications');
const authMiddleware = require('../middleware/auth');
const { loadTenant, requireTenant } = require('../middleware/tenantIsolation'); // ✅ EKLE

router.use(authMiddleware);
router.use(loadTenant);
router.use(requireTenant);

// Ayarları getir ve güncelle
router.get('/', notificationSettingsController.getSettings);
router.put('/', notificationSettingsController.updateSettings);

// Manuel test çalıştır
router.post('/test', notificationSettingsController.runManualTest);

// SMS Test
router.post('/test-sms', notificationSettingsController.testSMSSettings);

// Şablon listesi ve oluşturma
router.get('/templates', notificationSettingsController.getTemplates);
router.post('/templates', notificationSettingsController.createTemplate);
router.post('/templates/:id/test', notificationSettingsController.testTemplate);
router.post('/templates/:id/send', notificationSettingsController.sendCustomTemplate);

// Tekil şablon işlemleri
router.get('/templates/:id', notificationSettingsController.getTemplateById);
router.put('/templates/:id', notificationSettingsController.updateTemplate);
router.delete('/templates/:id', notificationSettingsController.deleteTemplate);

// Zamanlanmış bildirimler
router.get('/scheduled', notificationSettingsController.getScheduledNotifications);
router.delete('/scheduled/:id', notificationSettingsController.cancelScheduledNotification);

module.exports = router;