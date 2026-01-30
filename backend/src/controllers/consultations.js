const { validationResult } = require('express-validator');
const consultationModel = require('../models/consultation');

// Tüm danışmaları getir
const getAllConsultations = async (req, res) => {
  try {
    const consultations = await consultationModel.getAllConsultations();
    return res.status(200).json({
      success: true,
      count: consultations.length,
      data: consultations
    });
  } catch (error) {
    console.error('Tüm danışmaları getirme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Danışmalar getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// ID'ye göre danışma getir
const getConsultationById = async (req, res) => {
  try {
    const { id } = req.params;
    const consultation = await consultationModel.getConsultationById(id);
    
    if (!consultation) {
      return res.status(404).json({
        success: false,
        message: `ID'si ${id} olan danışma bulunamadı`
      });
    }
    
    return res.status(200).json({
      success: true,
      data: consultation
    });
  } catch (error) {
    console.error('Danışma getirme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Danışma getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Hasta ID'sine göre danışmalar getir
const getConsultationsByPatient = async (req, res) => {
  try {
    const { patient_id } = req.params;
    const consultations = await consultationModel.getConsultationsByPatient(patient_id);
    
    return res.status(200).json({
      success: true,
      count: consultations.length,
      data: consultations
    });
  } catch (error) {
    console.error('Hasta danışmalarını getirme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Hasta danışmaları getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Kullanıcı ID'sine göre danışmalar getir
const getConsultationsByUser = async (req, res) => {
  try {
    const { user_id } = req.params;
    const consultations = await consultationModel.getConsultationsByUser(user_id);
    
    return res.status(200).json({
      success: true,
      count: consultations.length,
      data: consultations
    });
  } catch (error) {
    console.error('Kullanıcı danışmalarını getirme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Kullanıcı danışmaları getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Tarih aralığına göre danışmalar getir
const getConsultationsByDateRange = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }
    
    const { start_date, end_date } = req.query;
    const consultations = await consultationModel.getConsultationsByDateRange(start_date, end_date);
    
    return res.status(200).json({
      success: true,
      count: consultations.length,
      data: consultations
    });
  } catch (error) {
    console.error('Tarih aralığına göre danışmaları getirme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Tarih aralığına göre danışmalar getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Türe göre danışmalar getir
const getConsultationsByType = async (req, res) => {
  try {
    const { consultation_type } = req.params;
    const consultations = await consultationModel.getConsultationsByType(consultation_type);
    
    return res.status(200).json({
      success: true,
      count: consultations.length,
      data: consultations
    });
  } catch (error) {
    console.error('Türe göre danışmaları getirme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Türe göre danışmalar getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Bugünkü danışmaları getir
const getTodaysConsultations = async (req, res) => {
  try {
    const consultations = await consultationModel.getTodaysConsultations();
    
    return res.status(200).json({
      success: true,
      count: consultations.length,
      data: consultations
    });
  } catch (error) {
    console.error('Bugünkü danışmaları getirme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Bugünkü danışmalar getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Yeni danışma oluştur
const createConsultation = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }
    
    const { 
      patient_id, 
      consultation_date, 
      consultation_type, 
      notes,
      status,
      user_id 
    } = req.body;
    
    const consultationData = {
      patient_id,
      consultation_date,
      consultation_type,
      notes,
      status,
      user_id: user_id || req.user.id // Eğer belirtilmemişse, giriş yapan kullanıcıyı kullan
    };
    
    const newConsultation = await consultationModel.createConsultation(consultationData);
    
    return res.status(201).json({
      success: true,
      message: 'Danışma başarıyla oluşturuldu',
      data: newConsultation
    });
  } catch (error) {
    console.error('Danışma oluşturma hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Danışma oluşturulurken bir hata oluştu',
      error: error.message
    });
  }
};

// Danışma güncelle
const updateConsultation = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }
    
    const { id } = req.params;
    const consultationData = req.body;
    
    // Danışmanın var olduğunu kontrol et
    const existingConsultation = await consultationModel.getConsultationById(id);
    if (!existingConsultation) {
      return res.status(404).json({
        success: false,
        message: `ID'si ${id} olan danışma bulunamadı`
      });
    }
    
    const updatedConsultation = await consultationModel.updateConsultation(id, consultationData);
    
    return res.status(200).json({
      success: true,
      message: 'Danışma başarıyla güncellendi',
      data: updatedConsultation
    });
  } catch (error) {
    console.error('Danışma güncelleme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Danışma güncellenirken bir hata oluştu',
      error: error.message
    });
  }
};

// Danışma sil
const deleteConsultation = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Danışmanın var olduğunu kontrol et
    const existingConsultation = await consultationModel.getConsultationById(id);
    if (!existingConsultation) {
      return res.status(404).json({
        success: false,
        message: `ID'si ${id} olan danışma bulunamadı`
      });
    }
    
    await consultationModel.deleteConsultation(id);
    
    return res.status(200).json({
      success: true,
      message: 'Danışma başarıyla silindi',
      data: {}
    });
  } catch (error) {
    console.error('Danışma silme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Danışma silinirken bir hata oluştu',
      error: error.message
    });
  }
};

// Hasta danışma raporu
const getPatientConsultationReport = async (req, res) => {
  try {
    const { patient_id } = req.params;
    const report = await consultationModel.getPatientConsultationReport(patient_id);
    
    if (!report) {
      return res.status(404).json({
        success: false,
        message: `ID'si ${patient_id} olan hasta bulunamadı veya danışma kaydı bulunmuyor`
      });
    }
    
    return res.status(200).json({
      success: true,
      data: report
    });
  } catch (error) {
    console.error('Hasta danışma raporu hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Hasta danışma raporu oluşturulurken bir hata oluştu',
      error: error.message
    });
  }
};

// Kullanıcı danışma raporu
const getUserConsultationReport = async (req, res) => {
  try {
    const { user_id } = req.params;
    const report = await consultationModel.getUserConsultationReport(user_id);
    
    if (!report) {
      return res.status(404).json({
        success: false,
        message: `ID'si ${user_id} olan kullanıcı bulunamadı veya danışma kaydı bulunmuyor`
      });
    }
    
    return res.status(200).json({
      success: true,
      data: report
    });
  } catch (error) {
    console.error('Kullanıcı danışma raporu hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Kullanıcı danışma raporu oluşturulurken bir hata oluştu',
      error: error.message
    });
  }
};

const getAllConsultationTypes = async (req, res) => {
  try {
    const types = await consultationModel.getAllConsultationTypes();
    return res.status(200).json({
      success: true,
      count: types.length,
      data: types
    });
  } catch (error) {
    console.error('Consultation types controller error:', error);
    return res.status(500).json({
      success: false,
      message: 'Consultation types alınırken hata oluştu',
      error: error.message
    });
  }
};

const getConsultationsByDoctor = async (req, res) => {
  try {
    const { doctor_id } = req.params;
    const consultations = await consultationModel.getConsultationsByDoctor(doctor_id);

    return res.status(200).json({
      success: true,
      count: consultations.length,
      data: consultations
    });
  } catch (error) {
    console.error('Doktor danışmalarını getirme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Doktor danışmaları getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

module.exports = {
  getAllConsultations,
  getConsultationById,
  getConsultationsByPatient,
  getConsultationsByUser,
  getConsultationsByDateRange,
  getConsultationsByType,
  getTodaysConsultations,
  createConsultation,
  updateConsultation,
  deleteConsultation,
  getPatientConsultationReport,
  getUserConsultationReport,
  getAllConsultationTypes,
  getConsultationsByDoctor
}; 