const { validationResult } = require('express-validator');
const appointmentModel = require('../models/appointment');
const patientModel = require('../models/patient');
const logService = require('../services/logService');
const { maskAppointmentData } = require('../middleware/dataMasking');
const {ROLES} = require('../config/permissions');

const getMaskedPatientInfoForLog = (patient, role) => {
  if (!patient) {
    return {
      patient_name: 'Bilinmeyen Hasta',
      identity_number: null
    };
  }

  // OPTIVA_SUPPORT için maskeleme yap
  if (role === ROLES.OPTIVA_SUPPORT) {
    const fullName = `${patient.first_name} ${patient.last_name}`;
    return {
      patient_name: maskString(fullName),
      identity_number: patient.identity_number ? maskTCKN(patient.identity_number) : null
    };
  }

  // Diğer roller için tam veri
  return {
    patient_name: `${patient.first_name} ${patient.last_name}`,
    identity_number: patient.identity_number
  };
};

// Tüm randevuları getir (tenant_id'ye göre)
const getAllAppointments = async (req, res) => {
  try {
    const userRole = req.user.role;
    const tenant_id = req.user.tenant_id;

    // Master admin tüm randevuları görebilir
    const shouldSeeAllTenants = ['master_admin', 'optiva_support'].includes(userRole);

    const appointments = await appointmentModel.getAllAppointments(
      shouldSeeAllTenants ? null : tenant_id,
      userRole
    );
    
    const maskedAppointments = appointments.map(appointment => 
      maskAppointmentData(appointment, userRole)
    );
    
    res.status(200).json({
      success: true,
      count: maskedAppointments.length,
      data: maskedAppointments
    });
  } catch (error) {
    console.error('Randevuları getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Randevular getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Randevu ID'si ile randevu getir
const getAppointmentById = async (req, res) => {
  try {
    const tenant_id = req.user.tenant_id;
    const appointment = await appointmentModel.getAppointmentById(req.params.id, tenant_id, req.user.role);
    
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Randevu bulunamadı'
      });
    }
    
    const maskedAppointment = maskAppointmentData(appointment, req.user.role);
    
    res.status(200).json({
      success: true,
      data: maskedAppointment 
    });
  } catch (error) {
    console.error('Randevu getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Randevu getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Doktora göre randevuları getir
const getAppointmentsByDoctor = async (req, res) => {
  try {
    const tenant_id = req.user.tenant_id;
    const appointments = await appointmentModel.getAppointmentsByDoctor(req.params.doctor_id, tenant_id);
    
    res.status(200).json({
      success: true,
      count: appointments.length,
      data: appointments
    });
  } catch (error) {
    console.error('Doktor randevularını getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Doktor randevuları getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Hastaya göre randevuları getir
const getAppointmentsByPatient = async (req, res) => {
  try {
    const tenant_id = req.user.tenant_id;
    const appointments = await appointmentModel.getAppointmentsByPatient(req.params.patient_id, tenant_id);
    
    const maskedAppointments = appointments.map(appointment => 
      maskAppointmentData(appointment, req.user.role)
    );
    
    res.status(200).json({
      success: true,
      count: maskedAppointments.length,
      data: maskedAppointments
    });
  } catch (error) {
    console.error('Hasta randevularını getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Hasta randevuları getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Tarih aralığına göre randevuları getir
const getAppointmentsByDateRange = async (req, res) => {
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
    const appointments = await appointmentModel.getAppointmentsByDateRange(start_date, end_date, tenant_id);
    
    res.status(200).json({
      success: true,
      count: appointments.length,
      data: appointments
    });
  } catch (error) {
    console.error('Tarih aralığındaki randevuları getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Tarih aralığındaki randevular getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

const createQuickAppointment = async (req, res) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  const {
    first_name,
    last_name,
    identity_number,
    phone_number,
    doctor_id,
    appointment_type,
    appointment_date,
  } = req.body;
  
  const tenant_id = req.user.tenant_id;
  
  try {
    // 1. Önce aynı TC ile hasta var mı kontrol et
    let patient = await patientModel.getPatientByIdentityNumber(identity_number, tenant_id);
    
    let patientId;
    let isNewPatient = false;
    
    if (patient) {
      // Hasta varsa mevcut hastayı kullan
      patientId = patient.id;
      
      // Telefon numarasını güncelle (değiştiyse)
      if (patient.phone_number !== phone_number) {
        await patientModel.updatePatient(patientId, { phone_number }, tenant_id, req.user.role);
      }
    } else {
      // Hasta yoksa yeni hasta oluştur
      const patientData = {
        first_name,
        last_name,
        identity_number,
        phone_number,
        doctor_id,
        // Diğer alanlar boş
        birth_date: null,
        gender: '',
        email: '',
      };
      
      const newPatient = await patientModel.createPatient(patientData, tenant_id, req.user.role);
      patientId = newPatient.patientId;
      isNewPatient = true;
    }
    
    // 2. Çakışan randevuları kontrol et
    const conflictingAppointments = await appointmentModel.checkConflictingAppointments(
      doctor_id,
      appointment_date,
      30, // Default 30 dakika
      tenant_id
    );
    
    if (conflictingAppointments.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Seçilen zaman diliminde doktorun başka bir randevusu bulunmaktadır',
        conflicts: conflictingAppointments
      });
    }
    
    // 3. Randevu oluştur
    const appointmentData = {
      tenant_id,
      patient_id: patientId,
      patient_name: `${first_name} ${last_name}`, //  İsmi kaydet
      phone_number: phone_number, //  Telefonu kaydet
      is_quick_appointment: true, //  Hızlı randevu flag'i
      doctor_id,
      appointment_type,
      appointment_date,
      duration: 30,
      status: 'scheduled',
      notes: 'Hızlı randevu ile oluşturuldu',
      patient_condition: 'easy',
      tooth_number: null,
      tooth_count: 0
    };
    
    const appointment = await appointmentModel.createAppointment(appointmentData);
    
    // 4. Log kaydet
    try {
      await logService.logActivity({
        tenant_id: tenant_id,
        user_id: req.user.id,
        action_type: 'create_quick_appointment',
        action_details: {
          appointment_id: appointment.id,
          patient_id: patientId,
          patient_name: `${first_name} ${last_name}`,
          identity_number: identity_number,
          phone_number: phone_number,
          doctor_id: appointment.doctor_id,
          appointment_type: appointment.appointment_type,
          appointment_date: appointment.appointment_date,
          is_new_patient: isNewPatient
        },
        target_id: appointment.id,
        target_type: 'appointment',
        ip_address: req.ip || req.connection.remoteAddress,
        user_agent: req.headers['user-agent']
      });
    } catch (logError) {
      console.error('❌ Hızlı randevu logu kaydedilemedi:', logError);
    }
    
    res.status(201).json({
      success: true,
      message: isNewPatient ? 'Yeni hasta kaydı ve randevu oluşturuldu' : 'Mevcut hasta için randevu oluşturuldu',
      data: {
        appointment,
        patient_id: patientId,
        is_new_patient: isNewPatient
      }
    });
  } catch (error) {
    console.error('Hızlı randevu oluşturma hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Hızlı randevu oluşturulurken bir hata oluştu',
      error: error.message
    });
  }
};

// Yeni randevu oluştur
const createAppointment = async (req, res) => {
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
    appointment_type,
    appointment_date,
    duration = 30,
    status,
    notes,
    patient_condition,
    tooth_number,
    tooth_count,
  } = req.body;
  
  const tenant_id = req.user.tenant_id;
  
  try {
    // Çakışan randevuları kontrol et
    const conflictingAppointments = await appointmentModel.checkConflictingAppointments(
      doctor_id,
      appointment_date,
      duration,
      tenant_id
    );
    
    if (conflictingAppointments.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Seçilen zaman diliminde doktorun başka bir randevusu bulunmaktadır',
        conflicts: conflictingAppointments
      });
    }
    
    const appointmentData = {
      tenant_id,
      patient_id,
      doctor_id,
      appointment_type,
      appointment_date,
      duration,
      status,
      notes,
      patient_condition,
      tooth_number,
      tooth_count
    };
    
    const appointment = await appointmentModel.createAppointment(appointmentData);
    
    // Hasta bilgisini çek
    let patient = null;
    try {
      patient = await patientModel.getPatientById(patient_id, tenant_id);
    } catch (patientError) {
      console.error('❌ Hasta bilgisi alınamadı:', patientError);
    }

    const maskedPatientInfo = getMaskedPatientInfoForLog(patient, req.user.role);
    
    // Randevu oluşturma logla 
    try {
      await logService.logActivity({
        tenant_id: tenant_id,
        user_id: req.user.id,
        action_type: 'create_appointment',
        action_details: {
          appointment_id: appointment.id,
          patient_id: appointment.patient_id,
          patient_name: maskedPatientInfo.patient_name,
          identity_number: maskedPatientInfo.identity_number,
          doctor_id: appointment.doctor_id,
          appointment_type: appointment.appointment_type,
          appointment_date: appointment.appointment_date,
          duration: appointment.duration,
          status: appointment.status
        },
        target_id: appointment.id,
        target_type: 'appointment',
        ip_address: req.ip || req.connection.remoteAddress,
        user_agent: req.headers['user-agent']
      });
    } catch (logError) {
      console.error('❌ Randevu oluşturma logu kaydedilemedi:', logError);
    }
    
    res.status(201).json({
      success: true,
      data: appointment
    });
  } catch (error) {
    console.error('Randevu oluşturma hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Randevu oluşturulurken bir hata oluştu',
      error: error.message
    });
  }
};

// Randevu güncelleme
const updateAppointment = async (req, res) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  const tenant_id = req.user.tenant_id;
  
  try {
    // Randevunun varlığını kontrol et
    const existingAppointment = await appointmentModel.getAppointmentById(req.params.id, tenant_id, req.user.role);
    
    if (!existingAppointment) {
      return res.status(404).json({
        success: false,
        message: 'Randevu bulunamadı'
      });
    }
    
    const {
      patient_id,
      doctor_id,
      appointment_type,
      appointment_date,
      duration,
      status,
      notes,
      patient_condition,
      tooth_count,
      tooth_number
    } = req.body;
    
    // Eğer tarih veya süre değişmişse çakışma kontrolü yap
    if ((appointment_date && appointment_date !== existingAppointment.appointment_date) ||
        (duration && duration !== existingAppointment.duration)) {
      
      const conflictingAppointments = await appointmentModel.checkConflictingAppointments(
        doctor_id || existingAppointment.doctor_id,
        appointment_date || existingAppointment.appointment_date,
        duration || existingAppointment.duration,
        tenant_id,
        req.params.id
      );
      
      if (conflictingAppointments.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Seçilen zaman diliminde doktorun başka bir randevusu bulunmaktadır',
          conflicts: conflictingAppointments
        });
      }
    }
    
    const appointmentData = {};
    
    if (patient_id) appointmentData.patient_id = patient_id;
    if (doctor_id) appointmentData.doctor_id = doctor_id;
    if (appointment_type) appointmentData.appointment_type = appointment_type;
    if (appointment_date) appointmentData.appointment_date = appointment_date;
    if (duration) appointmentData.duration = duration;
    if (status) appointmentData.status = status;
    if (notes !== undefined) appointmentData.notes = notes;
    if (patient_condition) appointmentData.patient_condition = patient_condition;
    if (tooth_count) appointmentData.tooth_count = tooth_count;
    if (tooth_number) appointmentData.tooth_number = tooth_number;
    
    const updatedAppointment = await appointmentModel.updateAppointment(req.params.id, appointmentData, tenant_id, req.user.role);
    
    // Hasta bilgisini çek
    let patient = null;
    try {
      const finalPatientId = patient_id || existingAppointment.patient_id;
      patient = await patientModel.getPatientById(finalPatientId, tenant_id, req.user.role);
    } catch (patientError) {
      console.error('❌ Hasta bilgisi alınamadı:', patientError);
    }

    const maskedPatientInfo = getMaskedPatientInfoForLog(patient, req.user.role);
    
    // Randevu güncelleme logla
    try {
      await logService.logActivity({
        tenant_id: tenant_id,
        user_id: req.user.id,
        action_type: 'update_appointment',
        action_details: {
          appointment_id: updatedAppointment.id,
          patient_id: updatedAppointment.patient_id,
          patient_name: maskedPatientInfo.patient_name,
          identity_number: maskedPatientInfo.identity_number,
          doctor_id: updatedAppointment.doctor_id,
          appointment_type: updatedAppointment.appointment_type,
          appointment_date: updatedAppointment.appointment_date,
          duration: updatedAppointment.duration,
          status: updatedAppointment.status
        },
        target_id: updatedAppointment.id,
        target_type: 'appointment',
        ip_address: req.ip || req.connection.remoteAddress,
        user_agent: req.headers['user-agent']
      });
    } catch (logError) {
      console.error('❌ Randevu güncelleme logu kaydedilemedi:', logError);
    }
    
    res.status(200).json({
      success: true,
      data: updatedAppointment
    });
  } catch (error) {
    console.error('Randevu güncelleme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Randevu güncellenirken bir hata oluştu',
      error: error.message
    });
  }
};

// Randevu durumunu güncelleme
const updateAppointmentStatus = async (req, res) => {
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
    // Randevunun varlığını kontrol et
    const existingAppointment = await appointmentModel.getAppointmentById(req.params.id, tenant_id, req.user.role);
    
    if (!existingAppointment) {
      return res.status(404).json({
        success: false,
        message: 'Randevu bulunamadı'
      });
    }
    
    const updatedAppointment = await appointmentModel.updateAppointmentStatus(req.params.id, status, tenant_id, req.user.role);
    
    res.status(200).json({
      success: true,
      data: updatedAppointment
    });
  } catch (error) {
    console.error('Randevu durumu güncelleme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Randevu durumu güncellenirken bir hata oluştu',
      error: error.message
    });
  }
};

// Randevu silme
const deleteAppointment = async (req, res) => {
  const tenant_id = req.user.tenant_id;
  
  try {
    const appointment = await appointmentModel.deleteAppointment(req.params.id, tenant_id, req.user.role);
    
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Randevu bulunamadı'
      });
    }
    
    // Hasta bilgisini çek
    let patient = null;
    try {
      patient = await patientModel.getPatientById(appointment.patient_id, tenant_id, req.user.role);
    } catch (patientError) {
      console.error('❌ Hasta bilgisi alınamadı:', patientError);
    }

    const maskedPatientInfo = getMaskedPatientInfoForLog(patient, req.user.role);
    
    // Randevu silme logla 
    try {
      await logService.logActivity({
        tenant_id: tenant_id,
        user_id: req.user.id,
        action_type: 'delete_appointment',
        action_details: {
          appointment_id: appointment.id,
          patient_id: appointment.patient_id,
          patient_name: maskedPatientInfo.patient_name,
          identity_number: maskedPatientInfo.identity_number,
          doctor_id: appointment.doctor_id,
          appointment_type: appointment.appointment_type,
          appointment_date: appointment.appointment_date,
          duration: appointment.duration,
          status: appointment.status
        },
        target_id: appointment.id,
        target_type: 'appointment',
        ip_address: req.ip || req.connection.remoteAddress,
        user_agent: req.headers['user-agent']
      });
    } catch (logError) {
      console.error('❌ Randevu silme logu kaydedilemedi:', logError);
    }
    
    res.status(200).json({
      success: true,
      message: 'Randevu başarıyla silindi',
      data: appointment
    });
  } catch (error) {
    console.error('Randevu silme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Randevu silinirken bir hata oluştu',
      error: error.message
    });
  }
};


// Bugünkü randevuları getir
const getTodaysAppointments = async (req, res) => {
  const tenant_id = req.user.tenant_id;
  
  try {
    const appointments = await appointmentModel.getTodaysAppointments(tenant_id);
    
    res.status(200).json({
      success: true,
      count: appointments.length,
      data: appointments
    });
  } catch (error) {
    console.error('Bugünkü randevuları getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Bugünkü randevular getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

module.exports = {
  getAllAppointments,
  getAppointmentById,
  getAppointmentsByDoctor,
  getAppointmentsByPatient,
  getAppointmentsByDateRange,
  createQuickAppointment,
  createAppointment,
  updateAppointment,
  updateAppointmentStatus,
  deleteAppointment,
  getTodaysAppointments
};