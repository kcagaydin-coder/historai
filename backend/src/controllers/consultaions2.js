const { validationResult } = require('express-validator');
const consultationModel = require('../models/consultation2');

// Yeni konsültasyon oluştur
const createConsultationRequest = async (req, res) => {
  const tenant_id = req.user.tenant_id;
  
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
      to_doctor_id,
      consultation_type,
      template_id,
      template_name,
      from_specialty,
      to_specialty,
      content,
      priority,
      notes
    } = req.body;

    const consultationData = {
      tenant_id,
      patient_id,
      from_doctor_id: req.user.id, // Giriş yapan kullanıcı
      to_doctor_id,
      consultation_type,
      template_id,
      template_name,
      from_specialty,
      to_specialty,
      content,
      priority,
      notes
    };

    const newConsultation = await consultationModel.createConsultationRequest(consultationData);

    return res.status(201).json({
      success: true,
      message: 'Konsültasyon başarıyla oluşturuldu',
      data: newConsultation
    });
  } catch (error) {
    console.error('Konsültasyon oluşturma hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Konsültasyon oluşturulurken bir hata oluştu',
      error: error.message
    });
  }
};

// Tüm konsültasyonları getir
const getAllConsultationRequests = async (req, res) => {
  const tenant_id = req.user.tenant_id;
  
  try {
    const consultations = await consultationModel.getAllConsultationRequests(tenant_id);
    return res.status(200).json({
      success: true,
      count: consultations.length,
      data: consultations
    });
  } catch (error) {
    console.error('Konsültasyonları getirme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Konsültasyonlar getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// ID'ye göre konsültasyon getir
const getConsultationRequestById = async (req, res) => {
  const tenant_id = req.user.tenant_id;
  
  try {
    const { id } = req.params;
    const consultation = await consultationModel.getConsultationRequestById(id, tenant_id);

    if (!consultation) {
      return res.status(404).json({
        success: false,
        message: `ID'si ${id} olan konsültasyon bulunamadı`
      });
    }

    return res.status(200).json({
      success: true,
      data: consultation
    });
  } catch (error) {
    console.error('Konsültasyon getirme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Konsültasyon getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Doktora göre gönderilen konsültasyonlar
const getConsultationsByFromDoctor = async (req, res) => {
  const tenant_id = req.user.tenant_id;
  
  try {
    const { doctor_id } = req.params;
    const consultations = await consultationModel.getConsultationsByFromDoctor(doctor_id, tenant_id);

    return res.status(200).json({
      success: true,
      count: consultations.length,
      data: consultations
    });
  } catch (error) {
    console.error('Gönderilen konsültasyonları getirme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Gönderilen konsültasyonlar getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Doktora göre alınan konsültasyonlar
const getConsultationsByToDoctor = async (req, res) => {
  const tenant_id = req.user.tenant_id;
  
  try {
    const { doctor_id } = req.params;
    const consultations = await consultationModel.getConsultationsByToDoctor(doctor_id, tenant_id);

    return res.status(200).json({
      success: true,
      count: consultations.length,
      data: consultations
    });
  } catch (error) {
    console.error('Alınan konsültasyonları getirme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Alınan konsültasyonlar getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Hastaya göre konsültasyonlar
const getConsultationsByPatient = async (req, res) => {
  const tenant_id = req.user.tenant_id;
  
  try {
    const { patient_id } = req.params;
    const consultations = await consultationModel.getConsultationsByPatient(patient_id, tenant_id);

    return res.status(200).json({
      success: true,
      count: consultations.length,
      data: consultations
    });
  } catch (error) {
    console.error('Hasta konsültasyonlarını getirme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Hasta konsültasyonları getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Duruma göre konsültasyonlar
const getConsultationsByStatus = async (req, res) => {
  const tenant_id = req.user.tenant_id;
  
  try {
    const { status } = req.params;
    const consultations = await consultationModel.getConsultationsByStatus(status, tenant_id);

    return res.status(200).json({
      success: true,
      count: consultations.length,
      data: consultations
    });
  } catch (error) {
    console.error('Durum bazlı konsültasyonları getirme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Durum bazlı konsültasyonlar getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Konsültasyon güncelle
const updateConsultationRequest = async (req, res) => {
  const tenant_id = req.user.tenant_id;
  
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

    const existingConsultation = await consultationModel.getConsultationRequestById(id, tenant_id);
    if (!existingConsultation) {
      return res.status(404).json({
        success: false,
        message: `ID'si ${id} olan konsültasyon bulunamadı`
      });
    }

    const updatedConsultation = await consultationModel.updateConsultationRequest(id, consultationData, tenant_id);

    return res.status(200).json({
      success: true,
      message: 'Konsültasyon başarıyla güncellendi',
      data: updatedConsultation
    });
  } catch (error) {
    console.error('Konsültasyon güncelleme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Konsültasyon güncellenirken bir hata oluştu',
      error: error.message
    });
  }
};

// Konsültasyona yanıt ver
const respondToConsultation = async (req, res) => {
  const tenant_id = req.user.tenant_id;
  
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { id } = req.params;
    const { response } = req.body;

    const existingConsultation = await consultationModel.getConsultationRequestById(id, tenant_id);
    if (!existingConsultation) {
      return res.status(404).json({
        success: false,
        message: `ID'si ${id} olan konsültasyon bulunamadı`
      });
    }

    const respondedConsultation = await consultationModel.respondToConsultation(id, response, req.user.id, tenant_id);

    return res.status(200).json({
      success: true,
      message: 'Konsültasyon yanıtlandı',
      data: respondedConsultation
    });
  } catch (error) {
    console.error('Konsültasyon yanıtlama hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Konsültasyon yanıtlanırken bir hata oluştu',
      error: error.message
    });
  }
};

// Konsültasyon sil
const deleteConsultationRequest = async (req, res) => {
  const tenant_id = req.user.tenant_id;
  
  try {
    const { id } = req.params;

    const existingConsultation = await consultationModel.getConsultationRequestById(id, tenant_id);
    if (!existingConsultation) {
      return res.status(404).json({
        success: false,
        message: `ID'si ${id} olan konsültasyon bulunamadı`
      });
    }

    await consultationModel.deleteConsultationRequest(id, tenant_id);

    return res.status(200).json({
      success: true,
      message: 'Konsültasyon başarıyla silindi',
      data: {}
    });
  } catch (error) {
    console.error('Konsültasyon silme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Konsültasyon silinirken bir hata oluştu',
      error: error.message
    });
  }
};

// Dış hekimleri getir
const getAllExternalDoctors = async (req, res) => {
  const tenant_id = req.user.tenant_id;
  
  try {
    const doctors = await consultationModel.getAllExternalDoctors(tenant_id);
    return res.status(200).json({
      success: true,
      count: doctors.length,
      data: doctors
    });
  } catch (error) {
    console.error('Dış hekimleri getirme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Dış hekimler getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Uzmanlığa göre dış hekimleri getir
const getExternalDoctorsBySpecialty = async (req, res) => {
  const tenant_id = req.user.tenant_id;
  
  try {
    const { specialty } = req.params;
    const doctors = await consultationModel.getExternalDoctorsBySpecialty(specialty, tenant_id);
    return res.status(200).json({
      success: true,
      count: doctors.length,
      data: doctors
    });
  } catch (error) {
    console.error('Uzmanlığa göre dış hekimleri getirme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Uzmanlığa göre dış hekimler getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Yeni dış hekim ekle
const createExternalDoctor = async (req, res) => {
  const tenant_id = req.user.tenant_id;
  
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const doctorData = {
      ...req.body,
      tenant_id
    };

    const newDoctor = await consultationModel.createExternalDoctor(doctorData);

    return res.status(201).json({
      success: true,
      message: 'Dış hekim başarıyla eklendi',
      data: newDoctor
    });
  } catch (error) {
    console.error('Dış hekim ekleme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Dış hekim eklenirken bir hata oluştu',
      error: error.message
    });
  }
};

/*****************************/
/* İSTATİSTİKLER */
/*****************************/

// Konsültasyon istatistikleri
const getConsultationStats = async (req, res) => {
  const tenant_id = req.user.tenant_id;
  
  try {
    const { doctor_id } = req.query;
    const stats = await consultationModel.getConsultationStats(tenant_id, doctor_id || null);

    return res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Konsültasyon istatistikleri hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Konsültasyon istatistikleri getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Giriş yapan kullanıcının konsültasyonları (gönderilen + alınan)
const getMyConsultations = async (req, res) => {
  const tenant_id = req.user.tenant_id;
  
  try {
    const userId = req.user.id;
    
    const sentConsultations = await consultationModel.getConsultationsByFromDoctor(userId, tenant_id);
    const receivedConsultations = await consultationModel.getConsultationsByToDoctor(userId, tenant_id);

    return res.status(200).json({
      success: true,
      data: {
        sent: sentConsultations,
        received: receivedConsultations,
        total: sentConsultations.length + receivedConsultations.length
      }
    });
  } catch (error) {
    console.error('Kullanıcı konsültasyonları getirme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Konsültasyonlar getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

module.exports = {
  createConsultationRequest,
  getAllConsultationRequests,
  getConsultationRequestById,
  getConsultationsByFromDoctor,
  getConsultationsByToDoctor,
  getConsultationsByPatient,
  getConsultationsByStatus,
  updateConsultationRequest,
  respondToConsultation,
  deleteConsultationRequest,
  getAllExternalDoctors,
  getExternalDoctorsBySpecialty,
  createExternalDoctor,
  getConsultationStats,
  getMyConsultations
};