const { validationResult } = require('express-validator');
const treatmentModel = require('../models/treatment');
const patientModel = require('../models/patient');
const logService = require('../services/logService');
const { maskTreatmentData, maskString, maskTCKN } = require('../middleware/dataMasking');
const {ROLES} = require('../config/permissions');

const getMaskedPatientInfo = (patient, role) => {
  if (!patient) return { first_name: '***', last_name: '***', identity_number: null };

  if (role === ROLES.OPTIVA_SUPPORT) {
    return {
      first_name: maskString(patient.first_name),
      last_name: maskString(patient.last_name),
      identity_number: patient.identity_number ? maskTCKN(patient.identity_number) : null
    };
  }

  return {
    first_name: patient.first_name,
    last_name: patient.last_name,
    identity_number: patient.identity_number
  };
};

// Tüm tedavi tiplerini getir
const getAllTreatmentTypes = async (req, res) => {
  const tenant_id = req.user.tenant_id;
  const role = req.user.role;
  
  try {
    const treatmentTypes = await treatmentModel.getAllTreatmentTypes(tenant_id, role);
    res.status(200).json({
      success: true,
      count: treatmentTypes.length,
      data: treatmentTypes
    });
  } catch (error) {
    console.error('Tedavi tiplerini getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Tedavi tipleri getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Yeni tedavi tipi oluştur
const createTreatmentType = async (req, res) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  const { name, description, price } = req.body;
  const tenant_id = req.user.tenant_id;
  
  try {
    const treatmentType = await treatmentModel.createTreatmentType(
      { name, description, price }, 
      tenant_id
    );
    
    res.status(201).json({
      success: true,
      data: treatmentType
    });
  } catch (error) {
    console.error('Tedavi tipi oluşturma hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Tedavi tipi oluşturulurken bir hata oluştu',
      error: error.message
    });
  }
};

// Tedavi tipini güncelle
const updateTreatmentType = async (req, res) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  const { name, description, price } = req.body;
  const tenant_id = req.user.tenant_id;
  
  try {
    const treatmentType = await treatmentModel.updateTreatmentType(
      req.params.id, 
      { name, description, price },
      tenant_id
    );
    
    if (!treatmentType) {
      return res.status(404).json({
        success: false,
        message: 'Tedavi tipi bulunamadı'
      });
    }
    
    res.status(200).json({
      success: true,
      data: treatmentType
    });
  } catch (error) {
    console.error('Tedavi tipi güncelleme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Tedavi tipi güncellenirken bir hata oluştu',
      error: error.message
    });
  }
};

// Tedavi tipini sil
const deleteTreatmentType = async (req, res) => {
  const tenant_id = req.user.tenant_id;
  
  try {
    const treatmentType = await treatmentModel.deleteTreatmentType(req.params.id, tenant_id);
    
    if (!treatmentType) {
      return res.status(404).json({
        success: false,
        message: 'Tedavi tipi bulunamadı'
      });
    }
    
    res.status(200).json({
      success: true,
      message: 'Tedavi tipi başarıyla silindi',
      data: treatmentType
    });
  } catch (error) {
    console.error('Tedavi tipi silme hatası:', error);
    
    if (error.message.includes('Bu tedavi tipine bağlı tedaviler bulunmaktadır')) {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Tedavi tipi silinirken bir hata oluştu',
      error: error.message
    });
  }
};

/**********************/
/* TEDAVI İŞLEMLERİ */
/**********************/

// Tüm tedavileri getir
const getAllTreatments = async (req, res) => {
  try {
    const userRole = req.user.role;
    const tenant_id = req.user.tenant_id;

    // Master admin ve optiva_support tüm tedavileri görebilir
    const canViewAllTreatments = ['master_admin', 'optiva_support'].includes(userRole);

    const treatments = await treatmentModel.getAllTreatments(
      canViewAllTreatments ? null : tenant_id,
      userRole
    );
    
    const maskedTreatments = treatments.map(treatment => 
      maskTreatmentData(treatment, userRole)
    );

    res.status(200).json({
      success: true,
      count: maskedTreatments.length,
      data: maskedTreatments
    });
  } catch (error) {
    console.error('Tedavileri getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Tedaviler getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Tedavi ID'si ile tedavi getir
const getTreatmentById = async (req, res) => {
  const tenant_id = req.user.tenant_id;
  
  try {
    const treatment = await treatmentModel.getTreatmentById(req.params.id, tenant_id, req.user.role);
    
    if (!treatment) {
      return res.status(404).json({
        success: false,
        message: 'Tedavi bulunamadı'
      });
    }
    
    res.status(200).json({
      success: true,
      data: treatment
    });
  } catch (error) {
    console.error('Tedavi getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Tedavi getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Hastaya göre tedavileri getir
const getTreatmentsByPatient = async (req, res) => {
  const tenant_id = req.user.tenant_id;
  const patient_id = req.params.patient_id; // ✅ Eklendi
  
  try {
    const treatments = await treatmentModel.getTreatmentsByPatient(patient_id, tenant_id);

    const maskedTreatments = [];
    
    for (const t of treatments) {
      const patient = await patientModel.getPatientById(t.patient_id, tenant_id);
      const maskedPatient = getMaskedPatientInfo(patient, req.user.role);
    
      maskedTreatments.push({
        ...t,
        patient_first_name: maskedPatient.first_name,
        patient_last_name: maskedPatient.last_name,
        identity_number: maskedPatient.identity_number
      });
    }
    
    return res.json({
      success: true,
      data: maskedTreatments
    });    
  } catch (error) {
    console.error('Hasta tedavilerini getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Hasta tedavileri getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Doktora göre tedavileri getir
const getTreatmentsByDoctor = async (req, res) => {
  const tenant_id = req.user.tenant_id;
  
  try {
    const treatments = await treatmentModel.getTreatmentsByDoctor(req.params.doctor_id, tenant_id);
    
    res.status(200).json({
      success: true,
      count: treatments.length,
      data: treatments
    });
  } catch (error) {
    console.error('Doktor tedavilerini getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Doktor tedavileri getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Duruma göre tedavileri getir
const getTreatmentsByStatus = async (req, res) => {
  const tenant_id = req.user.tenant_id;
  
  try {
    const treatments = await treatmentModel.getTreatmentsByStatus(req.params.status, tenant_id);
    
    res.status(200).json({
      success: true,
      count: treatments.length,
      data: treatments
    });
  } catch (error) {
    console.error('Durum bazlı tedavileri getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Durum bazlı tedaviler getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Yeni tedavi oluştur
const createTreatment = async (req, res) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  const {
    patient_id,
    doctor_id,
    treatment_type_id,
    description,
    tooth_number,
    tooth_count,
    price,
    status,
    treatment_date,
    control_date,
    notes,
    create_invoice, // ✅ Frontend'den gelecek
    invoice_paid_amount, // ✅ Ödenen tutar
    invoice_payment_method // ✅ Ödeme yöntemi
  } = req.body;
  
  const tenant_id = req.user.tenant_id;
  
  try {
    const treatmentData = {
      tenant_id,
      patient_id,
      doctor_id: doctor_id || req.user.id,
      treatment_type_id,
      description,
      tooth_number,
      tooth_count,
      price,
      status,
      treatment_date,
      control_date: control_date ? new Date(control_date) : null,
      notes,
      create_invoice,
      invoice_paid_amount,
      invoice_payment_method
    };
    
    const treatment = await treatmentModel.createTreatment(treatmentData);

    // Log kaydı
    let patient = null;
    try {
      patient = await patientModel.getPatientById(patient_id, tenant_id);
    } catch (patientError) {
      console.error('❌ Hasta bilgisi alınamadı:', patientError);
    }

    const maskedPatientInfo = getMaskedPatientInfo(patient, req.user.role);

    await logService.logActivity({
      tenant_id: treatment.tenant_id,
      user_id: req.user.id,
      action_type: 'create_treatment',
      action_details: {
        patient_id: treatment.patient_id,
        patient_name: `${maskedPatientInfo.first_name} ${maskedPatientInfo.last_name}`,
        identity_number: maskedPatientInfo.identity_number,
        doctor_id: treatment.doctor_id,
        treatment_id: treatment.id,
        invoice_created: !!treatment.invoice_id,
        invoice_id: treatment.invoice_id || null
      },
      target_id: treatment.id,
      target_type: 'treatment',
      ip_address: req.ip || req.connection.remoteAddress,
      user_agent: req.headers['user-agent']
    });
    
    res.status(201).json({
      success: true,
      data: treatment,
      message: treatment.invoice_id 
        ? 'Tedavi ve fatura başarıyla oluşturuldu' 
        : 'Tedavi başarıyla oluşturuldu'
    });
  } catch (error) {
    console.error('Tedavi oluşturma hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Tedavi oluşturulurken bir hata oluştu',
      error: error.message
    });
  }
};

// Tedavi güncelleme
const updateTreatment = async (req, res) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  const tenant_id = req.user.tenant_id;
  const { patient_id } = req.body;
  
  try {
    const existingTreatment = await treatmentModel.getTreatmentById(req.params.id, tenant_id, req.user.role );
    
    if (!existingTreatment) {
      return res.status(404).json({
        success: false,
        message: 'Tedavi bulunamadı'
      });
    }
    
    const treatmentData = {};

    Object.keys(req.body).forEach(key => {
      if (key === "control_date") {
        treatmentData[key] = req.body[key] ? new Date(req.body[key]) : null;
      } else {
        treatmentData[key] = req.body[key];
      }
    });
    
    // Hasta bilgisini çek
    let patient = null;
    try {
      const finalPatientId = patient_id || existingTreatment.patient_id;
      patient = await patientModel.getPatientById(finalPatientId, tenant_id, req.user.role);
    } catch (patientError) {
      console.error('❌ Hasta bilgisi alınamadı:', patientError);
    }

    const maskedPatientInfo = getMaskedPatientInfo(patient, req.user.role);

    const updatedTreatment = await treatmentModel.updateTreatment(req.params.id, treatmentData, tenant_id, req.user.role);

    await logService.logActivity({
      tenant_id: updatedTreatment.tenant_id,
      user_id: req.user.id,
      action_type: 'update_treatment',
      action_details: {
        patient_id: updatedTreatment.patient_id,
        patient_name: `${maskedPatientInfo.first_name} ${maskedPatientInfo.last_name}`,
        identity_number: maskedPatientInfo.identity_number,
        doctor_id: updatedTreatment.doctor_id,
        treatment_id: updatedTreatment.id,
      },
      target_id: updatedTreatment.id,
      target_type: 'treatment',
      ip_address: req.ip || req.connection.remoteAddress,
      user_agent: req.headers['user-agent']
    });

    res.status(200).json({
      success: true,
      data: updatedTreatment
    });
  } catch (error) {
    console.error('Tedavi güncelleme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Tedavi güncellenirken bir hata oluştu',
      error: error.message
    });
  }
};

// Tedavi durumunu güncelleme
const updateTreatmentStatus = async (req, res) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  const { status } = req.body;
  const tenant_id = req.user.tenant_id;
  
  try {
    const existingTreatment = await treatmentModel.getTreatmentById(req.params.id, tenant_id);
    
    if (!existingTreatment) {
      return res.status(404).json({
        success: false,
        message: 'Tedavi bulunamadı'
      });
    }

    const updatedTreatment = await treatmentModel.updateTreatmentStatus(req.params.id, status, tenant_id);
    
    res.status(200).json({
      success: true,
      data: updatedTreatment
    });
  } catch (error) {
    console.error('Tedavi durumu güncelleme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Tedavi durumu güncellenirken bir hata oluştu',
      error: error.message
    });
  }
};

// Tedavi silme
const deleteTreatment = async (req, res) => {
  const { id } = req.params;
  const tenant_id = req.user.tenant_id;

  try {
    // Önce material usage kayıtlarını sil
    const usageDeleted = await treatmentModel.deleteMaterialUsage(id);

    // Sonra tedaviyi sil
    const treatment = await treatmentModel.deleteTreatment(id, tenant_id, req.user.role);

    if (!treatment) {
      return res.status(404).json({
        success: false,
        message: 'Tedavi bulunamadı'
      });
    }

    // Hasta bilgisini çek
    let patient = null;
    try {
      const finalPatientId = treatment.patient_id;
      patient = await patientModel.getPatientById(finalPatientId, tenant_id);
    } catch (patientError) {
      console.error('❌ Hasta bilgisi alınamadı:', patientError);
    }

    const maskedPatientInfo = getMaskedPatientInfo(patient, req.user.role);

    await logService.logActivity({
      tenant_id: treatment.tenant_id,
      user_id: req.user.id,
      action_type: 'delete_treatment',
      action_details: {
        patient_id: treatment.patient_id,
        patient_name: `${maskedPatientInfo.first_name} ${maskedPatientInfo.last_name}`,
        identity_number: maskedPatientInfo.identity_number, 
        doctor_id: treatment.doctor_id,
        treatment_id: treatment.id,
      },
      target_id: treatment.id,
      target_type: 'treatment',
      ip_address: req.ip || req.connection.remoteAddress,
      user_agent: req.headers['user-agent']
    });

    res.status(200).json({
      success: true,
      message: 'Tedavi başarıyla silindi',
      data: treatment
    });
  } catch (error) {
    console.error('Tedavi silme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Tedavi silinirken bir hata oluştu',
      error: error.message
    });
  }
};

// Yaklaşan kontrol tedavilerini getir
const getUpcomingControlTreatments = async (req, res) => {
  const days = req.query.days ? parseInt(req.query.days) : 7;
  const tenant_id = req.user.tenant_id;
  
  try {
    const treatments = await treatmentModel.getUpcomingControlTreatments(days, tenant_id);
    
    res.status(200).json({
      success: true,
      count: treatments.length,
      data: treatments
    });
  } catch (error) {
    console.error('Yaklaşan kontrolleri getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Yaklaşan kontroller getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Hasta tedavi raporu
const getPatientTreatmentReport = async (req, res) => {
  const tenant_id = req.user.tenant_id;
  
  try {
    const report = await treatmentModel.getPatientTreatmentReport(req.params.patient_id, tenant_id);
    
    if (!report) {
      return res.status(404).json({
        success: false,
        message: 'Hasta bulunamadı veya tedavisi yok'
      });
    }
    
    res.status(200).json({
      success: true,
      data: report
    });
  } catch (error) {
    console.error('Hasta tedavi raporu hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Hasta tedavi raporu getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Tamamlanmış tedaviler raporu
const getCompletedTreatmentsReport = async (req, res) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  const { start_date, end_date } = req.query;
  const tenant_id = req.user.tenant_id;
  
  try {
    const reports = await treatmentModel.getCompletedTreatmentsReport(start_date, end_date, tenant_id);
    
    res.status(200).json({
      success: true,
      count: reports.length,
      data: reports
    });
  } catch (error) {
    console.error('Tamamlanmış tedaviler raporu hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Tamamlanmış tedaviler raporu getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

/****************************/
/* MALZEME KULLANIM İŞLEMLERİ */
/****************************/

const getTreatmentMaterialUsage = async (req, res) => {
  const { treatmentId } = req.params;
  const tenant_id = req.user.tenant_id;

  try {
    const usageRecords = await treatmentModel.getTreatmentMaterialUsage(treatmentId, tenant_id);

    res.status(200).json({
      success: true,
      data: usageRecords
    });
  } catch (error) {
    console.error('Tedavi malzeme kullanım kayıtları getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Tedavi malzeme kullanım kayıtları getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

const createMaterialUsage = async (req, res) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }

  const data = req.body;
  
  try {
    const newRecord = await treatmentModel.createMaterialUsage(data);

    res.status(201).json({
      success: true,
      message: 'Malzeme kullanım kaydı başarıyla oluşturuldu.',
      data: newRecord
    });
  } catch (error) {
    console.error('Malzeme kullanım kaydı oluşturma hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Malzeme kullanım kaydı oluşturulurken bir hata oluştu',
      error: error.message
    });
  }
};

const getTreatmentMaterialCost = async (req, res) => {
  const { treatmentId } = req.params;

  try {
    const totalCost = await treatmentModel.getTreatmentMaterialCost(treatmentId);

    res.status(200).json({
      success: true,
      treatment_id: parseInt(treatmentId),
      total_material_cost: totalCost
    });
  } catch (error) {
    console.error('Tedavi malzeme maliyeti getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Tedavi malzeme maliyeti hesaplanırken bir hata oluştu',
      error: error.message
    });
  }
};

const updateMaterialUsage = async (req, res) => {
  try {
    if (!req.params || !req.params.treatmentId || !req.params.inventoryId) {
      return res.status(400).json({
        success: false,
        message: 'Gerekli parametreler eksik: treatmentId ve inventoryId',
        received: req.params
      });
    }

    const { treatmentId, inventoryId } = req.params;
    const { quantity_used, unit_price } = req.body;

    if (!quantity_used || quantity_used <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Geçerli bir miktar girilmelidir',
      });
    }

    if (unit_price == null || unit_price < 0) {
      return res.status(400).json({
        success: false,
        message: 'Geçerli bir birim fiyat girilmelidir',
      });
    }

    const existing = await treatmentModel.getMaterialUsageRecord(treatmentId, inventoryId);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Malzeme kullanım kaydı bulunamadı',
      });
    }

    const updated = await treatmentModel.updateMaterialUsage(treatmentId, inventoryId, {
      quantity_used,
      unit_price,
    });

    res.json({
      success: true,
      message: 'Malzeme kullanımı başarıyla güncellendi',
      data: updated,
    });
  } catch (error) {
    console.error('Malzeme kullanımı güncelleme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Malzeme kullanımı güncellenirken hata oluştu',
      error: error.message,
    });
  }
};

const deleteMaterialUsage = async (req, res) => {
  const { treatmentId, inventoryId } = req.params;

  try {
    const existing = await treatmentModel.getMaterialUsageRecord(treatmentId, inventoryId);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Malzeme kullanım kaydı bulunamadı'
      });
    }

    const deleted = await treatmentModel.deleteSingleMaterialUsage(treatmentId, inventoryId);

    if (!deleted) {
      return res.status(500).json({
        success: false,
        message: 'Malzeme kullanım kaydı silinemedi'
      });
    }

    res.json({
      success: true,
      message: 'Malzeme kullanım kaydı silindi',
      data: {
        treatment_id: treatmentId,
        inventory_id: inventoryId,
        quantity_returned: existing.quantity_used
      }
    });
  } catch (error) {
    console.error('Malzeme kullanımı silme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Malzeme kullanımı silinirken hata oluştu',
      error: error.message
    });
  }
};

module.exports = {
  // Tedavi tipi işlemleri
  getAllTreatmentTypes,
  createTreatmentType,
  updateTreatmentType,
  deleteTreatmentType,
  
  // Tedavi işlemleri
  getAllTreatments,
  getTreatmentById,
  getTreatmentsByPatient,
  getTreatmentsByDoctor,
  getTreatmentsByStatus,
  createTreatment,
  updateTreatment,
  updateTreatmentStatus,
  deleteTreatment,
  getUpcomingControlTreatments,
  
  // Rapor işlemleri
  getPatientTreatmentReport,
  getCompletedTreatmentsReport,

  // Malzeme kullanım işlemleri
  getTreatmentMaterialUsage,
  createMaterialUsage,
  deleteMaterialUsage,
  updateMaterialUsage,
  getTreatmentMaterialCost
};