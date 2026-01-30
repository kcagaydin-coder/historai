const patientModel = require('../models/patient');
const anamnesisModel = require('../models/anamnesis');
const { validationResult } = require('express-validator');
const logService = require('../services/logService');
const { maskPatientData } = require('../middleware/dataMasking');
const emailService = require('../services/emailService');
const { sendSMS } = require('../services/smsService');

// Tüm hastaları getir
const getAllPatients = async (req, res) => {
  try {
    let tenantId = req.tenantId;

    // Master admin ve optiva_support için özel durum
    if (['master_admin', 'optiva_support'].includes(req.user.role)) {
      tenantId = req.query.tenant_id || null;
    }

    const patients = await patientModel.getAllPatients(tenantId, req.user.role);

    // ✅ ROLE'E GÖRE VERİYİ MASKELE
    const maskedPatients = patients.map(patient => 
      maskPatientData(patient, req.user.role)
    );

    res.status(200).json({
      success: true,
      count: maskedPatients.length,
      data: maskedPatients 
    });
  } catch (error) {
    console.error('Hastaları getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Hastalar getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Hasta ID'sine göre hastayı getir
const getPatientById = async (req, res) => {
  try {
    const tenantId = ['master_admin', 'optiva_support'].includes(req.user.role) ? null : req.tenantId;  
      
    const patient = await patientModel.getPatientById(
      req.params.id, 
      tenantId,
      req.user.role
    );
    
    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Hasta bulunamadı'
      });
    }
    
    //  HASTA GÖRÜNTÜLEME LOGLA
    await logService.logActivity({
      tenant_id: patient.tenant_id,
      user_id: req.user.id,
      action_type: 'view_patient',
      action_details: {
        patient_name: `${patient.first_name} ${patient.last_name}`,
        identity_number: patient.identity_number
      },
      target_id: patient.id,
      target_type: 'patient',
      ip_address: req.ip || req.connection.remoteAddress,
      user_agent: req.headers['user-agent']
    });
    
    // ✅ ROLE'E GÖRE VERİYİ MASKELE
    const maskedPatient = maskPatientData(patient, req.user.role);
        
    res.status(200).json({
      success: true,
      data: maskedPatient
    });
  } catch (error) {
    console.error('Hasta getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Hasta getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Yeni hasta oluştur
const createPatient = async (req, res) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }

  try {
    // Tek bir obje halinde veri hazırla
    const patientData = {
      first_name: req.body.first_name,
      last_name: req.body.last_name,
      phone_number: req.body.phone_number,
      identity_number: req.body.identity_number,
      email: req.body.email,
      birth_date: req.body.birth_date,
      birth_place: req.body.birth_place,
      sms_permission: req.body.sms_permission === true || req.body.sms_permission === 'true',
      nationality: req.body.nationality,
      protocol_number: req.body.protocol_number,
      doctor_id: req.body.doctor_id,
      patient_group: req.body.patient_group,
      important_note: req.body.important_note,
      profession: req.body.profession,
      reference: req.body.reference,
      gender: req.body.gender,
      blood_type: req.body.blood_type,
      face_shape: req.body.face_shape,
      patient_type: req.body.patient_type,
      health_type: req.body.health_type,
      discount_percentage: req.body.discount_percentage,
      insurance_provider: req.body.insurance_provider,
      insurance_number: req.body.insurance_number,
      title: req.body.title,
      how_found: req.body.how_found,
      referred_by_patient_id: req.body.referred_by_patient_id || null, 
      height: req.body.height || null,
      weight: req.body.weight || null,
      
      contacts: {
        home_address: req.body.address || '',
        city: req.body.city || '',
        district: req.body.district || '',
        neighborhood: req.body.neighborhood || '',
        secondary_phone: req.body.secondary_phone || '',
        work_phone: req.body.work_phone || '',
        home_phone: req.body.home_phone || '',
        fax: req.body.fax || '',
        email: req.body.email || '',
        work_address: req.body.work_address || ''
      },
      
      anamnesis: {
        current_treatment: req.body.current_treatment === true || req.body.current_treatment === 'true',
        current_medication: req.body.current_medication || '',
        has_disease: req.body.has_disease === true || req.body.has_disease === 'true',
        disease_details: req.body.disease_details || '',
        radiotherapy: req.body.radiotherapy === true || req.body.radiotherapy === 'true',
        bleeding_problem: req.body.bleeding_problem === true || req.body.bleeding_problem === 'true',
        drug_allergy: req.body.drug_allergy === true || req.body.drug_allergy === 'true',
        allergy_details: req.body.allergy_details || '',
        other_medical_issues: req.body.other_medical_issues || '',
        pregnancy_info: req.body.pregnancy_info || '',
        bad_habits: req.body.bad_habits || '',
        last_dental_visit: req.body.last_dental_visit || null,
        previous_dentist: req.body.previous_dentist || null,
        dental_complaint: req.body.dental_complaint || '',
        previoustreatments: req.body.previoustreatments || ''
      },
      
      emergency_contacts: [{
        first_name: req.body.emergency_contact_name || '',
        last_name: req.body.emergency_contact_last_name || '',
        phone_number: req.body.emergency_contact_phone || '',
        relationship: req.body.emergency_contact_relationship || ''
      }]
    };

    // 1. Hastayı oluştur
    const result = await patientModel.createPatient(patientData, req.tenantId, req.user.role);
    
    const createdPatient = await patientModel.getPatientById(
      result.patientId,
      req.tenantId,
      req.user.role
    );

    // 2. Log kaydı
    await logService.logActivity({
      tenant_id: req.tenantId,
      user_id: req.user.id,
      action_type: 'create_patient',
      action_details: {
        patient_name: `${patientData.first_name} ${patientData.last_name}`,
        identity_number: patientData.identity_number
      },
      target_id: result.patientId,
      target_type: 'patient',
      ip_address: req.ip || req.connection.remoteAddress,
      user_agent: req.headers['user-agent']
    });

    // 3. 🆕 OTOMATİK ANAMNEZ LİNKİ GÖNDER
    const sendAnamnesisOption = req.body.send_anamnesis_link; // 'email', 'sms', 'both', 'none'
    
    if (sendAnamnesisOption && sendAnamnesisOption !== 'none') {
      try {
        await sendAnamnesisLinkToPatient(
          createdPatient, 
          sendAnamnesisOption,
          req.tenantId
        );
      } catch (anamnesisError) {
        console.error('Anamnez linki gönderme hatası (devam ediliyor):', anamnesisError);
      }
    }

    res.status(201).json({
      success: true,
      data: createdPatient,
      anamnesis_sent: sendAnamnesisOption && sendAnamnesisOption !== 'none'
    });

  } catch (error) {
    console.error('Hasta oluşturma hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Hasta oluşturulurken bir hata oluştu',
      error: error.message
    });
  }
};

// 🆕 HELPER FONKSİYON: Anamnez linki gönder
async function sendAnamnesisLinkToPatient(patient, method, tenantId) {
  const anamnesisLink = `${process.env.FRONTEND_URL}/anamnesis-form/${patient.id}`;
  const qrCode = await anamnesisModel.generateQRCode(anamnesisLink);

  let results = {
    sms: null,
    email: null,
    qrCode: qrCode,
    link: anamnesisLink
  };

  // SMS Gönder
  if ((method === 'sms' || method === 'both') && patient.phone_number && patient.sms_permission) {
    // Dinamik klinik adı için tenant_id ile çek
    const clinicName = await emailService.getClinicName(tenantId);
    
    const smsMessage = `Merhaba ${patient.first_name},

Anamnez formunuzu doldurmak için lütfen aşağıdaki linke tıklayın:
${anamnesisLink}

Teşekkürler,
${clinicName}`;
    
    try {
      results.sms = await sendSMS(patient.phone_number, smsMessage);
      console.log('✅ Anamnez SMS gönderildi:', patient.phone_number);
    } catch (error) {
      console.error('❌ SMS gönderme hatası:', error);
      results.sms = { success: false, error: error.message };
    }
  }

  // Email Gönder 
  if ((method === 'email' || method === 'both') && patient.email) {
    try {
      results.email = await emailService.sendEmail(
        patient.email,
        'Anamnez Formunuzu Doldurun',
        await getAnamnesisFormEmail(
          patient.first_name, 
          anamnesisLink,
          tenantId 
        )
      );
      console.log('✅ Anamnez email gönderildi:', patient.email);
    } catch (error) {
      console.error('❌ Email gönderme hatası:', error);
      results.email = { success: false, error: error.message };
    }
  }

  return results;
}

//  Anamnez Formu
async function getAnamnesisFormEmail(firstName, link, tenantId) {
  const clinicName = await emailService.getClinicName(tenantId);
  
  return `
    <!DOCTYPE html>
    <html lang="tr">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Anamnez Formu</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; 
          background-color: #ffffff; 
          padding: 0; 
          line-height: 1.6; 
          color: #333; 
        }
        .container { max-width: 600px; margin: 40px auto; background: #ffffff; }
        .header { padding: 30px 0; border-bottom: 1px solid #e5e5e5; margin-bottom: 30px; }
        .logo { font-size: 20px; font-weight: 600; color: #000; text-align: center; }
        .content { padding: 0 20px; }
        h1 { font-size: 22px; font-weight: 600; color: #000; margin-bottom: 20px; }
        p { font-size: 15px; color: #666; margin-bottom: 16px; line-height: 1.6; }
        .button { 
          display: inline-block; 
          background: #000; 
          color: #fff !important; 
          text-decoration: none; 
          padding: 12px 24px; 
          border-radius: 6px; 
          font-size: 15px; 
          margin: 24px 0; 
          font-weight: 500; 
        }
        .notice { 
          padding: 16px; 
          border-left: 3px solid #000; 
          background: #f9f9f9; 
          margin: 24px 0; 
          font-size: 14px; 
          color: #666; 
        }
        .footer { 
          margin-top: 40px; 
          padding-top: 20px; 
          border-top: 1px solid #e5e5e5; 
          text-align: center; 
          color: #999; 
          font-size: 13px; 
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <div class="logo">${clinicName}</div>
        </div>
        
        <div class="content">
          <h1>Anamnez formunuzu doldurun</h1>
          
          <p>Merhaba ${firstName},</p>
          
          <p>Randevunuz öncesinde lütfen anamnez formunuzu doldurun. Bu form, size en iyi tedaviyi sunmamız için gereklidir.</p>
          
          <div style="text-align: center;">
            <a href="${link}" class="button">Formu Doldur</a>
          </div>
          
          <div class="notice">
            Form doldurmak yaklaşık 5-10 dakika sürmektedir.
          </div>
        </div>
        
        <div class="footer">
          <p>&copy; ${new Date().getFullYear()} ${clinicName}</p>
        </div>
      </div>
    </body>
    </html>
  `;
}

const getDropdownOptions = async (req, res) => {
  try {
    const dropdownOptions = await patientModel.getDropdownOptions();
    res.status(200).json({
      success: true,
      count: dropdownOptions.length,
      data: dropdownOptions
    });
  } catch (error) {
    console.error('Hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Hata oluştu',
      error: error.message
    });
  }
};

// Hasta güncelleme
const updatePatient = async (req, res) => {
  try {
    const patientId = req.params.id;
    const tenantId = req.tenantId || req.user.tenant_id || req.body.tenant_id;
    
    console.log('Güncellenecek veri:', req.body);

    // Ana hasta bilgilerini güncelle
    if (req.body.patient) {
      await patientModel.updatePatient(patientId, req.body.patient, tenantId, req.user.role);
    }
    
    // İletişim bilgilerini güncelle
    if (req.body.contact_info) {
      await patientModel.updateContactInfo(patientId, req.body.contact_info, tenantId, req.user.role);
    }
    
    // Anamnez bilgilerini güncelle
    if (req.body.anamnesis) {
      await patientModel.updateAnamnesis(patientId, req.body.anamnesis, tenantId, req.user.role);
    }
    
    // Acil durum kişisini güncelle
    if (req.body.emergency_contact) {
      await patientModel.updateEmergencyContact(patientId, req.body.emergency_contact, tenantId, req.user.role);
    }
    
    // Güncellenmiş hasta verisini getir
    const updatedPatient = await patientModel.getPatientById(patientId, tenantId, req.user.role);
     
    // HASTA Güncelleme LOGLA
    await logService.logActivity({
      tenant_id: req.tenantId,
      user_id: req.user.id,
      action_type: 'update_patient',
      action_details: {
        patient_name: `${updatedPatient.first_name} ${updatedPatient.last_name}`, 
        identity_number: updatedPatient.identity_number 
      },
      target_id: patientId, 
      target_type: 'patient',
      ip_address: req.ip || req.connection.remoteAddress,
      user_agent: req.headers['user-agent']
    });
    
    res.status(200).json({ 
      success: true, 
      data: updatedPatient 
    });
  } catch (error) {
    console.error('Hasta güncelleme hatası:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Hasta güncellenirken hata oluştu', 
      error: error.message 
    });
  }
};

// Hastayı sil
const deletePatient = async (req, res) => {
  try {
    const patient = await patientModel.deletePatient(
      req.params.id, 
      req.tenantId,
      req.user.role
    );
    
    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Hasta bulunamadı veya bu cliniğe ait değil'
      });
    }
    
    // ✅ HASTA SİLME İŞLEMİNİ LOGLA
    await logService.logActivity({
      tenant_id: req.tenantId,
      user_id: req.user.id,
      action_type: 'delete_patient',
      action_details: {
        patient_name: `${patient.first_name || 'Bilinmiyor'} ${patient.last_name || ''}`,
        identity_number: patient.identity_number || 'Yok',
        deleted_patient_id: req.params.id
      },
      target_id: req.params.id,
      target_type: 'patient',
      ip_address: req.ip || req.connection.remoteAddress,
      user_agent: req.headers['user-agent']
    });
    
    res.status(200).json({
      success: true,
      message: 'Hasta başarıyla silindi',
      data: patient
    });
  } catch (error) {
    console.error('Hasta silme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Hasta silinirken bir hata oluştu',
      error: error.message
    });
  }
};

// Toplu hasta ekleme
const bulkCreatePatients = async (req, res) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  if (!Array.isArray(req.body.patients) || req.body.patients.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'En az bir hasta verisi gerekmektedir'
    });
  }
  
  try {
    const patients = await patientModel.bulkCreatePatients(req.body.patients);
    
    res.status(201).json({
      success: true,
      count: patients.length,
      data: patients
    });
  } catch (error) {
    console.error('Toplu hasta ekleme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Toplu hasta eklenirken bir hata oluştu',
      error: error.message
    });
  }
};

// Bugün doğan hastaları getir
const getBirthdayPatients = async (req, res) => {
  try {
    const patients = await patientModel.getBirthdayPatients(req.tenantId);
    
    res.status(200).json({
      success: true,
      count: patients.length,
      data: patients
    });
  } catch (error) {
    console.error('Bugün doğan hastaları getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Bugün doğan hastalar getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Kontrol tarihi geçen hastaları getir
const getOverduePatients = async (req, res) => {
  try {
    const patients = await patientModel.getOverduePatients(req.tenantId);
    
    res.status(200).json({
      success: true,
      count: patients.length,
      data: patients
    });
  } catch (error) {
    console.error('Kontrol tarihi geçen hastaları getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Kontrol tarihi geçen hastalar getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Get patient notes
const getPatientNotes = async (req, res) => {
  try {
    const patientId = req.params.id;
    const notes = await patientModel.getPatientNotes(patientId, req.tenantId, req.user.role);
    
    res.status(200).json({
      success: true,
      count: notes.length,
      data: notes
    });
  } catch (error) {
    console.error('Hasta notları getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Hasta notları getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Add patient note
const addPatientNote = async (req, res) => {
  try {
    const patient_id = parseInt(req.params.id || req.params.patient_id, 10);
    const created_by = parseInt(req.user.id, 10);
    const tenant_id = req.tenantId;
    const { note } = req.body;

    // Validation
    if (isNaN(patient_id)) {
      return res.status(400).json({
        success: false,
        message: 'Geçersiz hasta ID'
      });
    }

    if (isNaN(created_by)) {
      return res.status(400).json({
        success: false,
        message: 'Kullanıcı ID hatalı'
      });
    }

    if (!note || note.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Not içeriği boş olamaz'
      });
    }

    const newNote = await patientModel.addNote(
      patient_id,
      note.trim(),
      created_by,
      tenant_id 
    );

    res.status(201).json({
      success: true,
      message: 'Not başarıyla eklendi',
      data: newNote
    });
  } catch (error) {
    console.error('Not ekleme hatası:', error);
    
    if (error.message.includes('Erişim Reddedildi')) {
      return res.status(404).json({
        success: false,
        message: error.message
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Not eklenirken bir hata oluştu',
      error: error.message
    });
  }
};

const getPatientsByDoctor = async (req, res) => {
  try {
    const { doctor_id } = req.params;
    const patients = await patientModel.getPatientsByDoctor(
      doctor_id,
      req.tenantId
    );

    return res.status(200).json({
      success: true,
      count: patients.length,
      data: patients,
    });
  } catch (error) {
    console.error('Doktora göre hastalar getirilirken hata:', error);
    return res.status(500).json({
      success: false,
      message: 'Doktora göre hastalar getirilirken bir hata oluştu',
      error: error.message,
    });
  }
};

module.exports = {
  getAllPatients,
  getDropdownOptions,
  getPatientById,
  createPatient,
  sendAnamnesisLinkToPatient,
  updatePatient,
  deletePatient,
  bulkCreatePatients,
  getBirthdayPatients,
  getOverduePatients,
  getPatientNotes,
  addPatientNote,
  getPatientsByDoctor
};