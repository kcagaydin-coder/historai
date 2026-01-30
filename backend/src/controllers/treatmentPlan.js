const { validationResult } = require('express-validator');
const treatmentPlanModel = require('../models/treatmentPlan');
const { maskTreatmentPlanData, maskString, maskTCKN } = require('../middleware/dataMasking');
const {ROLES} = require('../config/permissions');

// Tüm tedavi planlarını getir
const getAllTreatmentPlans = async (req, res) => {
  try {
    // User bilgisini kontrol et
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Kimlik doğrulama bilgisi bulunamadı'
      });
    }

    const tenant_id = req.user.tenant_id || null;
    const userRole = req.user.role;
    
    console.log('👤 User Info:', { 
      userId: req.user.id, 
      role: userRole, 
      tenant_id: tenant_id 
    });

    const plans = await treatmentPlanModel.getAllTreatmentPlans(tenant_id, userRole);
    
    // Her tedavi planını maskeleme fonksiyonundan geçir
    const maskedPlans = plans.map(plan => maskTreatmentPlanData(plan, userRole));
    
    return res.status(200).json({
      success: true,
      count: maskedPlans.length,
      data: maskedPlans
    });
  } catch (error) {
    console.error('Tüm tedavi planlarını getirme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Tedavi planları getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// ID'ye göre tedavi planı getir
const getTreatmentPlanById = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Kimlik doğrulama bilgisi bulunamadı'
      });
    }

    const tenant_id = req.user.tenant_id || null;
    const userRole = req.user.role;
    const { id } = req.params;
    
    const plan = await treatmentPlanModel.getTreatmentPlanById(id, tenant_id, userRole);

    if (!plan) {
      return res.status(404).json({
        success: false,
        message: `ID'si ${id} olan tedavi planı bulunamadı`
      });
    }

    // Maskeleme uygula
    const maskedPlan = maskTreatmentPlanData(plan, userRole);

    return res.status(200).json({
      success: true,
      data: maskedPlan
    });
  } catch (error) {
    console.error('Tedavi planı getirme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Tedavi planı getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Hastaya göre tedavi planlarını getir
const getTreatmentPlansByPatient = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Kimlik doğrulama bilgisi bulunamadı'
      });
    }

    const tenant_id = req.user.tenant_id || null;
    const userRole = req.user.role;
    const { patient_id } = req.params;
    
    const plans = await treatmentPlanModel.getTreatmentPlansByPatient(patient_id, tenant_id, userRole);

    // Her tedavi planını maskeleme fonksiyonundan geçir
    const maskedPlans = plans.map(plan => maskTreatmentPlanData(plan, userRole));

    return res.status(200).json({
      success: true,
      count: maskedPlans.length,
      data: maskedPlans
    });
  } catch (error) {
    console.error('Hasta tedavi planlarını getirme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Hasta tedavi planları getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Duruma göre tedavi planlarını getir
const getTreatmentPlansByStatus = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Kimlik doğrulama bilgisi bulunamadı'
      });
    }

    const tenant_id = req.user.tenant_id || null;
    const userRole = req.user.role;
    const { status } = req.params;
    
    const plans = await treatmentPlanModel.getTreatmentPlansByStatus(status, tenant_id, userRole);

    // Her tedavi planını maskeleme fonksiyonundan geçir
    const maskedPlans = plans.map(plan => maskTreatmentPlanData(plan, userRole));

    return res.status(200).json({
      success: true,
      count: maskedPlans.length,
      data: maskedPlans
    });
  } catch (error) {
    console.error('Durum bazlı tedavi planlarını getirme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Durum bazlı tedavi planları getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Yeni tedavi planı oluştur
const createTreatmentPlan = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Kimlik doğrulama bilgisi bulunamadı'
      });
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const tenant_id = req.user.tenant_id || null;
    const userRole = req.user.role;
    const created_by = req.user.id;

    const planData = { 
      ...req.body, 
      tenant_id,
      created_by 
    };
    
    const newPlan = await treatmentPlanModel.createTreatmentPlan(planData);

    // Maskeleme uygula
    const maskedPlan = maskTreatmentPlanData(newPlan, userRole);

    return res.status(201).json({
      success: true,
      message: 'Tedavi planı başarıyla oluşturuldu',
      data: maskedPlan
    });
  } catch (error) {
    console.error('Tedavi planı oluşturma hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Tedavi planı oluşturulurken bir hata oluştu',
      error: error.message
    });
  }
};

// Tedavi planı güncelle
const updateTreatmentPlan = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Kimlik doğrulama bilgisi bulunamadı'
      });
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const tenant_id = req.user.tenant_id || null;
    const userRole = req.user.role;
    const { id } = req.params;
    const planData = req.body;

    const existingPlan = await treatmentPlanModel.getTreatmentPlanById(id, tenant_id, userRole);
    if (!existingPlan) {
      return res.status(404).json({
        success: false,
        message: `ID'si ${id} olan tedavi planı bulunamadı`
      });
    }

    const updatedPlan = await treatmentPlanModel.updateTreatmentPlan(id, planData, tenant_id, userRole);

    if (!updatedPlan) {
      return res.status(404).json({
        success: false,
        message: 'Tedavi planı güncellenemedi'
      });
    }

    // Maskeleme uygula
    const maskedPlan = maskTreatmentPlanData(updatedPlan, userRole);

    return res.status(200).json({
      success: true,
      message: 'Tedavi planı başarıyla güncellendi',
      data: maskedPlan
    });
  } catch (error) {
    console.error('Tedavi planı güncelleme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Tedavi planı güncellenirken bir hata oluştu',
      error: error.message
    });
  }
};

// Tedavi planı durumunu güncelle
const updateTreatmentPlanStatus = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Kimlik doğrulama bilgisi bulunamadı'
      });
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const tenant_id = req.user.tenant_id || null;
    const userRole = req.user.role;
    const { id } = req.params;
    const { status } = req.body;

    const existingPlan = await treatmentPlanModel.getTreatmentPlanById(id, tenant_id, userRole);
    if (!existingPlan) {
      return res.status(404).json({
        success: false,
        message: `ID'si ${id} olan tedavi planı bulunamadı`
      });
    }

    const updatedPlan = await treatmentPlanModel.updateTreatmentPlanStatus(id, status, tenant_id, userRole);

    if (!updatedPlan) {
      return res.status(404).json({
        success: false,
        message: 'Tedavi planı durumu güncellenemedi'
      });
    }

    // Maskeleme uygula
    const maskedPlan = maskTreatmentPlanData(updatedPlan, userRole);

    return res.status(200).json({
      success: true,
      message: 'Tedavi planı durumu başarıyla güncellendi',
      data: maskedPlan
    });
  } catch (error) {
    console.error('Tedavi planı durumu güncelleme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Tedavi planı durumu güncellenirken bir hata oluştu',
      error: error.message
    });
  }
};

// Tedavi planı sil
const deleteTreatmentPlan = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Kimlik doğrulama bilgisi bulunamadı'
      });
    }

    const tenant_id = req.user.tenant_id || null;
    const userRole = req.user.role;
    const { id } = req.params;

    const existingPlan = await treatmentPlanModel.getTreatmentPlanById(id, tenant_id, userRole);
    if (!existingPlan) {
      return res.status(404).json({
        success: false,
        message: `ID'si ${id} olan tedavi planı bulunamadı`
      });
    }

    const deletedPlan = await treatmentPlanModel.deleteTreatmentPlan(id, tenant_id, userRole);

    if (!deletedPlan) {
      return res.status(404).json({
        success: false,
        message: 'Tedavi planı silinemedi'
      });
    }

    // Maskeleme uygula
    const maskedPlan = maskTreatmentPlanData(deletedPlan, userRole);

    return res.status(200).json({
      success: true,
      message: 'Tedavi planı başarıyla silindi',
      data: maskedPlan
    });
  } catch (error) {
    console.error('Tedavi planı silme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Tedavi planı silinirken bir hata oluştu',
      error: error.message
    });
  }
};

module.exports = {
  getAllTreatmentPlans,
  getTreatmentPlanById,
  getTreatmentPlansByPatient,
  getTreatmentPlansByStatus,
  createTreatmentPlan,
  updateTreatmentPlan,
  updateTreatmentPlanStatus,
  deleteTreatmentPlan
};