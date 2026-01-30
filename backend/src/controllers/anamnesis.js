const anamnesisModel = require('../models/anamnesis');
const { validationResult } = require('express-validator');
const logService = require('../services/logService');
const aiService = require('../services/aiService');
const emailService = require('../services/emailService');
const { sendSMS } = require('../services/smsService');

// Benzersiz mesaj ID oluşturucu
const generateMessageId = () => {
  return `MSG${Date.now()}${Math.random().toString(36).substr(2, 5)}`;
};

const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

// Anamnez formu oluştur (Hasta tarafından doldurulur)
const createAnamnesisForm = async (req, res) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }

  try {
    const {
      patient_id,
      name,
      age,
      gender,
      general_complaint,
      q1_pain,
      q2_sensitivity,
      q3_jaw_pain,
      q4_inflammation,
      q5_prosthesis_problem,
      q5_prosthesis_details,
      q6_medication,
      q6_medication_details,
      q7_chronic_disease,
      q7_disease_details,
      q8_allergies,
      q8_allergy_details,
      q9_gastrointestinal,
      q9_gastrointestinal_details,
      q10_smoking,
      q10_smoking_amount,
      q11_alcohol,
      q11_alcohol_details,
      q12_pregnancy_menopause,
      q12_pregnancy_details,
      q13_family_autoimmune,
      q13_autoimmune_details,
      q14_cardiovascular,
      q14_cardiovascular_details,
      q15_immune_system,
      q15_immune_details
    } = req.body;

    // Hasta kontrolü
    const patient = await anamnesisModel.getPatientById(patient_id);
    
    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Hasta bulunamadı'
      });
    }

    // String değerleri boolean'a çevir
    const convertToBoolean = (value) => {
      if (value === 'true' || value === true) return true;
      if (value === 'false' || value === false) return false;
      return false; // Default
    };

    const anamnesisData = {
      patient_id,
      name,
      age,
      gender,
      general_complaint,
      q1_pain: convertToBoolean(q1_pain),
      q2_sensitivity: convertToBoolean(q2_sensitivity),
      q3_jaw_pain: convertToBoolean(q3_jaw_pain),
      q4_inflammation: convertToBoolean(q4_inflammation),
      q5_prosthesis_problem: convertToBoolean(q5_prosthesis_problem),
      q5_prosthesis_details,
      q6_medication: convertToBoolean(q6_medication),
      q6_medication_details,
      q7_chronic_disease: convertToBoolean(q7_chronic_disease),
      q7_disease_details,
      q8_allergies: convertToBoolean(q8_allergies),
      q8_allergy_details,
      q9_gastrointestinal: convertToBoolean(q9_gastrointestinal),
      q9_gastrointestinal_details,
      q10_smoking: convertToBoolean(q10_smoking),
      q10_smoking_amount,
      q11_alcohol: convertToBoolean(q11_alcohol),
      q11_alcohol_details,
      q12_pregnancy_menopause: convertToBoolean(q12_pregnancy_menopause),
      q12_pregnancy_details,
      q13_family_autoimmune: convertToBoolean(q13_family_autoimmune),
      q13_autoimmune_details,
      q14_cardiovascular: convertToBoolean(q14_cardiovascular),
      q14_cardiovascular_details,
      q15_immune_system: convertToBoolean(q15_immune_system),
      q15_immune_details,
      status: 'completed' // Direkt tamamlanmış olarak kaydet
    };

    // Anamnezi kaydet
    const result = await anamnesisModel.createAnamnesis(anamnesisData, patient.tenant_id);

    // AI ile anamnez yorumlama
    const aiAnalysis = await aiService.analyzeAnamnesis(anamnesisData);

    // AI yorumunu kaydet
    await anamnesisModel.updateAnamnesisAIAnalysis(result.anamnesisId, aiAnalysis);

    // Hastaya bildirim gönder
    try {
      if (patient.email) {
        await emailService.sendEmail(
          patient.email,
          'Anamnez Formunuz Alındı',
          await getAnamnesisConfirmationEmail(
            patient.first_name,
            patient.tenant_id
          )
        );
      }
      
      if (patient.phone_number) {
        const messageId = generateMessageId();
        const smsMessage = `${messageId} ${patient.first_name}, anamnez formunuz başarıyla kaydedildi. Kliniğimize hoş geldiniz!`;
        await sendSMS(patient.phone_number, smsMessage);
      }
    } catch (notifError) {
      console.error('❌ Hasta bildirimi gönderme hatası:', notifError);
    }

    // Log kaydı
    await logService.logActivity({
      tenant_id: patient.tenant_id,
      user_id: null,
      action_type: 'submit_anamnesis',
      action_details: {
        patient_name: `${patient.first_name} ${patient.last_name}`,
        anamnesis_id: result.anamnesisId
      },
      target_id: result.anamnesisId,
      target_type: 'anamnesis',
      ip_address: req.ip || req.connection.remoteAddress,
      user_agent: req.headers['user-agent']
    });

    res.status(201).json({
      success: true,
      message: 'Anamnez formu başarıyla kaydedildi',
      data: {
        anamnesisId: result.anamnesisId,
        aiAnalysis
      }
    });

  } catch (error) {
    console.error('❌ Anamnez formu oluşturma hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Anamnez formu kaydedilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Hastanın anamnez formunu getir
const getPatientAnamnesis = async (req, res) => {
  try {
    const { patient_id } = req.params;
    const tenantId = req.tenantId;

    const anamnesis = await anamnesisModel.getAnamnesisbyPatientId(patient_id, tenantId);

    res.status(200).json({
      success: true,
      data: anamnesis
    });

  } catch (error) {
    console.error('Anamnez getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Anamnez getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Anamnez formu linki gönder (SMS/Email)
const sendAnamnesisLink = async (req, res) => {
  try {
    const { patient_id, method } = req.body;
    const tenantId = req.tenantId;

    const patient = await anamnesisModel.getPatientById(patient_id);
    
    if (!patient || patient.tenant_id !== tenantId) {
      return res.status(404).json({
        success: false,
        message: 'Hasta bulunamadı'
      });
    }

    const anamnesisLink = `${process.env.FRONTEND_URL}/anamnesis-form/${patient_id}`;
    const qrCode = await anamnesisModel.generateQRCode(anamnesisLink);

    let smsResult = null;
    let emailResult = null;

    // SMS gönder
    if (method === 'sms' || method === 'both') {
      if (patient.phone_number) {
        const messageId = generateMessageId();
        const smsMessage = `${messageId} Merhaba ${patient.first_name}, Anamnez formunuzu doldurmak için: ${anamnesisLink}`;
        
        smsResult = await sendSMS(patient.phone_number, smsMessage);
      }
    }

    // Email gönder
    if (method === 'email' || method === 'both') {
      if (patient.email) {
        emailResult = await emailService.sendEmail(
          patient.email,
          'Anamnez Formunuzu Doldurun',
          await getAnamnesisFormEmail(
            patient.first_name, 
            anamnesisLink,
            patient.tenant_id
          )
        );
      }
    }

    res.status(200).json({
      success: true,
      message: 'Anamnez formu linki gönderildi',
      data: {
        link: anamnesisLink,
        qrCode,
        sms: smsResult,
        email: emailResult
      }
    });

  } catch (error) {
    console.error('Anamnez linki gönderme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Anamnez linki gönderilirken bir hata oluştu',
      error: error.message
    });
  }
};

const getMinimalStyles = () => {
  return `
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #ffffff; padding: 0; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 40px auto; background: #ffffff; }
    .header { padding: 30px 0; border-bottom: 1px solid #e5e5e5; margin-bottom: 30px; }
    .logo { font-size: 20px; font-weight: 600; color: #000; text-align: center; }
    .content { padding: 0 20px; }
    h1 { font-size: 22px; font-weight: 600; color: #000; margin-bottom: 20px; }
    p { font-size: 15px; color: #666; margin-bottom: 16px; line-height: 1.6; }
    .button { display: inline-block; background: #000; color: #fff !important; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-size: 15px; margin: 24px 0; font-weight: 500; }
    .success-box { padding: 16px; border-left: 3px solid #27ae60; background: #f0f9f4; margin: 24px 0; font-size: 14px; color: #27ae60; }
    .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #e5e5e5; text-align: center; color: #999; font-size: 13px; }
  `;
};

// Anamnez formu email template'i
const getAnamnesisFormEmail = async (firstName, link, tenantId) => {
  const clinicName = await emailService.getClinicName(tenantId);
  
  return `
    <!DOCTYPE html>
    <html lang="tr">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Anamnez Formu</title>
      <style>${getMinimalStyles()}</style>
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
          
          <p style="font-size: 14px; color: #999; margin-top: 20px;">
            Form doldurmak yaklaşık 5-10 dakika sürmektedir.
          </p>
        </div>
        
        <div class="footer">
          <p>&copy; ${new Date().getFullYear()} ${clinicName}</p>
        </div>
      </div>
    </body>
    </html>
  `;
};

// Hastaya onay email template'i
const getAnamnesisConfirmationEmail = async (firstName, tenantId) => {
  const clinicName = await emailService.getClinicName(tenantId);
  
  return `
    <!DOCTYPE html>
    <html lang="tr">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Anamnez Formu Alındı</title>
      <style>${getMinimalStyles()}</style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <div class="logo">${clinicName}</div>
        </div>
        
        <div class="content">
          <h1>Formunuz başarıyla alındı</h1>
          
          <p>Merhaba ${firstName},</p>
          
          <p>Anamnez formunuz başarıyla kaydedildi. Randevunuza bekleriz.</p>
          
          <div class="success-box">
            ✓ Formunuz başarıyla kaydedildi
          </div>
        </div>
        
        <div class="footer">
          <p>&copy; ${new Date().getFullYear()} ${clinicName}</p>
        </div>
      </div>
    </body>
    </html>
  `;
};

// Türkçe karakter temizleyici - Geliştirilmiş versiyon
const cleanTurkishText = (text) => {
  if (!text) return '';
  return String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'I')
    .replace(/ş/g, 's')
    .replace(/Ş/g, 'S')
    .replace(/ğ/g, 'g')
    .replace(/Ğ/g, 'G')
    .replace(/ü/g, 'u')
    .replace(/Ü/g, 'U')
    .replace(/ö/g, 'o')
    .replace(/Ö/g, 'O')
    .replace(/ç/g, 'c')
    .replace(/Ç/g, 'C')
    .replace(/[^\x00-\x7F]/g, '');
};

const getRiskLabel = (level) => {
  switch (level?.toLowerCase()) {
    case 'high': return 'Yuksek Risk';
    case 'medium': return 'Orta Risk';
    case 'low': return 'Dusuk Risk';
    default: return 'Belirsiz';
  }
};

const generateAnamnesisPDF = async (req, res) => {
  try {
    const { id } = req.params;
    const tenantId = req.tenantId;

    const anamnesis = await anamnesisModel.getAnamnesisById(id, tenantId);
    
    if (!anamnesis) {
      return res.status(404).json({
        success: false,
        message: 'Anamnez formu bulunamadı'
      });
    }

    // Tüm verileri önceden temizle
    const cleanData = {
      tenant_name: cleanTurkishText(anamnesis.tenant_name || 'Dis Klinigi'),
      name: cleanTurkishText(anamnesis.name),
      gender: cleanTurkishText(anamnesis.gender),
      general_complaint: cleanTurkishText(anamnesis.general_complaint || 'Belirtilmemis'),
      ai_summary: cleanTurkishText(anamnesis.ai_summary),
      ai_important_notes: cleanTurkishText(anamnesis.ai_important_notes),
      clinic_phone: anamnesis.clinic_phone || '',
      q5_prosthesis_details: cleanTurkishText(anamnesis.q5_prosthesis_details),
      q6_medication_details: cleanTurkishText(anamnesis.q6_medication_details),
      q7_disease_details: cleanTurkishText(anamnesis.q7_disease_details),
      q8_allergy_details: cleanTurkishText(anamnesis.q8_allergy_details),
      q14_cardiovascular_details: cleanTurkishText(anamnesis.q14_cardiovascular_details),
      q15_immune_details: cleanTurkishText(anamnesis.q15_immune_details)
    };

    const doc = new PDFDocument({ 
      size: 'A4',
      margins: { top: 50, bottom: 50, left: 50, right: 50 }
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=anamnez_${cleanData.name}_${Date.now()}.pdf`);

    doc.pipe(res);

    const regularFont = 'Helvetica';
    const boldFont = 'Helvetica-Bold';

    // Başlık
    doc.font(boldFont)
       .fontSize(20)
       .text(cleanData.tenant_name, { align: 'center' })
       .moveDown(0.5);

    doc.fontSize(16)
       .text('ANAMNEZ FORMU', { align: 'center' })
       .moveDown(1);

    // Tarihi manuel olarak formatla
    const date = new Date(anamnesis.created_at);
    const day = date.getDate().toString().padStart(2, '0');
    const month = date.getMonth() + 1;
    const year = date.getFullYear();
    const hour = date.getHours().toString().padStart(2, '0');
    const minute = date.getMinutes().toString().padStart(2, '0');
    
    const monthNames = ['Ocak', 'Subat', 'Mart', 'Nisan', 'Mayis', 'Haziran', 
                        'Temmuz', 'Agustos', 'Eylul', 'Ekim', 'Kasim', 'Aralik'];
    
    const formattedDate = `${day} ${monthNames[month - 1]} ${year} ${hour}:${minute}`;

    doc.font(regularFont)
       .fontSize(10)
       .text(`Tarih: ${formattedDate}`, { align: 'right' })
       .moveDown(1);

    doc.moveTo(50, doc.y)
       .lineTo(545, doc.y)
       .stroke()
       .moveDown(1);

    // Kişisel Bilgiler
    doc.font(boldFont)
       .fontSize(14)
       .text('KISISEL BILGILER')
       .moveDown(0.5);

    doc.font(regularFont)
       .fontSize(11);

    const personalInfo = [
      ['Ad Soyad', cleanData.name],
      ['Yas', anamnesis.age],
      ['Cinsiyet', cleanData.gender],
      ['Genel Sikayet', cleanData.general_complaint]
    ];

    personalInfo.forEach(([label, value]) => {
      doc.font(boldFont).text(`${label}: `, { continued: true })
         .font(regularFont).text(value)
         .moveDown(0.3);
    });

    doc.moveDown(0.5);

    // AI Analizi
    if (anamnesis.ai_summary) {
      doc.moveTo(50, doc.y)
         .lineTo(545, doc.y)
         .stroke()
         .moveDown(0.5);

      doc.font(boldFont)
         .fontSize(14)
         .text('AI ANALIZ OZETI')
         .moveDown(0.5);

      doc.font(regularFont)
         .fontSize(11)
         .text(cleanData.ai_summary, { align: 'justify' })
         .moveDown(0.3);

      if (anamnesis.ai_risk_level) {
        doc.font(boldFont).text('Risk Seviyesi: ', { continued: true })
           .font(regularFont).text(getRiskLabel(anamnesis.ai_risk_level))
           .moveDown(0.3);
      }

      if (anamnesis.ai_important_notes) {
        doc.font(boldFont)
           .fillColor('red')
           .text('ONEMLI: ', { continued: true })
           .font(regularFont)
           .text(cleanData.ai_important_notes)
           .fillColor('black')
           .moveDown(0.5);
      }
    }

    doc.moveDown(0.5);

    // Sağlık Durumu
    doc.moveTo(50, doc.y)
       .lineTo(545, doc.y)
       .stroke()
       .moveDown(0.5);

    doc.font(boldFont)
       .fontSize(14)
       .text('SAGLIK DURUMU')
       .moveDown(0.5);

    doc.font(regularFont)
       .fontSize(11);

    const healthItems = [
      [anamnesis.q1_pain, 'Agri, hassasiyet veya sislik var'],
      [anamnesis.q2_sensitivity, 'Tatli, eksi, sicak-soguk hassasiyeti'],
      [anamnesis.q3_jaw_pain, 'Cene veya eklem problemi'],
      [anamnesis.q4_inflammation, 'Iltihaplanma belirtisi']
    ];

    healthItems.forEach(([condition, text]) => {
      if (condition) {
        doc.text(`✓ ${text}`)
           .moveDown(0.2);
      }
    });

    doc.moveDown(0.5);

    // Medikal Bilgiler
    doc.moveTo(50, doc.y)
       .lineTo(545, doc.y)
       .stroke()
       .moveDown(0.5);

    doc.font(boldFont)
       .fontSize(14)
       .text('MEDIKAL BILGILER')
       .moveDown(0.5);

    doc.font(regularFont)
       .fontSize(11);

    const medicalInfo = [
      [anamnesis.q5_prosthesis_problem, 'Protez Sorunu', cleanData.q5_prosthesis_details],
      [anamnesis.q6_medication, 'Ilac Kullanimi', cleanData.q6_medication_details],
      [anamnesis.q7_chronic_disease, 'Kronik Hastalik', cleanData.q7_disease_details],
      [anamnesis.q8_allergies, 'Alerji', cleanData.q8_allergy_details],
      [anamnesis.q9_gastrointestinal, 'Mide-Bagirsak Problemi', null],
      [anamnesis.q10_smoking, 'Sigara Kullanimi', anamnesis.q10_smoking_amount ? `${anamnesis.q10_smoking_amount} adet/gun` : null],
      [anamnesis.q11_alcohol, 'Alkol Kullanimi', null],
      [anamnesis.q12_pregnancy_menopause, 'Hamilelik/Menopoz', null],
      [anamnesis.q13_family_autoimmune, 'Ailede Otoimmun Hastalik', null],
      [anamnesis.q14_cardiovascular, 'Kardiyovaskuler Durum', cleanData.q14_cardiovascular_details],
      [anamnesis.q15_immune_system, 'Bagisiklik Sistemi', cleanData.q15_immune_details]
    ];

    medicalInfo.forEach(([condition, label, details]) => {
      if (condition) {
        doc.font(boldFont).text(`${label}: `, { continued: true });
        if (details) {
          doc.font(regularFont).text(details);
        } else {
          doc.font(regularFont).text('Var');
        }
        doc.moveDown(0.3);
      }
    });

    // Alt bilgi
    doc.moveDown(2);
    doc.fontSize(9)
       .fillColor('gray')
       .text('Bu belge elektronik olarak olusturulmustur.', { align: 'center' })
       .text(`${cleanData.tenant_name} - ${cleanData.clinic_phone}`, { align: 'center' });

    doc.end();

  } catch (error) {
    console.error('PDF oluşturma hatası:', error);
    
    if (res.headersSent) {
      console.error('Response headers zaten gönderilmiş, error gönderilemedi');
      return;
    }
    
    res.status(500).json({
      success: false,
      message: 'PDF oluşturulurken bir hata oluştu',
      error: error.message
    });
  }
};

module.exports = {
  createAnamnesisForm,
  getPatientAnamnesis,
  sendAnamnesisLink,
  getRiskLabel,
  generateAnamnesisPDF
};