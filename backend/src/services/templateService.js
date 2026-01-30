const db = require('../config/db');

/**
 * Şablondaki placeholder'ları gerçek değerlerle değiştir
 */
const replacePlaceholders = (template, data) => {
  let content = template;
  
  Object.keys(data).forEach(key => {
    const placeholder = `{${key}}`;
    const value = data[key] || '';
    content = content.replace(new RegExp(placeholder, 'g'), value);
  });
  
  return content;
};

/**
 * Kategori ve türe göre aktif şablonu getir
 */
const getTemplateByCategory = async (tenantId, category, type = 'email') => {
  const query = `
    SELECT * FROM notification_templates
    WHERE tenant_id = $1 
      AND category = $2 
      AND type = $3
      AND is_active = true
    ORDER BY created_at DESC
    LIMIT 1
  `;
  
  const result = await db.query(query, [tenantId, category, type]);
  return result.rows[0] || null;
};

/**
 * HTML wrapper - Email içeriğini profesyonel HTML template'e sarar
 */
const wrapInHtmlTemplate = (content, title, clinicName = 'HistorAI Clinic') => {
  const formattedContent = content
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br>');
  
  return `
    <!DOCTYPE html>
    <html lang="tr">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${title}</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
          background-color: #f5f5f5;
          padding: 20px;
          line-height: 1.6;
        }
        .container {
          max-width: 600px;
          margin: 0 auto;
          background-color: #ffffff;
          border-radius: 8px;
          overflow: hidden;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
        }
        .header {
          background: linear-gradient(135deg, #2c3e50 0%, #3498db 100%);
          padding: 30px;
          text-align: center;
          color: white;
        }
        .header h1 {
          font-size: 24px;
          font-weight: 600;
          margin: 0;
        }
        .content {
          padding: 40px 30px;
          color: #333;
        }
        .content p {
          margin-bottom: 15px;
          font-size: 15px;
          color: #555;
        }
        .content strong {
          font-weight: 600;
          color: #2c3e50;
        }
        .footer {
          padding: 20px 30px;
          background-color: #f8f9fa;
          text-align: center;
          border-top: 1px solid #e9ecef;
        }
        .footer p {
          font-size: 12px;
          color: #999;
          margin: 5px 0;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>${clinicName}</h1>
        </div>
        <div class="content">
          <div style="font-size: 16px; line-height: 1.8; color: #34495e;">
            ${formattedContent}
          </div>
        </div>
        <div class="footer">
          <p>© ${new Date().getFullYear()} ${clinicName}</p>
          <p>Bu mail otomatik olarak gönderilmiştir.</p>
        </div>
      </div>
    </body>
    </html>
  `;
};

/**
 * Randevu hatırlatma için email/sms içeriği oluştur
 */
const generateAppointmentReminder = async (tenantId, appointmentData, type = 'email') => {
  const template = await getTemplateByCategory(tenantId, 'appointment', type);
  
  if (!template) {
    throw new Error('Randevu hatırlatma şablonu bulunamadı. Lütfen bir şablon oluşturun.');
  }
  
  const clinicName = appointmentData.clinic_name || 'HistorAI Clinic';
  
  const placeholders = {
    patient_name: `${appointmentData.first_name} ${appointmentData.last_name}`,
    first_name: appointmentData.first_name,
    appointment_date: new Date(appointmentData.appointment_date).toLocaleDateString('tr-TR', {
      day: '2-digit', month: 'long', year: 'numeric'
    }),
    appointment_time: new Date(appointmentData.appointment_date).toLocaleTimeString('tr-TR', {
      hour: '2-digit', minute: '2-digit'
    }),
    doctor_name: appointmentData.doctor_name || 'Doktorunuz',
    clinic_name: clinicName
  };
  
  const replacedContent = replacePlaceholders(template.content, placeholders);
  
  return {
    subject: replacePlaceholders(template.subject || 'Randevu Hatırlatma', placeholders),
    content: type === 'email' 
      ? wrapInHtmlTemplate(
          replacedContent, 
          template.subject || 'Randevu Hatırlatma',
          clinicName
        )
      : replacedContent
  };
};

/**
 * Kaçırılan randevu bildirimi için içerik oluştur
 */
const generateMissedAppointment = async (tenantId, appointmentData, type = 'email') => {
  const template = await getTemplateByCategory(tenantId, 'missed', type);
  
  if (!template) {
    throw new Error('Kaçırılan randevu şablonu bulunamadı. Lütfen bir şablon oluşturun.');
  }
  
  const clinicName = appointmentData.clinic_name || 'HistorAI Clinic';
  
  const placeholders = {
    patient_name: `${appointmentData.first_name} ${appointmentData.last_name}`,
    first_name: appointmentData.first_name,
    doctor_name: appointmentData.doctor_name,
    appointment_date: new Date(appointmentData.appointment_date).toLocaleDateString('tr-TR'),
    appointment_time: new Date(appointmentData.appointment_date).toLocaleTimeString('tr-TR', {
      hour: '2-digit', minute: '2-digit'
    }),
    clinic_name: clinicName
  };
  
  const replacedContent = replacePlaceholders(template.content, placeholders);
  
  return {
    subject: replacePlaceholders(template.subject || 'Kaçırılan Randevu', placeholders),
    content: type === 'email'
      ? wrapInHtmlTemplate(
          replacedContent, 
          template.subject || 'Kaçırılan Randevu',
          clinicName
        )
      : replacedContent
  };
};

/**
 * Doğum günü kutlaması için içerik oluştur
 */
const generateBirthdayGreeting = async (tenantId, patientData, type = 'email') => {
  const template = await getTemplateByCategory(tenantId, 'birthday', type);
  
  if (!template) {
    throw new Error('Doğum günü şablonu bulunamadı. Lütfen bir şablon oluşturun.');
  }
  
  const clinicName = patientData.clinic_name || 'HistorAI Clinic';
  
  const placeholders = {
    patient_name: `${patientData.first_name} ${patientData.last_name}`,
    first_name: patientData.first_name,
    clinic_name: clinicName
  };
  
  const replacedContent = replacePlaceholders(template.content, placeholders);
  
  return {
    subject: replacePlaceholders(template.subject || '🎂 Doğum Gününüz Kutlu Olsun', placeholders),
    content: type === 'email'
      ? wrapInHtmlTemplate(
          replacedContent, 
          template.subject || 'Doğum Günü',
          clinicName
        )
      : replacedContent
  };
};

/**
 * Tedavi hatırlatma için email/sms içeriği oluştur
 */
const generateTreatmentReminder = async (tenantId, treatmentData, type = 'email') => {
  const template = await getTemplateByCategory(tenantId, 'treatment', type);
  
  if (!template) {
    throw new Error('Tedavi hatırlatma şablonu bulunamadı. Lütfen bir şablon oluşturun.');
  }
  
  const clinicName = treatmentData.clinic_name || 'HistorAI Clinic';
  
  const placeholders = {
    patient_name: `${treatmentData.first_name} ${treatmentData.last_name}`,
    first_name: treatmentData.first_name,
    treatment_type: treatmentData.treatment_type_name || 'Tedavi',
    treatment_date: treatmentData.treatment_date 
      ? new Date(treatmentData.treatment_date).toLocaleDateString('tr-TR', {
          day: '2-digit', month: 'long', year: 'numeric'
        })
      : 'Belirtilmemiş',
    control_date: treatmentData.control_date
      ? new Date(treatmentData.control_date).toLocaleDateString('tr-TR', {
          day: '2-digit', month: 'long', year: 'numeric'
        })
      : 'Belirtilmemiş',
    doctor_name: treatmentData.doctor_name || 'Doktorunuz',
    tooth_number: treatmentData.tooth_number || '-',
    clinic_name: clinicName
  };
  
  const replacedContent = replacePlaceholders(template.content, placeholders);
  
  return {
    subject: replacePlaceholders(template.subject || 'Tedavi Hatırlatma', placeholders),
    content: type === 'email' 
      ? wrapInHtmlTemplate(
          replacedContent, 
          template.subject || 'Tedavi Hatırlatma',
          clinicName
        )
      : replacedContent
  };
};

/**
 * Kampanya/duyuru için email/sms içeriği oluştur
 */
const generatePromotion = async (tenantId, patientData, promotionData, type = 'email') => {
  const template = await getTemplateByCategory(tenantId, 'promotion', type);
  
  if (!template) {
    throw new Error('Kampanya şablonu bulunamadı. Lütfen bir şablon oluşturun.');
  }
  
  const clinicName = patientData.clinic_name || promotionData.clinic_name || 'HistorAI Clinic';
  
  const placeholders = {
    patient_name: `${patientData.first_name} ${patientData.last_name}`,
    first_name: patientData.first_name,
    promotion_title: promotionData.title || 'Özel Kampanya',
    promotion_description: promotionData.description || '',
    discount_percentage: promotionData.discount_percentage || '0',
    valid_until: promotionData.valid_until 
      ? new Date(promotionData.valid_until).toLocaleDateString('tr-TR', {
          day: '2-digit', month: 'long', year: 'numeric'
        })
      : '',
    clinic_name: clinicName
  };
  
  const replacedContent = replacePlaceholders(template.content, placeholders);
  
  return {
    subject: replacePlaceholders(template.subject || 'Özel Kampanya', placeholders),
    content: type === 'email'
      ? wrapInHtmlTemplate(
          replacedContent, 
          template.subject || 'Kampanya',
          clinicName
        )
      : replacedContent
  };
};

module.exports = {
  replacePlaceholders,
  getTemplateByCategory,
  wrapInHtmlTemplate,
  generateAppointmentReminder,
  generateMissedAppointment,
  generateBirthdayGreeting,
  generateTreatmentReminder,
  generatePromotion
};