const prescriptionModel = require('../models/prescription');
const { maskPrescriptionData } = require('../middleware/dataMasking');

// Tüm reçeteleri getir
const getAllPrescriptions = async (req, res) => {
  try {
    const tenant_id = req.user.tenant_id;
    const userRole = req.user.role;
    const doctor_id = req.user.role === 'doctor' ? req.user.id : null;
    
    const prescriptions = await prescriptionModel.getAllPrescriptions(
      doctor_id, 
      tenant_id,
      userRole
    );

    // ✅ Maskeleme uygula
    const maskedPrescriptions = prescriptions.map(p => maskPrescriptionData(p, userRole));

    res.status(200).json({
      success: true,
      count: maskedPrescriptions.length,
      data: maskedPrescriptions,
    });
  } catch (error) {
    console.error('Reçeteler getirilirken hata:', error);
    res.status(500).json({
      success: false,
      message: 'Reçeteler alınırken hata oluştu',
      error: error.message,
    });
  }
};

// ID'ye göre reçete getir
const getPrescriptionById = async (req, res) => {
  try {
    const tenant_id = req.user.tenant_id;
    const userRole = req.user.role;
    
    const prescription = await prescriptionModel.getPrescriptionById(
      req.params.id, 
      tenant_id,
      userRole
    );
    
    if (!prescription) {
      return res.status(404).json({ success: false, message: "Reçete bulunamadı" });
    }

    // ✅ Maskeleme uygula
    const maskedPrescription = maskPrescriptionData(prescription, userRole);

    res.status(200).json({ success: true, data: maskedPrescription });
  } catch (error) {
    console.error("Reçete getirme hatası:", error);
    res.status(500).json({ success: false, message: "Hata", error: error.message });
  }
};

// Hasta ID'ye göre reçeteleri getir
const getPrescriptionsByPatientId = async (req, res) => {
  try {
    const { patientId } = req.params;
    if (!patientId) {
      return res.status(400).json({ success: false, message: "patientId gerekli" });
    }

    const tenant_id = req.user.tenant_id;
    const userRole = req.user.role;

    const prescriptions = await prescriptionModel.getPrescriptionsByPatientId(
      patientId, 
      tenant_id, 
      userRole
    );

    // ✅ Maskeleme uygula
    const maskedPrescriptions = prescriptions.map(p => maskPrescriptionData(p, userRole));
    
    res.status(200).json({ 
      success: true, 
      count: maskedPrescriptions.length,
      data: maskedPrescriptions 
    });
  } catch (err) {
    console.error('getPrescriptionsByPatientId error:', err);
    res.status(500).json({ success: false, message: 'Sunucu hatası' });
  }
};

// Yeni reçete oluştur
const createPrescription = async (req, res) => {
  try {
    const prescriptionData = {
      ...req.body,
      tenant_id: req.user.tenant_id,
      created_by: req.user.id
    };

    const prescription = await prescriptionModel.createPrescription(prescriptionData);
    res.status(201).json({ success: true, data: prescription });
  } catch (error) {
    console.error("Reçete oluşturma hatası:", error);
    res.status(500).json({ success: false, message: "Hata", error: error.message });
  }
};

// Reçete güncelle
const updatePrescription = async (req, res) => {
  try {
    const tenant_id = req.user.tenant_id;
    const userRole = req.user.role;
    
    const prescription = await prescriptionModel.updatePrescription(
      req.params.id, 
      req.body, 
      tenant_id,
      userRole
    );
    
    if (!prescription) {
      return res.status(404).json({ success: false, message: "Reçete bulunamadı" });
    }
    res.status(200).json({ success: true, data: prescription });
  } catch (error) {
    console.error("Reçete güncelleme hatası:", error);
    res.status(500).json({ success: false, message: "Hata", error: error.message });
  }
};

// Reçete sil
const deletePrescription = async (req, res) => {
  try {
    const tenant_id = req.user.tenant_id;
    const userRole = req.user.role;
    
    const deleted = await prescriptionModel.deletePrescription(
      req.params.id, 
      tenant_id,
      userRole
    );
    
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Reçete bulunamadı" });
    }
    res.status(200).json({ success: true, message: "Reçete silindi" });
  } catch (error) {
    console.error("Reçete silme hatası:", error);
    res.status(500).json({ success: false, message: "Silinirken hata oluştu", error: error.message });
  }
};

// Doktor listesi (users tablosundan role='doctor' olanlar)
const getDoctors = async (req, res) => {
  try {
    const tenant_id = req.user.tenant_id;
    const userRole = req.user.role;
    
    const doctors = await prescriptionModel.getDoctors(tenant_id, userRole);
    res.status(200).json({ success: true, data: doctors });
  } catch (err) {
    console.error("Doktor listesi getirme hatası:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// Hasta listesi (patients tablosundan)
const getPatients = async (req, res) => {
  try {
    const tenant_id = req.user.tenant_id;
    const userRole = req.user.role;
    
    const patients = await prescriptionModel.getPatients(tenant_id, userRole);
    res.status(200).json({ success: true, data: patients });
  } catch (err) {
    console.error("Hasta listesi getirme hatası:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// İlaç listesi (dropdown_options tablosundan)
const getMedications = async (req, res) => {
  try {
    const tenant_id = req.user.tenant_id;
    const userRole = req.user.role;
    
    const medications = await prescriptionModel.getMedications(tenant_id, userRole);
    res.status(200).json({ success: true, data: medications });
  } catch (err) {
    console.error("İlaç listesi getirme hatası:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = {
  getAllPrescriptions,
  getPrescriptionById,
  getPrescriptionsByPatientId,
  createPrescription,
  updatePrescription,
  deletePrescription,
  getDoctors,
  getPatients,
  getMedications,
};