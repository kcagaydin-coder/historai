const db = require('../config/db');
const { v4: uuidv4 } = require('uuid');
const {ROLES} = require ('../config/permissions')

const getDropdownOptions = async () => {
  try {
    const query = 'SELECT * FROM dropdown_options ORDER BY category ASC, label ASC';
    const result = await db.query(query);
    return result.rows;
  } catch (error) {
    console.error('Hata:', error);
    throw error;
  }
};

// Hasta oluşturma
const createPatient = async (patientData, tenantId, role) => {
  try {
    const hasFullAccess = ["master_admin", "optiva_support"].includes(role);

    if (hasFullAccess && !tenantId) {
      throw new Error("Master admin veya optiva_support hasta oluşturmak için tenant seçmelidir.");
    }

    const patientQuery = `
      INSERT INTO patients (
        tenant_id, first_name, last_name, phone_number, identity_number, 
        birth_date, birth_place, sms_permission, nationality, protocol_number, 
        doctor_id, patient_group, important_note, profession, reference, 
        gender, blood_type, face_shape, patient_type, health_type, 
        discount_percentage, email, insurance_provider, insurance_number, 
        title, how_found, referred_by_patient_id, height, weight
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28,$29)
      RETURNING id
    `;

    const patientValues = [
      tenantId,
      patientData.first_name || '',
      patientData.last_name || '',
      patientData.phone_number || '',
      patientData.identity_number || '',
      patientData.birth_date || null,
      patientData.birth_place || '',
      patientData.sms_permission || true,
      patientData.nationality || '',
      patientData.protocol_number || '',
      patientData.doctor_id || null,
      patientData.patient_group || '',
      patientData.important_note || '',
      patientData.profession || '',
      patientData.reference || '',
      patientData.gender || '',
      patientData.blood_type || '',
      patientData.face_shape || '',
      patientData.patient_type || '',
      patientData.health_type || '',
      patientData.discount_percentage ?? 0,
      patientData.email || '',
      patientData.insurance_provider || '',
      patientData.insurance_number || '',
      patientData.title || '',
      patientData.how_found || '',
      patientData.referred_by_patient_id || null,
      patientData.height || null,
      patientData.weight || null
    ];

    const patientRes = await db.query(patientQuery, patientValues);
    const patientId = patientRes.rows[0].id;

    // 2. İletişim bilgilerini ekle 
    const contactData = patientData.contacts || {};
    
    const {
      secondary_phone = '',
      work_phone = '',
      fax = '',
      home_phone = '',
      email = '',
      home_address = '',
      city = '',
      district = '',
      neighborhood = '',
      work_address = ''
    } = contactData;

    const contactQuery = `
      INSERT INTO patient_contacts (
        patient_id, secondary_phone, work_phone, fax, home_phone, email,
        home_address, city, district, neighborhood, work_address
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
    `;

    const contactValues = [
      patientId,
      secondary_phone,
      work_phone,
      fax,
      home_phone,
      email,
      home_address,
      city,
      district,
      neighborhood,
      work_address
    ];

    await db.query(contactQuery, contactValues);

    // 3. Anamnez bilgilerini ekle
    if (patientData.anamnesis) {
      const anamnesisQuery = `
      INSERT INTO anamnesis (
        patient_id, current_treatment, current_medication, has_disease, disease_details,
        radiotherapy, bleeding_problem, drug_allergy, allergy_details,
        other_medical_issues, pregnancy_info, bad_habits, last_dental_visit, previous_dentist,
        dental_complaint, previous_treatments
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
    `;
    
    const anamnesisValues = [
      patientId,
      patientData.anamnesis.current_treatment ?? false,
      patientData.anamnesis.current_medication || null,
      patientData.anamnesis.has_disease ?? false,
      patientData.anamnesis.disease_details || null,
      patientData.anamnesis.radiotherapy ?? false,
      patientData.anamnesis.bleeding_problem ?? false,
      patientData.anamnesis.drug_allergy ?? false,
      patientData.anamnesis.allergy_details || null,
      patientData.anamnesis.other_medical_issues || null,
      patientData.anamnesis.pregnancy_info || null,
      patientData.anamnesis.bad_habits || null,
      patientData.anamnesis.last_dental_visit || null,
      patientData.anamnesis.previous_dentist || null,
      patientData.anamnesis.dental_complaint || null,
      patientData.anamnesis.previous_treatments || null
    ];
      await db.query(anamnesisQuery, anamnesisValues);
    }

    // 4. Acil durum kişilerini ekle
    const emergencyContacts = patientData.emergency_contacts ?? [];
    for (const ec of emergencyContacts) {
      const emergencyQuery = `
        INSERT INTO emergency_contacts (
          patient_id, first_name, last_name, phone_number, relationship
        )
        VALUES ($1,$2,$3,$4,$5)
      `;
      const emergencyValues = [
        patientId,
        ec.first_name || '',
        ec.last_name || '',
        ec.phone_number || '',
        ec.relationship || ''
      ];
      await db.query(emergencyQuery, emergencyValues);
    }

    return { patientId };

  } catch (error) {
    console.error("Hasta oluşturma hatası:", error);
    throw error;
  }
};

// Toplu hasta ekleme
const bulkCreatePatients = async (patientsData) => {
  try {
    const createdPatients = [];
    
    for (const patientData of patientsData) {
      const patient = await createPatient(patientData);
      createdPatients.push(patient);
    }
    
    return createdPatients;
  } catch (error) {
    console.error('Toplu hasta ekleme hatası:', error);
    throw error;
  }
};

// Acil durum kişisi ekleme
const addEmergencyContact = async (patientId, contactData) => {
  const { first_name, last_name, phone_number, relationship } = contactData;

  const query = `
    INSERT INTO emergency_contacts (patient_id, first_name, last_name, phone_number, relationship)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING *
  `;

  const values = [patientId, first_name, last_name, phone_number, relationship];

  try {
    const result = await db.query(query, values);
    return result.rows[0];
  } catch (error) {
    console.error('Acil durum kişisi ekleme hatası:', error);
    throw error;
  }
};

// Anamnez bilgisi ekleme
const addAnamnesis = async (patientId, anamnesisData) => {
  const {
    current_treatment,
    current_medication,
    has_disease,
    disease_details,
    radiotherapy,
    bleeding_problem,
    drug_allergy,
    allergy_details,
    other_medical_issues,
    pregnancy_info,
    bad_habits,
    last_dental_visit,
    previous_dentist,
    previous_treatments
  } = anamnesisData;

  const query = `
    INSERT INTO anamnesis (
      patient_id, current_treatment, current_medication, has_disease, disease_details,
      radiotherapy, bleeding_problem, drug_allergy, allergy_details, other_medical_issues,
      pregnancy_info, bad_habits, last_dental_visit, previous_dentist, previous_treatments
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
    RETURNING *
  `;

  const values = [
    patientId,
    current_treatment,
    current_medication,
    has_disease,
    disease_details,
    radiotherapy,
    bleeding_problem,
    drug_allergy,
    allergy_details,
    other_medical_issues,
    pregnancy_info,
    bad_habits,
    last_dental_visit,
    previous_dentist,
    previous_treatments
  ];

  try {
    const result = await db.query(query, values);
    return result.rows[0];
  } catch (error) {
    console.error('Anamnez bilgisi ekleme hatası:', error);
    throw error;
  }
};

// İletişim bilgisi ekleme
const addContactInfo = async (patientId, contactData) => {
  const {
    secondary_phone,
    work_phone,
    fax,
    home_phone,
    email,
    home_address,
    city,
    district,
    neighborhood,
    work_address
  } = contactData;

  const query = `
    INSERT INTO patient_contacts (
      patient_id, secondary_phone, work_phone, fax, home_phone, email,
      home_address, city, district, neighborhood, work_address
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
    RETURNING *
  `;

  const values = [
    patientId,
    secondary_phone,
    work_phone,
    fax,
    home_phone,
    email,
    home_address,
    city,
    district,
    neighborhood,
    work_address
  ];

  try {
    const result = await db.query(query, values);
    return result.rows[0];
  } catch (error) {
    console.error('İletişim bilgisi ekleme hatası:', error);
    throw error;
  }
};

const getPatientNotes = async (patientId, tenantId, userRole) => {
  try {
    let patientCheckQuery = 'SELECT id FROM patients WHERE id = $1';
    const queryParams = [patientId];

    const hasFullAccess = [ROLES.MASTER_ADMIN, ROLES.OPTIVA_SUPPORT].includes(userRole);

    if (!hasFullAccess) {
      patientCheckQuery += ' AND tenant_id = $2';
      queryParams.push(tenantId);
    }

    const patientCheckResult = await db.query(patientCheckQuery, queryParams);

    if (patientCheckResult.rows.length === 0) {
      throw new Error("Erişim Reddedildi: Hasta bulunamadı veya bu kiracıya ait değil.");
    }

    const query = `
      SELECT 
        pn.*,
        CONCAT(u.first_name, ' ', u.last_name) as creator_name
      FROM patient_notes pn
      LEFT JOIN users u ON pn.created_by = u.id
      WHERE pn.patient_id = $1
      ORDER BY pn.created_at DESC
    `;

    const result = await db.query(query, [patientId]);
    return result.rows;
  } catch (error) {
    console.error('Hasta notları getirme hatası:', error);
    throw error;
  }
};

const addNote = async (patientId, note, userId, tenantId) => {
  try {
    const patientCheckQuery = 'SELECT id FROM patients WHERE id = $1 AND tenant_id = $2';
    const patientCheckResult = await db.query(patientCheckQuery, [patientId, tenantId]);
    
    if (patientCheckResult.rows.length === 0) {
      throw new Error("Erişim Reddedildi: Not eklenmek istenen hasta bulunamadı veya bu kiracıya ait değil.");
    }
    
    const insertQuery = `
      INSERT INTO patient_notes (patient_id, note, created_by)
      VALUES ($1, $2, $3)
      RETURNING *
    `;

    const insertResult = await db.query(insertQuery, [patientId, note, userId]);
    const noteId = insertResult.rows[0].id;
    
    const selectQuery = `
      SELECT 
        pn.*,
        CONCAT(u.first_name, ' ', u.last_name) as creator_name
      FROM patient_notes pn
      LEFT JOIN users u ON pn.created_by = u.id
      WHERE pn.id = $1
    `;

    const selectResult = await db.query(selectQuery, [noteId]);
    return selectResult.rows[0];
  } catch (error) {
    console.error('Not ekleme hatası:', error);
    throw error;
  }
};

// Tüm hastaları getir
const getAllPatients = async (tenantId, role) => {
  try {
    let query;
    let params = [];

    const hasFullAccess = ['master_admin', 'optiva_support'].includes(role);

    if (hasFullAccess) {
      if (tenantId) {
        query = `SELECT * FROM patients WHERE tenant_id = $1 ORDER BY created_at DESC`;
        params = [tenantId];
      } else {
        query = `SELECT * FROM patients ORDER BY created_at DESC`;
      }
    } else {
      query = `SELECT * FROM patients WHERE tenant_id = $1 ORDER BY created_at DESC`;
      params = [tenantId];
    }

    const result = await db.query(query, params);
    return result.rows;
  } catch (error) {
    console.error('Hastaları getirme hatası:', error);
    throw error;
  }
};

// Hasta ID'sine göre hastayı getir
const getPatientById = async (id, tenantId, role) => {
  try {
    let patientQuery;
    let params;

    const hasFullAccess = ['master_admin', 'optiva_support'].includes(role);

    if (hasFullAccess) {
      patientQuery = `SELECT * FROM patients WHERE id = $1`;
      params = [id];
    } else {
      patientQuery = `SELECT * FROM patients WHERE id = $1 AND tenant_id = $2`;
      params = [id, tenantId];
    }
    const patientResult = await db.query(patientQuery, params);
    
    if (patientResult.rows.length === 0) {
      return null;
    }
    
    const patient = patientResult.rows[0];
    
    const emergencyQuery = 'SELECT * FROM emergency_contacts WHERE patient_id = $1';
    const emergencyResult = await db.query(emergencyQuery, [id]);
    
    const anamnesisQuery = 'SELECT * FROM anamnesis WHERE patient_id = $1';
    const anamnesisResult = await db.query(anamnesisQuery, [id]);
    
    const contactsQuery = 'SELECT * FROM patient_contacts WHERE patient_id = $1';
    const contactsResult = await db.query(contactsQuery, [id]);

    let doctor = null;
    if (patient.doctor_id) {
      const doctorQuery = 'SELECT id, first_name, last_name FROM users WHERE id = $1';
      const doctorResult = await db.query(doctorQuery, [patient.doctor_id]);
      if (doctorResult.rows.length > 0) {
        doctor = doctorResult.rows[0];
      }
    }
    
    let referred_by_patient = null;
    if (patient.referred_by_patient_id) {
      const referredQuery = 'SELECT id, first_name, last_name, identity_number FROM patients WHERE id = $1';
      const referredResult = await db.query(referredQuery, [patient.referred_by_patient_id]);
      if (referredResult.rows.length > 0) {
        referred_by_patient = referredResult.rows[0];
      }
    }
    
    return {
      ...patient,
      doctor,
      referred_by_patient,
      emergency_contact: emergencyResult.rows[0] || null,
      anamnesis: anamnesisResult.rows[0] || null,
      contact_info: contactsResult.rows[0] || null,
    };
  } catch (error) {
    console.error('Hasta getirme hatası:', error);
    throw error;
  }
};

// Ana hasta güncelleme
const updatePatient = async (id, patientData, tenantId, role) => {
  try {
    const patientFields = {};
    const allowed = [
      "first_name","last_name","phone_number","identity_number","birth_date",
      "birth_place","sms_permission","nationality","protocol_number","doctor_id",
      "patient_group","important_note","profession","reference","gender",
      "blood_type","face_shape","patient_type","health_type","discount_percentage",
      "email","insurance_provider","insurance_number","title","how_found",
      "referred_by_patient_id","height","weight"
    ];

    for (const key of allowed) {
      if (patientData[key] !== undefined) patientFields[key] = patientData[key]; // ✅ Olduğu gibi
    }

    if (Object.keys(patientFields).length === 0) return;

    const setClause = Object.keys(patientFields)
      .map((col, i) => `${col} = $${i + 1}`)
      .join(", ");

    const values = Object.values(patientFields);

    let query;
    const hasFullAccess = ["master_admin", "optiva_support"].includes(role);

    if (hasFullAccess) {
      query = `
        UPDATE patients
        SET ${setClause}, updated_at = CURRENT_TIMESTAMP
        WHERE id = $${values.length + 1}
        RETURNING *
      `;
      values.push(id);
    
    } else {
      query = `
        UPDATE patients
        SET ${setClause}, updated_at = CURRENT_TIMESTAMP
        WHERE id = $${values.length + 1} AND tenant_id = $${values.length + 2}
        RETURNING *
      `;
      values.push(id, tenantId);
    }

    const result = await db.query(query, values);
    return result.rows[0];

  } catch (error) {
    console.error("updatePatient hata:", error);
    throw error;
  }
};

// İletişim bilgisi güncelleme
const updateContactInfo = async (patientId, contactData) => {
  try {
    const checkQuery = 'SELECT id FROM patient_contacts WHERE patient_id = $1';
    const checkResult = await db.query(checkQuery, [patientId]);

    const fields = [
      'secondary_phone', 'work_phone', 'fax', 'home_phone', 'email',
      'home_address', 'city', 'district', 'neighborhood', 'work_address'
    ];

    const updateFields = [];
    const values = [];
    let valueIndex = 1;

    for (const key of fields) {
      if (contactData[key] !== undefined) {
        updateFields.push(`${key} = $${valueIndex}`);
        values.push(contactData[key]);
        valueIndex++;
      }
    }

    if (checkResult.rows.length === 0) {
      const insertValues = [patientId, ...values];
      await db.query(
        `INSERT INTO patient_contacts (patient_id, ${fields.filter(f => contactData[f] !== undefined).join(', ')})
         VALUES (${insertValues.map((_, i) => `$${i + 1}`).join(', ')})`,
        insertValues
      );
      return;
    }

    if (updateFields.length === 0) return;

    updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(patientId);

    const query = `
      UPDATE patient_contacts
      SET ${updateFields.join(', ')}
      WHERE patient_id = $${values.length}
      RETURNING *
    `;

    await db.query(query, values);
  } catch (error) {
    console.error('İletişim bilgisi güncelleme hatası:', error);
    throw error;
  }
};

// Anamnez güncelleme
const updateAnamnesis = async (patientId, anamnesisData) => {
  try {
    const checkQuery = 'SELECT id FROM anamnesis WHERE patient_id = $1';
    const checkResult = await db.query(checkQuery, [patientId]);

    const fields = [
      'current_treatment', 'current_medication', 'has_disease', 'disease_details',
      'radiotherapy', 'bleeding_problem', 'drug_allergy', 'allergy_details',
      'other_medical_issues', 'pregnancy_info', 'bad_habits', 'last_dental_visit', 
      'previous_dentist', 'dental_complaint', 'previous_treatments'
    ];

    const updateFields = [];
    const values = [];
    let valueIndex = 1;

    for (const key of fields) {
      if (anamnesisData[key] !== undefined) {
        updateFields.push(`${key} = $${valueIndex}`);
        values.push(anamnesisData[key]);
        valueIndex++;
      }
    }

    if (checkResult.rows.length === 0) {
      const insertValues = [patientId, ...values];
      await db.query(
        `INSERT INTO anamnesis (patient_id, ${fields.filter(f => anamnesisData[f] !== undefined).join(', ')})
         VALUES (${insertValues.map((_, i) => `$${i + 1}`).join(', ')})`,
        insertValues
      );
      return;
    }

    if (updateFields.length === 0) return;

    updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(patientId);

    await db.query(
      `UPDATE anamnesis SET ${updateFields.join(', ')} WHERE patient_id = $${values.length}`,
      values
    );
  } catch (error) {
    console.error('Anamnez güncelleme hatası:', error);
    throw error;
  }
};

// Acil durum güncelleme
const updateEmergencyContact = async (patientId, contactData, tenantId, role) => {
  try {
    const hasFullAccess = ["master_admin", "optiva_support"].includes(role);

    if (!hasFullAccess) {
      const patientCheckQuery = 'SELECT id FROM patients WHERE id = $1 AND tenant_id = $2';
      const patientCheckResult = await db.query(patientCheckQuery, [patientId, tenantId]);
      
      if (patientCheckResult.rows.length === 0) {
        throw new Error("Erişim Reddedildi: Belirtilen hasta bulunamadı veya bu kiracıya ait değil.");
      }
    } else {
      const patientCheckQuery = 'SELECT id FROM patients WHERE id = $1';
      const patientCheckResult = await db.query(patientCheckQuery, [patientId]);
    
      if (patientCheckResult.rows.length === 0) {
        throw new Error("Erişim Reddedildi: Hasta bulunamadı.");
      }
    }

    const checkQuery = 'SELECT id FROM emergency_contacts WHERE patient_id = $1';
    const checkResult = await db.query(checkQuery, [patientId]);

    const fields = ['first_name', 'last_name', 'phone_number', 'relationship'];
    const updateFields = [];
    const values = [];
    let valueIndex = 1;

    for (const key of fields) {
      if (contactData[key] !== undefined) {
        updateFields.push(`${key} = $${valueIndex}`);
        values.push(contactData[key]);
        valueIndex++;
      }
    }

    if (updateFields.length === 0) {
      return { success: true, message: "Güncellenecek veri yok." };
    }

    if (checkResult.rows.length === 0) {
      const insertColumns = ['patient_id', ...fields.filter(f => contactData[f] !== undefined)];
      const insertValues = [patientId, ...values];

      const insertQuery = `
        INSERT INTO emergency_contacts (${insertColumns.join(', ')})
        VALUES (${insertValues.map((_, i) => `$${i + 1}`).join(', ')})
        RETURNING id
      `;
      await db.query(insertQuery, insertValues);

    } else {
      updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
      values.push(patientId); 

      const query = `
        UPDATE emergency_contacts 
        SET ${updateFields.join(', ')}
        WHERE patient_id = $${values.length}
        RETURNING id
      `;
      await db.query(query, values);
    }

    return { success: true, message: "Acil durum bilgisi başarıyla güncellendi/eklendi." };

  } catch (error) {
    console.error('Acil durum bilgisi güncelleme hatası:', error);
    throw error;
  }
};

// Hastayı silme
const deletePatient = async (id, tenantId, role) => {
  try {
    await db.query("DELETE FROM patient_contacts WHERE patient_id = $1", [id]);
    await db.query("DELETE FROM anamnesis WHERE patient_id = $1", [id]);
    await db.query("DELETE FROM emergency_contacts WHERE patient_id = $1", [id]);

    let query, values;

    const hasFullAccess = ["master_admin", "optiva_support"].includes(role);

    if (hasFullAccess) {
      query = `DELETE FROM patients WHERE id = $1 RETURNING *`;
      values = [id];
    } else {
      query = `DELETE FROM patients WHERE id = $1 AND tenant_id = $2 RETURNING *`;
      values = [id, tenantId];
    }

    const result = await db.query(query, values);
    return result.rows[0] || null;

  } catch (error) {
    console.error("Hasta silme hata:", error);
    throw error;
  }
};

// Bugün doğan hastaları getir
const getBirthdayPatients = async (tenantId) => {
  try {
    const query = `
      SELECT *
      FROM patients
      WHERE 
        tenant_id = $1 AND
        EXTRACT(DAY FROM birth_date) = EXTRACT(DAY FROM CURRENT_DATE) AND
        EXTRACT(MONTH FROM birth_date) = EXTRACT(MONTH FROM CURRENT_DATE)
      ORDER BY first_name, last_name
    `;
    
    const result = await db.query(query, [tenantId]);
    return result.rows;
  } catch (error) {
    console.error('Bugün doğan hastaları getirme hatası:', error);
    throw error;
  }
};

// Kontrol tarihi geçen hastaları getir
const getOverduePatients = async (tenantId) => {
  try {
    const query = `
      SELECT p.*, t.control_date
      FROM patients p
      JOIN treatments t ON p.id = t.patient_id
      WHERE 
        p.tenant_id = $1 AND
        t.control_date < CURRENT_DATE
      ORDER BY t.control_date
    `;
    
    const result = await db.query(query, [tenantId]);
    return result.rows;
  } catch (error) {
    console.error('Kontrol tarihi geçen hastaları getirme hatası:', error);
    throw error;
  }
};

const getPatientsByDoctor = async (doctor_id, tenantId) => {
  try {
    const query = `
      SELECT DISTINCT p.*
      FROM patients p
      JOIN treatments c ON c.patient_id = p.id
      WHERE 
        p.tenant_id = $1 AND
        c.doctor_id = $2
      ORDER BY p.last_name ASC;
    `;
    const result = await db.query(query, [tenantId, doctor_id]);
    return result.rows;
  } catch (error) {
    console.error('Doktora göre hastalar sorgusu hatası:', error);
    throw error;
  }
};

// TC Kimlik No ile hasta bul
const getPatientByIdentityNumber = async (identity_number, tenant_id) => {
  try {
    const query = `
      SELECT * FROM patients 
      WHERE identity_number = $1 AND tenant_id = $2
      LIMIT 1
    `;
    
    const result = await db.query(query, [identity_number, tenant_id]);
    return result.rows[0] || null;
  } catch (error) {
    console.error('TC ile hasta arama hatası:', error);
    throw error;
  }
};

const searchPatients = async (searchTerm, tenantId, role) => {
  const hasFullAccess = ['master_admin', 'optiva_support'].includes(role);
  
  let query = `
    SELECT 
      p.id, p.first_name, p.last_name, p.phone_number, p.email, 
      p.protocol_number, p.birth_date, p.gender, p.created_at,
      -- ✅ Randevu sayısı
      COUNT(DISTINCT a.id) as appointment_count,
      -- ✅ Tedavi sayısı
      COUNT(DISTINCT t.id) as treatment_count,
      -- ✅ Borç durumu
      COALESCE(SUM(i.remaining_amount), 0) as debt_amount
    FROM patients p
    LEFT JOIN appointments a ON p.id = a.patient_id
    LEFT JOIN treatments t ON p.id = t.patient_id
    LEFT JOIN invoices i ON p.id = i.patient_id
    WHERE 
  `;
  
  if (!hasFullAccess) {
    query += `p.tenant_id = $1 AND (`;
  } else {
    query += `(`;
  }
  
  query += `
    LOWER(p.first_name || ' ' || p.last_name) LIKE LOWER($${hasFullAccess ? '1' : '2'})
    OR LOWER(p.protocol_number) LIKE LOWER($${hasFullAccess ? '1' : '2'})
    OR LOWER(p.phone_number) LIKE LOWER($${hasFullAccess ? '1' : '2'})
  )
  GROUP BY p.id, p.first_name, p.last_name, p.phone_number, p.email, 
           p.protocol_number, p.birth_date, p.gender, p.created_at
  ORDER BY p.created_at DESC
  LIMIT 20
  `;
  
  const searchPattern = `%${searchTerm}%`;
  const params = hasFullAccess ? [searchPattern] : [tenantId, searchPattern];
  
  const result = await db.query(query, params);
  return result.rows;
};

module.exports = {
  createPatient,
  bulkCreatePatients,
  addEmergencyContact,
  addAnamnesis,
  addContactInfo,
  getPatientNotes,
  addNote,
  getAllPatients,
  getPatientById,
  getDropdownOptions,
  updatePatient,
  updateEmergencyContact,
  updateAnamnesis,
  updateContactInfo,
  deletePatient,
  getBirthdayPatients,
  getOverduePatients,
  getPatientsByDoctor,
  getPatientByIdentityNumber,
  searchPatients
};