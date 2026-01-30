// routes/prescription.js
const express = require('express');
const router = express.Router();
const prescriptionController = require('../controllers/prescription');
const authMiddleware = require('../middleware/auth');
const checkPermission = require('../middleware/checkPermission');

// ================= PRESCRIPTION ROUTES =================

// Özel route'lar önce gelmeli
router.get('/doctors', authMiddleware, checkPermission('prescriptions.view'), prescriptionController.getDoctors);
router.get('/patients', authMiddleware, checkPermission('prescriptions.view'), prescriptionController.getPatients);
router.get('/medications', authMiddleware, checkPermission('prescriptions.view'), prescriptionController.getMedications);

// Genel listeleme
router.get('/', authMiddleware, checkPermission('prescriptions.view'), prescriptionController.getAllPrescriptions);

// Belirli bir hastaya ait reçeteler (query param ile)
router.get('/by-patient/:patientId', authMiddleware, checkPermission('prescriptions.view'), prescriptionController.getPrescriptionsByPatientId);
// Tekil reçete işlemleri
router.get('/:id', authMiddleware, checkPermission('prescriptions.view'), prescriptionController.getPrescriptionById);
router.post('/', authMiddleware, checkPermission('prescriptions.create'), prescriptionController.createPrescription);
router.put('/:id', authMiddleware, checkPermission('prescriptions.update'), prescriptionController.updatePrescription);
router.delete('/:id', authMiddleware,checkPermission('prescriptions.delete'), prescriptionController.deletePrescription);

module.exports = router;