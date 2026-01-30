const { ROLES } = require('../config/permissions');

// ==========================================
// TEMEL MASKELEME FONKSİYONLARI
// ==========================================

// İsim maskeleme: Ali → A***i
const maskString = (str) => {
  if (!str || str.length <= 2) return '***';
  return str[0] + '***' + str[str.length - 1];
};

// Telefon maskeleme: 5551234567 → 5551***67
const maskPhone = (phone) => {
  if (!phone) return '***';
  const cleaned = phone.toString().replace(/\D/g, '');
  if (cleaned.length < 4) return '***';
  return cleaned.slice(0, 4) + '***' + cleaned.slice(-2);
};

// Email maskeleme: ali@example.com → a***@example.com
const maskEmail = (email) => {
  if (!email) return '***@***.***';
  const [user, domain] = email.split('@');
  if (!user || !domain) return '***@***.***';
  return user[0] + '***@' + domain;
};

// TCKN maskeleme: 12345678901 → *******8901
const maskTCKN = (tckn) => {
  if (!tckn) return '***********';
  const tcknStr = tckn.toString();
  if (tcknStr.length !== 11) return '***********';
  return '*******' + tcknStr.slice(-4);
};

// Tarih maskeleme: 2006-04-03T00:00:00.000Z → 2***
const maskDate = (date) => {
  if (!date) return null;
  
  try {
    const dateObj = new Date(date);
    const year = dateObj.getFullYear();
    
    if (isNaN(year)) return null;
    
    return year.toString()[0] + '***'; // 2006 → 2***
  } catch (error) {
    return null;
  }
};

// Protokol maskeleme: P-12345 → P-1***
const maskProtocol = (protocol) => {
  if (!protocol) return 'P-****';
  const parts = protocol.split('-');
  if (parts.length === 2) {
    return parts[0] + '-' + parts[1][0] + '***';
  }
  return maskString(protocol);
};

// ==========================================
// LOG İÇİN HASTA BİLGİSİ MASKELEME
// ==========================================

/**
 * Log kayıtları için hasta bilgilerini role göre maskeleme
 * @param {Object} patient - Hasta nesnesi (first_name, last_name, identity_number içermeli)
 * @param {String} role - Kullanıcı rolü
 * @returns {Object} - { patient_name, identity_number }
 */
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

// ==========================================
// VERİ MASKELEME FONKSİYONLARI
// ==========================================

/**
 * HASTA VERİSİ MASKELEME
 * - SUPER_ADMIN, CLINIC_ADMIN, DOCTOR, MASTER_ADMIN, ASSISTANT: Tam erişim
 * - OPTIVA_SUPPORT: Maskeli kişisel bilgiler, tıbbi detaylar gizli
 */
const maskPatientData = (patient, userRole) => {
  if (!patient) return null;

  const fullAccessRoles = [
    ROLES.SUPER_ADMIN, 
    ROLES.CLINIC_ADMIN, 
    ROLES.DOCTOR, 
    ROLES.MASTER_ADMIN
  ];

  // Tam erişim (sadece tıbbi yetkili roller)
  if (fullAccessRoles.includes(userRole)) return patient;

  // ✅ ASSISTANT - Temel bilgiler görür, TIBBİ DETAYLAR GİZLİ
  if (userRole === ROLES.ASSISTANT) {
    return {
      id: patient.id,
      first_name: patient.first_name,
      last_name: patient.last_name,
      phone_number: patient.phone_number,
      email: patient.email,
      identity_number: patient.identity_number,
      
      birth_date: patient.birth_date,
      birth_place: patient.birth_place,
      protocol_number: patient.protocol_number,
      nationality: patient.nationality,
      gender: patient.gender,
      
      // ❌ Tıbbi bilgiler gizli
      blood_type: '*** (Sadece doktor görebilir)',
      
      profession: patient.profession,
      reference: patient.reference,
      insurance_provider: patient.insurance_provider,
      insurance_number: patient.insurance_number,
      title: patient.title,
      how_found: patient.how_found,
      referred_by_patient_id: patient.referred_by_patient_id,
      
      // Boy/kilo gibi ölçümler görülebilir (randevu için)
      height: patient.height,
      weight: patient.weight,
      
      patient_type: patient.patient_type,
      health_type: patient.health_type,
      sms_permission: patient.sms_permission,
      discount_percentage: patient.discount_percentage,
      patient_group: patient.patient_group,
      face_shape: patient.face_shape,
      
      created_at: patient.created_at,
      updated_at: patient.updated_at,
      tenant_id: patient.tenant_id,
      doctor_id: patient.doctor_id,
      
      important_note: patient.important_note, // Önemli notlar görülebilir (alerjiler vs)
      
      // ❌ ANAMNEZ (Tıbbi Geçmiş) GİZLİ
      anamnesis: patient.anamnesis ? {
        id: patient.anamnesis.id,
        patient_id: patient.anamnesis.patient_id,
        current_treatment: '*** (Sadece doktor görebilir)',
        current_medication: '*** (Sadece doktor görebilir)',
        has_disease: '*** (Sadece doktor görebilir)',
        disease_details: '*** (Sadece doktor görebilir)',
        radiotherapy: '*** (Sadece doktor görebilir)',
        bleeding_problem: '*** (Sadece doktor görebilir)',
        drug_allergy: '*** (Sadece doktor görebilir)',
        allergy_details: '*** (Sadece doktor görebilir)',
        other_medical_issues: '*** (Sadece doktor görebilir)',
        pregnancy_info: '*** (Sadece doktor görebilir)',
        bad_habits: '*** (Sadece doktor görebilir)',
        last_dental_visit: patient.anamnesis.last_dental_visit,
        previous_dentist: '*** (Sadece doktor görebilir)',
        dental_complaint: '*** (Sadece doktor görebilir)',
        previoustreatments: '*** (Sadece doktor görebilir)',
        created_at: patient.anamnesis.created_at,
        updated_at: patient.anamnesis.updated_at
      } : null,      

      // İletişim bilgileri tam erişim (randevu/bilgilendirme için gerekli)
      contact_info: patient.contact_info ? {
        id: patient.contact_info.id,
        patient_id: patient.contact_info.patient_id,
        secondary_phone: patient.contact_info.secondary_phone,
        work_phone: patient.contact_info.work_phone,
        home_phone: patient.contact_info.home_phone,
        fax: patient.contact_info.fax,
        email: patient.contact_info.email,
        home_address: patient.contact_info.home_address,
        city: patient.contact_info.city,
        district: patient.contact_info.district,
        neighborhood: patient.contact_info.neighborhood,
        work_address: patient.contact_info.work_address,
        created_at: patient.contact_info.created_at,
        updated_at: patient.contact_info.updated_at
      } : patient.contact_info,

      // Acil durum kişisi tam erişim
      emergency_contact: patient.emergency_contact
    };
  }

  // Support ekibi - Maskeli veri
  if (userRole === ROLES.OPTIVA_SUPPORT) {
    return {
      id: patient.id,
      first_name: maskString(patient.first_name),
      last_name: maskString(patient.last_name),
      phone_number: maskPhone(patient.phone_number),
      email: maskEmail(patient.email),
      identity_number: patient.identity_number ? maskTCKN(patient.identity_number) : null,
      
      birth_date: patient.birth_date ? maskDate(patient.birth_date) : null,
      birth_place: '***',
      protocol_number: patient.protocol_number ? maskProtocol(patient.protocol_number) : 'P-****',
      nationality: patient.nationality ? maskString(patient.nationality) : '***',
      gender: patient.gender ? maskString(patient.gender) : '***',
      blood_type: '***',
      profession: patient.profession ? maskString(patient.profession) : '***',
      reference: patient.reference ? maskString(patient.reference) : '***',
      insurance_provider: patient.insurance_provider ? maskString(patient.insurance_provider) : '***',
      insurance_number: patient.insurance_number ? maskString(patient.insurance_number) : '***',
      
      patient_type: patient.patient_type,
      health_type: patient.health_type,
      created_at: patient.created_at,
      updated_at: patient.updated_at,
      important_note: '***',
      
      anamnesis: patient.anamnesis ? {
        id: patient.anamnesis.id,
        patient_id: patient.anamnesis.patient_id,
        current_treatment: '***',
        current_medication: '***',
        has_disease: '***',
        disease_details: '***',
        radiotherapy: '***',
        bleeding_problem: '***',
        drug_allergy: '***',
        allergy_details: '***',
        other_medical_issues: '***',
        pregnancy_info: '***',
        bad_habits: '***',
        last_dental_visit: patient.anamnesis.last_dental_visit,
        previous_dentist: '***',
        dental_complaint: '***',
        previoustreatments: '***',
        created_at: patient.anamnesis.created_at,
        updated_at: patient.anamnesis.updated_at
      } : null,      

      contact_info: patient.contact_info ? {
        id: patient.contact_info.id,
        patient_id: patient.contact_info.patient_id,
        secondary_phone: maskPhone(patient.contact_info.secondary_phone),
        work_phone: maskPhone(patient.contact_info.work_phone),
        home_phone: maskPhone(patient.contact_info.home_phone),
        fax: '***',
        email: maskEmail(patient.contact_info.email),
        home_address: '***',
        city: patient.contact_info.city || '***',
        district: '***',
        neighborhood: '***',
        work_address: '***'
      } : null,

      emergency_contact: patient.emergency_contact ? {
        id: patient.emergency_contact.id,
        patient_id: patient.emergency_contact.patient_id,
        first_name: maskString(patient.emergency_contact.first_name),
        last_name: maskString(patient.emergency_contact.last_name),
        phone_number: maskPhone(patient.emergency_contact.phone_number),
        relationship: patient.emergency_contact.relationship || '***'
      } : null
    };
  }

  // Yetkisiz erişim
  return { 
    id: patient.id, 
    message: 'Bu veriye erişim yetkiniz bulunmuyor' 
  };
};

/**
 * RANDEVU VERİSİ MASKELEME
 * - SUPER_ADMIN, CLINIC_ADMIN, DOCTOR, ASSISTANT, MASTER_ADMIN: Tam erişim
 * - OPTIVA_SUPPORT: Maskeli hasta/doktor bilgileri, tıbbi notlar gizli
 */
const maskAppointmentData = (appointment, userRole) => {
  if (!appointment) return null;

  const fullAccessRoles = [
    ROLES.SUPER_ADMIN, 
    ROLES.CLINIC_ADMIN, 
    ROLES.DOCTOR, 
    ROLES.ASSISTANT,
    ROLES.MASTER_ADMIN
  ];
  
  // Tam erişim
  if (fullAccessRoles.includes(userRole)) {
    return appointment;
  }

  // Support ekibi - Hasta bilgileri maskelenmiş
  if (userRole === ROLES.OPTIVA_SUPPORT) {
    return {
      id: appointment.id,
      appointment_date: appointment.appointment_date,
      appointment_type: appointment.appointment_type,
      duration: appointment.duration,
      status: appointment.status,
      
      // Hasta bilgileri maskelenmiş
      patient_id: appointment.patient_id,
      patient_first_name: appointment.patient_first_name ? maskString(appointment.patient_first_name) : '***',
      patient_last_name: appointment.patient_last_name ? maskString(appointment.patient_last_name) : '***',
      patient_phone: appointment.patient_phone ? maskPhone(appointment.patient_phone) : '***',
      
      // Doktor bilgileri maskelenmiş
      doctor_id: appointment.doctor_id,
      doctor_first_name: appointment.doctor_first_name ? maskString(appointment.doctor_first_name) : '***',
      doctor_last_name: appointment.doctor_last_name ? maskString(appointment.doctor_last_name) : '***',
      
      // Hassas bilgiler gizli
      notes: '***',
      patient_condition: '***',
      tooth_number: '***',
      tooth_count: appointment.tooth_count,
      
      created_at: appointment.created_at,
      updated_at: appointment.updated_at
    };
  }

  return { 
    id: appointment.id, 
    message: 'Bu veriye erişim yetkiniz bulunmuyor' 
  };
};

/**
 * TEDAVİ VERİSİ MASKELEME
 * - SUPER_ADMIN, CLINIC_ADMIN, DOCTOR, MASTER_ADMIN: Tam erişim
 * - ASSISTANT: Temel tedavi bilgileri görür, klinik notlar/tanı/reçete GİZLİ
 * - OPTIVA_SUPPORT: Maskeli hasta bilgileri, klinik notlar gizli
 */
const maskTreatmentData = (treatment, userRole) => {
  if (!treatment) return null;

  const fullAccessRoles = [
    ROLES.SUPER_ADMIN, 
    ROLES.CLINIC_ADMIN, 
    ROLES.DOCTOR, 
    ROLES.MASTER_ADMIN
  ];
  
  // Tam erişim
  if (fullAccessRoles.includes(userRole)) {
    return treatment;
  }

  // ✅ ASSISTANT - Temel bilgiler görür, TIBBİ DETAYLAR GİZLİ
  if (userRole === ROLES.ASSISTANT) {
    return {
      id: treatment.id,
      patient_id: treatment.patient_id,
      patient_first_name: treatment.patient_first_name,
      patient_last_name: treatment.patient_last_name,
      patient_identity_number: treatment.patient_identity_number,
      doctor_id: treatment.doctor_id,
      doctor_first_name: treatment.doctor_first_name,
      doctor_last_name: treatment.doctor_last_name,
      treatment_type_id: treatment.treatment_type_id,
      treatment_type_name: treatment.treatment_type_name || treatment.treatment_name,
      description: treatment.description, // Genel açıklama OK
      tooth_number: treatment.tooth_number,
      tooth_count: treatment.tooth_count,
      treatment_date: treatment.treatment_date,
      control_date: treatment.control_date,
      status: treatment.status,
      price: treatment.price,
      created_at: treatment.created_at,
      updated_at: treatment.updated_at,
      tenant_id: treatment.tenant_id,
      
      // ❌ Klinik detaylar gizli
      notes: '*** (Sadece doktor görebilir)',
      clinical_notes: '*** (Sadece doktor görebilir)',
      diagnosis: '*** (Sadece doktor görebilir)',
      prescription: '*** (Sadece doktor görebilir)',
      complications: '*** (Sadece doktor görebilir)',
      anamnesis: '*** (Sadece doktor görebilir)'
    };
  }

  // Support - Hasta bilgileri maskeli + tıbbi notlar gizli
  if (userRole === ROLES.OPTIVA_SUPPORT) {
    return {
      id: treatment.id,
      patient_id: treatment.patient_id,
      patient_first_name: treatment.patient_first_name ? maskString(treatment.patient_first_name) : '***',
      patient_last_name: treatment.patient_last_name ? maskString(treatment.patient_last_name) : '***',
      doctor_id: treatment.doctor_id,
      doctor_first_name: treatment.doctor_first_name ? maskString(treatment.doctor_first_name) : '***',
      doctor_last_name: treatment.doctor_last_name ? maskString(treatment.doctor_last_name) : '***',
      treatment_type_id: treatment.treatment_type_id,
      treatment_name: treatment.treatment_type_name || treatment.treatment_name,
      description: treatment.description,
      treatment_date: treatment.treatment_date,
      status: treatment.status,
      price: treatment.price,
      created_at: treatment.created_at,
      updated_at: treatment.updated_at,
      clinical_notes: '*** (Sadece doktor görebilir)',
      diagnosis: '*** (Sadece doktor görebilir)',
      prescription: '*** (Sadece doktor görebilir)',
      complications: '*** (Sadece doktor görebilir)',
      anamnesis: '*** (Sadece doktor görebilir)',
    };
  }

  return { 
    id: treatment.id, 
    message: 'Bu veriye erişim yetkiniz bulunmuyor' 
  };
};

/**
 * LABORATUVAR VERİSİ MASKELEME
 * - SUPER_ADMIN, CLINIC_ADMIN, DOCTOR, MASTER_ADMIN, ASSISTANT: Tam erişim
 * - OPTIVA_SUPPORT: Maskeli hasta/doktor, test sonuçları gizli
 */
const maskLaboratoryData = (laboratory, userRole) => {
  if (!laboratory) return null;

  const fullAccessRoles = [
    ROLES.SUPER_ADMIN, 
    ROLES.CLINIC_ADMIN, 
    ROLES.DOCTOR, 
    ROLES.MASTER_ADMIN, 
    ROLES.ASSISTANT 
  ];
  
  // Tam erişim
  if (fullAccessRoles.includes(userRole)) {
    return laboratory;
  }

  // Support - Hasta ve doktor bilgileri maskeli
  if (userRole === ROLES.OPTIVA_SUPPORT) {
    return {
      id: laboratory.id,
      patient_id: laboratory.patient_id,
      patient_name: laboratory.patient_name ? maskString(laboratory.patient_name) : '***',
      patient_tc: laboratory.patient_tc ? maskTCKN(laboratory.patient_tc) : '***********',
      doctor_id: laboratory.doctor_id,
      doctor_name: laboratory.doctor_name ? maskString(laboratory.doctor_name) : '***',
      request_date: laboratory.request_date,
      status: laboratory.status,
      test_count: laboratory.test_count,
      completed_count: laboratory.completed_count,
      created_at: laboratory.created_at,
      updated_at: laboratory.updated_at,
      notes: '*** (Sadece doktor görebilir)',
      clinical_interpretation: '*** (Sadece doktor görebilir)',
      diagnosis: '*** (Sadece doktor görebilir)',
      test_results: '*** (Sadece doktor görebilir)'
    };
  }

  return { 
    id: laboratory.id, 
    message: 'Bu veriye erişim yetkiniz bulunmuyor' 
  };
};

/**
 * FİNANS VERİSİ MASKELEME
 * - SUPER_ADMIN, CLINIC_ADMIN, DOCTOR, ASSISTANT, MASTER_ADMIN: Tam erişim
 * - OPTIVA_SUPPORT: Maskeli hasta bilgileri
 */
const maskFinanceData = (transaction, userRole) => {
  if (!transaction) return null;

  const fullAccessRoles = [
    ROLES.SUPER_ADMIN, 
    ROLES.CLINIC_ADMIN, 
    ROLES.DOCTOR, 
    ROLES.ASSISTANT, 
    ROLES.MASTER_ADMIN
  ];
  
  // Tam erişim
  if (fullAccessRoles.includes(userRole)) {
    return transaction;
  }

  // Support - Hasta ve ilgili kişi bilgileri maskeli
  if (userRole === ROLES.OPTIVA_SUPPORT) {
    return {
      id: transaction.id,
      type: transaction.type,
      amount: transaction.amount,
      date: transaction.date,
      category: transaction.category,
      payment_method: transaction.payment_method,
      status: transaction.status,
      tax_rate: transaction.tax_rate,
      discount: transaction.discount,
      created_at: transaction.created_at,
      updated_at: transaction.updated_at,
      patient_id: transaction.patient_id,
      patient_name: transaction.patient_name ? maskString(transaction.patient_name) : '***',
      patient_tc: transaction.patient_tc ? maskTCKN(transaction.patient_tc) : '***********',
      patient_phone: transaction.patient_phone ? maskPhone(transaction.patient_phone) : '***',
      description: '***',
      notes: '***',
      related_id: transaction.related_id ? '***' : null,
      invoice_number: transaction.invoice_number ? maskString(transaction.invoice_number) : null
    };
  }

  return { 
    id: transaction.id, 
    message: 'Bu veriye erişim yetkiniz bulunmuyor' 
  };
};

/**
 * FATURA VERİSİ MASKELEME
 * - SUPER_ADMIN, CLINIC_ADMIN, DOCTOR, ASSISTANT, MASTER_ADMIN: Tam erişim
 * - OPTIVA_SUPPORT: Maskeli hasta bilgileri, tıbbi detaylar gizli
 */
const maskInvoiceData = (invoice, userRole) => {
  if (!invoice) return null;

  const fullAccessRoles = [
    ROLES.SUPER_ADMIN, 
    ROLES.CLINIC_ADMIN, 
    ROLES.DOCTOR, 
    ROLES.ASSISTANT,  // ✅ ASSISTANT fatura verilerine tam erişim
    ROLES.MASTER_ADMIN
  ];
  
  // Tam erişim
  if (fullAccessRoles.includes(userRole)) {
    return {
      ...invoice,
      total_amount: Number(invoice.total_amount),
      discount: Number(invoice.discount || 0),
      tax: Number(invoice.tax || 0),
      paid_amount: Number(invoice.paid_amount),
      remaining_amount: Number(invoice.remaining_amount),
      treatments: invoice.treatments ? invoice.treatments.map(t => ({
        ...t,
        quantity: Number(t.quantity),
        unit_price: Number(t.unit_price),
        subtotal: Number(t.subtotal)
      })) : [],
      payments: invoice.payments ? invoice.payments.map(p => ({
        ...p,
        amount: Number(p.amount)
      })) : []
    };
  }

  // Support rolü - Hasta bilgileri maskeli
  if (userRole === ROLES.OPTIVA_SUPPORT) {
    return {
      id: invoice.id,
      invoice_number: invoice.invoice_number,
      invoice_date: invoice.invoice_date,
      due_date: invoice.due_date,
      total_amount: Number(invoice.total_amount),
      discount: Number(invoice.discount || 0),
      tax: Number(invoice.tax || 0),
      paid_amount: Number(invoice.paid_amount),
      remaining_amount: Number(invoice.remaining_amount),
      payment_status: invoice.payment_status,
      payment_method: invoice.payment_method,
      currency: invoice.currency,
      patient_id: invoice.patient_id,
      patient_first_name: invoice.patient_first_name ? maskString(invoice.patient_first_name) : '***',
      patient_last_name: invoice.patient_last_name ? maskString(invoice.patient_last_name) : '***',
      patient_phone: invoice.patient_phone ? maskPhone(invoice.patient_phone) : '***',
      patient_identity_number: invoice.patient_identity_number ? maskTCKN(invoice.patient_identity_number) : '***********',
      invoice_items: invoice.invoice_items ? invoice.invoice_items.map(item => ({
        id: item.id,
        treatment_name: item.treatment_name,
        quantity: Number(item.quantity),
        unit_price: Number(item.unit_price),
        total_price: Number(item.total_price),
        discount: Number(item.discount || 0),
        tooth_number: '***',
        notes: '***'
      })) : [],
      payments: invoice.payments ? invoice.payments.map(payment => ({
        id: payment.id,
        amount: Number(payment.amount),
        payment_date: payment.payment_date,
        payment_method: payment.payment_method,
        notes: payment.notes || ''
      })) : [],
      notes: invoice.notes,
      status: invoice.status,
      created_at: invoice.created_at,
      updated_at: invoice.updated_at
    };
  }

  return { 
    id: invoice.id, 
    message: 'Bu veriye erişim yetkiniz bulunmuyor' 
  };
};

/**
 * REÇETE VERİSİ MASKELEME
 * - SUPER_ADMIN, CLINIC_ADMIN, DOCTOR, MASTER_ADMIN: Tam erişim
 * - ASSISTANT: İlaç listesi, tanı ve notlar GİZLİ
 * - OPTIVA_SUPPORT: Maskeli hasta/doktor, tıbbi detaylar gizli
 */
const maskPrescriptionData = (prescription, userRole) => {
  if (!prescription) return null;

  const fullAccessRoles = [
    ROLES.SUPER_ADMIN, 
    ROLES.CLINIC_ADMIN, 
    ROLES.DOCTOR, 
    ROLES.MASTER_ADMIN
  ];
  
  // Tam erişim
  if (fullAccessRoles.includes(userRole)) {
    return prescription;
  }

  // ✅ ASSISTANT - Reçete detaylarına ERİŞEMEZ
  if (userRole === ROLES.ASSISTANT) {
    return {
      id: prescription.id,
      patient_id: prescription.patient_id,
      patient_name: prescription.patient_name,
      doctor_id: prescription.doctor_id,
      doctor_name: prescription.doctor_name,
      prescription_date: prescription.prescription_date,
      status: prescription.status,
      created_by: prescription.created_by,
      created_at: prescription.created_at,
      updated_at: prescription.updated_at,
      tenant_id: prescription.tenant_id,
      
      // ❌ Tıbbi detaylar gizli
      diagnosis: '*** (Sadece doktor görebilir)',
      medications: [], // Boş array - frontend çalışır
      notes: '*** (Sadece doktor görebilir)'
    };
  }

  // Support - Hasta ve doktor bilgileri maskeli + tıbbi detaylar gizli
  if (userRole === ROLES.OPTIVA_SUPPORT) {
    return {
      id: prescription.id,
      patient_id: prescription.patient_id,
      patient_name: prescription.patient_name ? maskString(prescription.patient_name) : '***',
      doctor_id: prescription.doctor_id,
      doctor_name: prescription.doctor_name ? maskString(prescription.doctor_name) : '***',
      prescription_date: prescription.prescription_date,
      status: prescription.status,
      created_by: prescription.created_by,
      created_at: prescription.created_at,
      updated_at: prescription.updated_at,
      tenant_id: prescription.tenant_id,
      diagnosis: '*** (Sadece doktor görebilir)',
      medications: [],
      notes: '*** (Sadece doktor görebilir)'
    };
  }

  return { 
    id: prescription.id, 
    message: 'Bu veriye erişim yetkiniz bulunmuyor' 
  };
};

/**
 * ENVANTER VERİSİ MASKELEME
 * - SUPER_ADMIN, CLINIC_ADMIN, DOCTOR, ASSISTANT, MASTER_ADMIN: Tam erişim
 * - OPTIVA_SUPPORT: Fiyat ve hassas bilgiler maskeli
 */
const maskInventoryData = (inventory, userRole) => {
  if (!inventory) return null;

  const fullAccessRoles = [
    ROLES.SUPER_ADMIN, 
    ROLES.CLINIC_ADMIN, 
    ROLES.DOCTOR, 
    ROLES.ASSISTANT,
    ROLES.MASTER_ADMIN
  ];
  
  // Tam erişim
  if (fullAccessRoles.includes(userRole)) {
    return inventory;
  }

  // OPTIVA_SUPPORT - Hassas bilgiler maskelenir
  if (userRole === ROLES.OPTIVA_SUPPORT) {
    return {
      id: inventory.id,
      product_name: inventory.product_name,
      category: inventory.category,
      quantity: inventory.quantity,
      unit: inventory.unit,
      stock_code: inventory.stock_code,
      unit_price: '***',
      supplier: inventory.supplier ? maskString(inventory.supplier) : '***',
      location: '***',
      location_number: '***',
      min_stock_level: inventory.min_stock_level,
      reorder_quantity: inventory.reorder_quantity,
      expiry_date: inventory.expiry_date,
      notes: '*** (Gizli)',
      description: '*** (Gizli)',
      created_at: inventory.created_at,
      updated_at: inventory.updated_at,
      tenant_id: inventory.tenant_id,
      movement_type: inventory.movement_type,
      movement_date: inventory.movement_date,
      reference: inventory.reference ? '***' : null,
      user_first_name: inventory.user_first_name ? maskString(inventory.user_first_name) : null,
      user_last_name: inventory.user_last_name ? maskString(inventory.user_last_name) : null,
      total_in_movements: inventory.total_in_movements,
      total_out_movements: inventory.total_out_movements,
      is_low_stock: inventory.is_low_stock,
      is_near_expiry: inventory.is_near_expiry,
      product_count: inventory.product_count,
      total_quantity: inventory.total_quantity,
      total_value: inventory.total_value ? '***' : null
    };
  }

  return { 
    id: inventory.id, 
    message: 'Bu veriye erişim yetkiniz bulunmuyor' 
  };
};

/**
 * TEDAVİ PLANI VERİSİ MASKELEME
 * - SUPER_ADMIN, CLINIC_ADMIN, DOCTOR, MASTER_ADMIN, ASSISTANT: Tam erişim
 * - OPTIVA_SUPPORT: Maskeli hasta bilgileri, tıbbi detaylar gizli
 */
const maskTreatmentPlanData = (treatment, userRole) => {
  if (!treatment) return null;

  const combineName = (first, last) => {
    if (!first && !last) return 'Bilinmiyor';
    return `${first || ''} ${last || ''}`.trim();
  };
    
  const fullAccessRoles = [
    ROLES.SUPER_ADMIN, 
    ROLES.CLINIC_ADMIN, 
    ROLES.DOCTOR, 
    ROLES.MASTER_ADMIN,
    ROLES.ASSISTANT
  ];
  
  if (fullAccessRoles.includes(userRole)) {
    return {
      ...treatment,
      patient_name: combineName(treatment.patient_first_name, treatment.patient_last_name),
    };
  }

  if (userRole === ROLES.OPTIVA_SUPPORT) {
    const maskedFirstName = treatment.patient_first_name ? maskString(treatment.patient_first_name) : '***';
    const maskedLastName = treatment.patient_last_name ? maskString(treatment.patient_last_name) : '***';

    return {
      id: treatment.id,
      patient_id: treatment.patient_id,
      patient_first_name: maskedFirstName,
      patient_last_name: maskedLastName,
      patient_name: combineName(maskedFirstName, maskedLastName), 
      patient_identity_number: treatment.patient_identity_number ? maskTCKN(treatment.patient_identity_number) : '***',
      treatment_type_id: treatment.treatment_type_id,
      treatment_type_name: treatment.treatment_type_name,
      treatment_date: treatment.treatment_date,
      tooth_number: treatment.tooth_number,
      status: treatment.status,
      original_price: treatment.original_price,
      discount_percentage: treatment.discount_percentage,
      final_price: treatment.final_price,
      payment_method_id: treatment.payment_method_id,
      payment_method_name: treatment.payment_method_name,
      created_by: treatment.created_by,
      created_by_first_name: treatment.created_by_first_name ? maskString(treatment.created_by_first_name) : '***',
      created_by_last_name: treatment.created_by_last_name ? maskString(treatment.created_by_last_name) : '***',
      created_at: treatment.created_at,
      updated_at: treatment.updated_at,
      tenant_id: treatment.tenant_id,
      notes: '*** (Erişim kısıtlı)',
      clinical_notes: '*** (Erişim kısıtlı)',
      diagnosis: '*** (Erişim kısıtlı)',
      prescription: '*** (Erişim kısıtlı)',
      complications: '*** (Erişim kısıtlı)',
      anamnesis: '*** (Erişim kısıtlı)',
    };
  }

  return { 
    id: treatment.id, 
    patient_id: treatment.patient_id,
    patient_first_name: 'Bilinmiyor',
    patient_last_name: 'Bilinmiyor',
    patient_name: 'Bilinmiyor', 
    patient_identity_number: '***',
    treatment_type_name: treatment.treatment_type_name,
    treatment_date: treatment.treatment_date,
    tooth_number: treatment.tooth_number,
    status: treatment.status,
    final_price: treatment.final_price,
    notes: '***',
    message: 'Bu veriye erişim yetkiniz kısıtlıdır' 
  };
};

module.exports = { 
  // Temel maskeleme fonksiyonları
  maskString,
  maskPhone,
  maskEmail,
  maskTCKN,
  maskDate,
  maskProtocol,
  
  // Log maskeleme
  getMaskedPatientInfoForLog,
  
  // Veri maskeleme fonksiyonları
  maskPatientData, 
  maskAppointmentData, 
  maskTreatmentData, 
  maskInvoiceData,
  maskLaboratoryData,
  maskFinanceData,
  maskPrescriptionData,
  maskInventoryData,
  maskTreatmentPlanData
};