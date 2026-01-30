const express = require('express');
const router = express.Router();
const treatmentPlanController = require('../controllers/treatmentPlan');
const authMiddleware = require('../middleware/auth');
const checkPermission = require('../middleware/checkPermission');

// Tüm tedavi planları
router.get(
  '/', 
  authMiddleware, 
  checkPermission('treatmentPlans.view'),
  treatmentPlanController.getAllTreatmentPlans
);

// Hastaya göre tedavi planları
router.get(
  '/patient/:patient_id', 
  authMiddleware, 
  checkPermission('treatmentPlans.view'),
  treatmentPlanController.getTreatmentPlansByPatient
);

// Duruma göre tedavi planları
router.get(
  '/status/:status', 
  authMiddleware, 
  checkPermission('treatmentPlans.view'),
  treatmentPlanController.getTreatmentPlansByStatus
);

// ID'ye göre tedavi planı (detaylı görünüm)
router.get(
  '/:id', 
  authMiddleware, 
  checkPermission('treatmentPlans.view_details'),
  treatmentPlanController.getTreatmentPlanById
);

// Yeni tedavi planı oluştur
router.post(
  '/', 
  authMiddleware, 
  checkPermission('treatmentPlans.create'),
  treatmentPlanController.createTreatmentPlan
);

// Tedavi planı güncelle
router.put(
  '/:id', 
  authMiddleware, 
  checkPermission('treatmentPlans.update'),
  treatmentPlanController.updateTreatmentPlan
);

// Tedavi planı durumunu güncelle
router.patch(
  '/:id/status', 
  authMiddleware, 
  checkPermission('treatmentPlans.update'),
  treatmentPlanController.updateTreatmentPlanStatus
);

// Tedavi planı sil
router.delete(
  '/:id', 
  authMiddleware, 
  checkPermission('treatmentPlans.delete'),
  treatmentPlanController.deleteTreatmentPlan
);

module.exports = router;