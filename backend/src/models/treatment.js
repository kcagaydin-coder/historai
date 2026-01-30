const db = require('../config/db');

// Tedavi tipi oluşturma
const createTreatmentType = async (treatmentTypeData, tenant_id) => {
  const { name, description, price } = treatmentTypeData;

  let model_key = null;

  switch (name) {
    case 'Genel Muayene':
      model_key = 'Base';
      break;
    case 'Dolgu':
      model_key = 'Filling';
      break;
    case 'Kanal Tedavisi':
      model_key = 'RootCanal';
      break;
    case 'Kaplama':
      model_key = 'CrownBase';
      break;
    case 'Veneer':
      model_key = 'Veneer';
      break;
    case 'İmplant':
      model_key = 'ImplantTop';
      break;
    case 'Ortodonti':
      model_key = 'BracerBase';
      break;
    case 'Diş Çekimi':
      model_key = null;
      break;
    default:
      model_key = null;
  }

  const query = `
    INSERT INTO treatment_types (tenant_id, name, description, model_key, price)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING *
  `;

  const values = [
    tenant_id,
    name,
    description || null,
    model_key,
    price || null
  ];

  try {
    const result = await db.query(query, values);
    return result.rows[0];
  } catch (error) {
    console.error('Tedavi tipi oluşturma hatası:', error);
    throw error;
  }
};

// Tüm tedavi tiplerini getir (tenant_id'ye göre)
const getAllTreatmentTypes = async (tenant_id, role) => {
  try {
    const hasFullAccess = ["master_admin", "optiva_support"].includes(role);

    let query;
    let params = [];

    if (hasFullAccess) {
      // 🔴 tenant filtresi yok
      query = `
        SELECT DISTINCT ON (name) *
        FROM treatment_types
        ORDER BY name, created_at DESC
      `;
    } else {
      // 🟢 tenant kontrollü
      query = `
        SELECT DISTINCT ON (name) *
        FROM treatment_types
        WHERE tenant_id::text = $1::text
        ORDER BY name, created_at DESC
      `;
      params.push(tenant_id);
    }

    const result = await db.query(query, params);
    return result.rows;

  } catch (error) {
    console.error('Tedavi tiplerini getirme hatası:', error);
    throw error;
  }
};

// Tedavi tipi güncelleme
const updateTreatmentType = async (id, treatmentTypeData, tenant_id) => {
  const { name, description, price } = treatmentTypeData;

  const query = `
    UPDATE treatment_types
    SET name = $1, description = $2, price = $3, updated_at = CURRENT_TIMESTAMP
    WHERE id = $4 AND tenant_id::text = $5::text
    RETURNING *
  `;

  const values = [name, description, price, id, tenant_id];

  try {
    const result = await db.query(query, values);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return result.rows[0];
  } catch (error) {
    console.error('Tedavi tipi güncelleme hatası:', error);
    throw error;
  }
};

// Tedavi tipi silme
const deleteTreatmentType = async (id, tenant_id) => {
  try {
    // İlk olarak bu tipe bağlı tedavileri kontrol et
    const checkQuery = 'SELECT COUNT(*) FROM treatments WHERE treatment_type_id = $1 AND tenant_id::text = $2::text';
    const checkResult = await db.query(checkQuery, [id, tenant_id]);
    
    if (parseInt(checkResult.rows[0].count) > 0) {
      throw new Error('Bu tedavi tipine bağlı tedaviler bulunmaktadır. Önce bu tedavileri silmelisiniz.');
    }
    
    const query = 'DELETE FROM treatment_types WHERE id = $1 AND tenant_id::text = $2::text RETURNING *';
    const result = await db.query(query, [id, tenant_id]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return result.rows[0];
  } catch (error) {
    console.error('Tedavi tipi silme hatası:', error);
    throw error;
  }
};

// Tedavi oluşturma
const createTreatment = async (treatmentData) => {
  const {
    tenant_id,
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
    create_invoice, //  Fatura oluşturulsun mu?
    invoice_paid_amount, // Ödenen tutar
    invoice_payment_method //  Ödeme yöntemi
  } = treatmentData;

  const client = await db.getClient();

  try {
    await client.query('BEGIN');

    // 1️⃣ Tedavi kaydını oluştur
    const treatmentQuery = `
      INSERT INTO treatments (
        tenant_id, patient_id, doctor_id, treatment_type_id, description, 
        tooth_number, tooth_count, price, status, 
        treatment_date, control_date, notes
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      RETURNING *
    `;

    const treatmentValues = [
      tenant_id, patient_id, doctor_id, treatment_type_id, description, 
      tooth_number, tooth_count, price, status || 'planned', 
      treatment_date, control_date, notes
    ];

    const treatmentResult = await client.query(treatmentQuery, treatmentValues);
    const treatment = treatmentResult.rows[0];

    // 2️⃣ Eğer tedavi tamamlandıysa ve fatura oluşturulacaksa
    if (create_invoice && status === 'completed' && price > 0) {
      const paid = invoice_paid_amount || 0;
      const remaining = price - paid;
      
      let invoiceStatus = 'pending';
      if (paid >= price) {
        invoiceStatus = 'paid';
      } else if (paid > 0) {
        invoiceStatus = 'partially_paid';
      }

      // Fatura oluştur
      const invoiceQuery = `
        INSERT INTO invoices (
          patient_id, invoice_date, total_amount, discount, tax, 
          status, user_id, tenant_id, paid_amount, remaining_amount
        )
        VALUES ($1, $2, $3, 0, 0, $4, $5, $6, $7, $8)
        RETURNING *
      `;

      const invoiceResult = await client.query(invoiceQuery, [
        patient_id,
        treatment_date || new Date(),
        price,
        invoiceStatus,
        doctor_id,
        tenant_id,
        paid,
        remaining
      ]);

      const invoice = invoiceResult.rows[0];

      // // Fatura kalemi ekle (invoice_treatments)
      // await client.query(
      //   `INSERT INTO invoice_treatments 
      //    (invoice_id, treatment_id, unit_price, quantity, subtotal, tenant_id)
      //    VALUES ($1, $2, $3, 1, $4, $5)`,
      //   [invoice.id, treatment.id, price, price, tenant_id]
      // );

      // 3️⃣ Ödeme yapıldıysa payment kaydı oluştur
      if (paid > 0) {
        await client.query(
          `INSERT INTO payments (
             invoice_id, amount, payment_date, payment_method, 
             created_by, patient_id, cashbox_id, tenant_id
           ) VALUES ($1, $2, $3, $4, $5, $6, 1, $7)`,
          [
            invoice.id,
            paid,
            treatment_date || new Date(),
            invoice_payment_method || 'cash',
            doctor_id,
            patient_id,
            tenant_id
          ]
        );

        // 4️⃣ Transaction kaydı oluştur (GELİR)
        await client.query(
          `INSERT INTO transactions (
             type, amount, date, description, category, 
             payment_method, status, related_id, created_by, tenant_id
           ) VALUES ($1, $2, $3, $4, $5, $6, 'tamamlandı', $7, $8, $9)`,
          [
            'income',
            paid,
            treatment_date || new Date(),
            `${description || 'Tedavi'} - Hasta ID: ${patient_id}`,
            'Tedavi Geliri',
            invoice_payment_method || 'cash',
            patient_id,
            doctor_id,
            tenant_id
          ]
        );
      }

      treatment.invoice_id = invoice.id;
    }

    await client.query('COMMIT');
    return treatment;

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Tedavi oluşturma hatası:', error);
    throw error;
  } finally {
    client.release();
  }
};

// Tüm tedavileri getir (tenant_id'ye göre)
const getAllTreatments = async (tenant_id, userRole) => {
  try {
    console.log('🔍 getAllTreatments - tenant_id:', tenant_id, 'role:', userRole);
    
    let query = `
      SELECT t.*, 
        tt.name as treatment_type_name,
        p.first_name as patient_first_name, 
        p.last_name as patient_last_name,
        p.identity_number as patient_identity_number,
        u.first_name as doctor_first_name, 
        u.last_name as doctor_last_name
      FROM treatments t
      LEFT JOIN treatment_types tt ON t.treatment_type_id = tt.id 
      LEFT JOIN patients p ON t.patient_id = p.id 
      LEFT JOIN users u ON t.doctor_id = u.id
    `;
    
    const params = [];
    
    // Master admin ve optiva_support değilse tenant kontrolü yap
    const hasFullAccess = ['master_admin', 'optiva_support'].includes(userRole);

    if (!hasFullAccess && tenant_id) {
      query += ' WHERE t.tenant_id = $1';
      params.push(tenant_id);
    }
    
    query += ' ORDER BY t.created_at DESC';
    
    const result = await db.query(query, params);
    console.log('✅ Bulunan tedavi sayısı:', result.rows.length);
    return result.rows;
  } catch (error) {
    console.error('❌ Tedavileri getirme hatası:', error);
    throw error;
  }
};

// Tedavi ID'si ile tedavi getir
const getTreatmentById = async (id, tenant_id, role) => {
  try {
    let query, params;

    const hasFullAccess = ["master_admin", "optiva_support"].includes(role);

    if (hasFullAccess) {
      // tenant kısıtı yok
      query = `
        SELECT t.*, 
          tt.name as treatment_type_name,
          p.first_name as patient_first_name, 
          p.last_name as patient_last_name,
          p.identity_number as patient_identity_number,
          u.first_name as doctor_first_name, 
          u.last_name as doctor_last_name
        FROM treatments t
        LEFT JOIN treatment_types tt ON t.treatment_type_id = tt.id
        LEFT JOIN patients p ON t.patient_id = p.id
        LEFT JOIN users u ON t.doctor_id = u.id
        WHERE t.id = $1
      `;
      params = [id];
    } else {
      query = `
        SELECT t.*, 
          tt.name as treatment_type_name,
          p.first_name as patient_first_name, 
          p.last_name as patient_last_name,
          p.identity_number as patient_identity_number,
          u.first_name as doctor_first_name, 
          u.last_name as doctor_last_name
        FROM treatments t
        LEFT JOIN treatment_types tt ON t.treatment_type_id = tt.id
        LEFT JOIN patients p ON t.patient_id = p.id
        LEFT JOIN users u ON t.doctor_id = u.id
        WHERE t.id = $1 AND t.tenant_id::text = $2::text
      `;
      params = [id, tenant_id];
    }

    const result = await db.query(query, params);

    return result.rows.length ? result.rows[0] : null;

  } catch (error) {
    console.error('Tedavi getirme hatası:', error);
    throw error;
  }
};


// Hastaya göre tedavileri getir
const getTreatmentsByPatient = async (patient_id, tenant_id) => {
  try {
    const query = `
      SELECT t.*, 
        tt.name as treatment_type_name,
        p.first_name as patient_first_name, 
        p.last_name as patient_last_name,
        p.identity_number as patient_identity_number,
        u.first_name as doctor_first_name, 
        u.last_name as doctor_last_name
      FROM treatments t
      LEFT JOIN treatment_types tt ON t.treatment_type_id = tt.id
      LEFT JOIN patients p ON t.patient_id = p.id
      LEFT JOIN users u ON t.doctor_id = u.id
      WHERE t.patient_id = $1 AND t.tenant_id::text = $2::text
      ORDER BY t.created_at DESC
    `;
    
    const result = await db.query(query, [patient_id, tenant_id]);
    return result.rows;
  } catch (error) {
    console.error('Hasta tedavilerini getirme hatası:', error);
    throw error;
  }
};

// Doktora göre tedavileri getir
const getTreatmentsByDoctor = async (doctor_id, tenant_id) => {
  try {
    const query = `
      SELECT t.*, 
        tt.name as treatment_type_name,
        p.first_name as patient_first_name, 
        p.last_name as patient_last_name,
        p.identity_number as patient_identity_number,
        u.first_name as doctor_first_name, 
        u.last_name as doctor_last_name
      FROM treatments t
      LEFT JOIN treatment_types tt ON t.treatment_type_id = tt.id
      LEFT JOIN patients p ON t.patient_id = p.id
      LEFT JOIN users u ON t.doctor_id = u.id
      WHERE t.doctor_id = $1 AND t.tenant_id::text = $2::text
      ORDER BY t.created_at DESC
    `;
    
    const result = await db.query(query, [doctor_id, tenant_id]);
    return result.rows;
  } catch (error) {
    console.error('Doktor tedavilerini getirme hatası:', error);
    throw error;
  }
};

// Duruma göre tedavileri getir
const getTreatmentsByStatus = async (status, tenant_id) => {
  try {
    const query = `
      SELECT t.*, 
        tt.name as treatment_type_name,
        p.first_name as patient_first_name, 
        p.last_name as patient_last_name,
        p.identity_number as patient_identity_number,
        u.first_name as doctor_first_name, 
        u.last_name as doctor_last_name
      FROM treatments t
      LEFT JOIN treatment_types tt ON t.treatment_type_id = tt.id
      LEFT JOIN patients p ON t.patient_id = p.id
      LEFT JOIN users u ON t.doctor_id = u.id
      WHERE t.status = $1 AND t.tenant_id::text = $2::text
      ORDER BY t.created_at DESC
    `;
    
    const result = await db.query(query, [status, tenant_id]);
    return result.rows;
  } catch (error) {
    console.error('Durum bazlı tedavileri getirme hatası:', error);
    throw error;
  }
};

// Tedavi güncelleme
const updateTreatment = async (id, treatmentData, tenant_id, role) => {
  try {
    const updateFields = [];
    const values = [];
    let idx = 1;

    Object.keys(treatmentData).forEach(key => {
      if (treatmentData[key] !== undefined) {
        updateFields.push(`${key} = $${idx}`);
        values.push(treatmentData[key]);
        idx++;
      }
    });

    updateFields.push(`updated_at = CURRENT_TIMESTAMP`);

    let query;

    const hasFullAccess = ["master_admin", "optiva_support"].includes(role);

    if (hasFullAccess) {
      query = `
        UPDATE treatments
        SET ${updateFields.join(', ')}
        WHERE id = $${idx}
        RETURNING *
      `;
      values.push(id);
    } else {
      query = `
        UPDATE treatments
        SET ${updateFields.join(', ')}
        WHERE id = $${idx} AND tenant_id::text = $${idx + 1}::text
        RETURNING *
      `;
      values.push(id, tenant_id);
    }

    const result = await db.query(query, values);
    return result.rows[0] || null;

  } catch (error) {
    console.error("Tedavi güncelleme hatası:", error);
    throw error;
  }
};

// Tedavi durumunu güncelleme
const updateTreatmentStatus = async (id, status, tenant_id) => {
  try {
    const query = `
      UPDATE treatments
      SET status = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2 AND tenant_id::text = $3::text
      RETURNING *
    `;
    
    const result = await db.query(query, [status, id, tenant_id]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return result.rows[0];
  } catch (error) {
    console.error('Tedavi durumu güncelleme hatası:', error);
    throw error;
  }
};

// Tedavi silme
const deleteTreatment = async (id, tenant_id, userRole) => {
  try {
    // Material kullanım kaydı varsa sil
    await db.query('DELETE FROM treatment_material_usage WHERE treatment_id = $1', [id]);

    await db.query('DELETE FROM invoice_treatments WHERE treatment_id = $1', [id]);

    let result;

    const hasFullAccess = ['master_admin', 'optiva_support'].includes(userRole);

    if (hasFullAccess) {
      // tenant filtrasyonu olmadan sil
      result = await db.query(
        'DELETE FROM treatments WHERE id = $1 RETURNING *',
        [id]
      );
    } else {
      // normal tenant kontrollü silme
      result = await db.query(
        'DELETE FROM treatments WHERE id = $1 AND tenant_id = $2 RETURNING *',
        [id, tenant_id]
      );
    }

    if (result.rows.length === 0) return null;
    return result.rows[0];

  } catch (error) {
    console.error('Tedavi silme hatası:', error);
    throw error;
  }
};

// Kontrol tarihi yaklaşan tedavileri getir
const getUpcomingControlTreatments = async (days = 7, tenant_id) => {
  try {
    const query = `
      SELECT t.*, 
        tt.name as treatment_type_name,
        p.first_name as patient_first_name, 
        p.last_name as patient_last_name,
        p.identity_number as patient_identity_number,
        u.first_name as doctor_first_name, 
        u.last_name as doctor_last_name
      FROM treatments t
      LEFT JOIN treatment_types tt ON t.treatment_type_id = tt.id
      LEFT JOIN patients p ON t.patient_id = p.id
      LEFT JOIN users u ON t.doctor_id = u.id
      WHERE t.control_date IS NOT NULL 
        AND t.control_date BETWEEN CURRENT_DATE AND (CURRENT_DATE + $1::interval)
        AND t.tenant_id::text = $2::text
      ORDER BY t.control_date ASC
    `;
    
    const result = await db.query(query, [`${days} days`, tenant_id]);
    return result.rows;
  } catch (error) {
    console.error('Yaklaşan kontrolleri getirme hatası:', error);
    throw error;
  }
};

// Hasta için tedavi raporu
const getPatientTreatmentReport = async (patient_id, tenant_id) => {
  try {
    const query = `
      SELECT 
        p.id as patient_id,
        p.first_name as patient_first_name,
        p.last_name as patient_last_name,
        p.identity_number as patient_identity_number,
        COUNT(t.id) as total_treatments,
        COUNT(CASE WHEN t.status = 'completed' THEN 1 END) as completed_treatments,
        COUNT(CASE WHEN t.status = 'planned' THEN 1 END) as planned_treatments,
        COUNT(CASE WHEN t.status = 'in-progress' THEN 1 END) as in_progress_treatments,
        SUM(t.price) as total_price,
        MIN(t.treatment_date) as first_treatment_date,
        MAX(t.treatment_date) as last_treatment_date
      FROM patients p
      LEFT JOIN treatments t ON p.id = t.patient_id AND t.tenant_id::text = p.tenant_id::text
      WHERE p.id = $1 AND p.tenant_id::text = $2::text
      GROUP BY p.id, p.first_name, p.last_name, p.identity_number
    `;
    
    const result = await db.query(query, [patient_id, tenant_id]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return result.rows[0];
  } catch (error) {
    console.error('Hasta tedavi raporu hatası:', error);
    throw error;
  }
};

// Tamamlanmış tedaviler raporu
const getCompletedTreatmentsReport = async (start_date, end_date, tenant_id) => {
  try {
    const query = `
      SELECT 
        t.id,
        t.patient_id,
        p.first_name as patient_first_name,
        p.last_name as patient_last_name,
        p.identity_number as patient_identity_number,
        t.doctor_id,
        u.first_name as doctor_first_name,
        u.last_name as doctor_last_name,
        t.treatment_type_id,
        tt.name as treatment_type_name,
        t.price,
        t.treatment_date,
        t.description
      FROM treatments t
      LEFT JOIN patients p ON t.patient_id = p.id
      LEFT JOIN users u ON t.doctor_id = u.id
      LEFT JOIN treatment_types tt ON t.treatment_type_id = tt.id
      WHERE t.status = 'completed'
        AND t.treatment_date BETWEEN $1 AND $2
        AND t.tenant_id::text = $3::text
      ORDER BY t.treatment_date DESC
    `;
    
    const result = await db.query(query, [start_date, end_date, tenant_id]);
    return result.rows;
  } catch (error) {
    console.error('Tamamlanmış tedaviler raporu hatası:', error);
    throw error;
  }
};

/****************************/
/* MALZEME KULLANIM İŞLEMLERİ */
/****************************/

const getTreatmentMaterialUsage = async (treatmentId, tenant_id) => {
  try {
    const query = `
      SELECT 
        mu.id,
        mu.treatment_id,
        mu.inventory_id,
        mu.quantity_used,
        mu.unit_price,
        mu.updated_at,
        i.product_name,
        i.quantity as current_quantity,
        i.unit
      FROM treatment_material_usage mu
      INNER JOIN inventory i ON mu.inventory_id = i.id AND i.tenant_id = $2
      INNER JOIN treatments t ON mu.treatment_id = t.id AND t.tenant_id = $2
      WHERE mu.treatment_id = $1
      ORDER BY mu.updated_at DESC
    `;
    
    const result = await db.query(query, [treatmentId, tenant_id]);
    return result.rows;
  } catch (error) {
    console.error('Tedavi malzeme kullanımı getirme hatası:', error);
    throw error;
  }
};

const createMaterialUsage = async (data) => {
  try {
    const query = `
      INSERT INTO treatment_material_usage 
      (treatment_id, inventory_id, quantity_used, unit_price)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `;
    
    const result = await db.query(query, [
      data.treatment_id,
      data.inventory_id,
      data.quantity_used,
      data.unit_price
    ]);
    
    return result.rows[0];
  } catch (error) {
    console.error('Malzeme kullanım kaydı oluşturma hatası:', error);
    throw error;
  }
};

const getTreatmentMaterialCost = async (treatmentId) => {
  try {
    const query = `
      SELECT COALESCE(SUM(quantity_used * unit_price), 0) as total_cost
      FROM treatment_material_usage
      WHERE treatment_id = $1
    `;
    
    const result = await db.query(query, [treatmentId]);
    return parseFloat(result.rows[0]?.total_cost || 0);
  } catch (error) {
    console.error('Tedavi malzeme maliyeti hesaplama hatası:', error);
    throw error;
  }
};

const getMaterialUsageRecord = async (treatmentId, inventoryId) => {
  try {
    const query = `
      SELECT * FROM treatment_material_usage 
      WHERE treatment_id = $1 AND inventory_id = $2
    `;
    const result = await db.query(query, [treatmentId, inventoryId]);
    return result.rows && result.rows.length > 0 ? result.rows[0] : null;
  } catch (error) {
    console.error('getMaterialUsageRecord hatası:', error);
    throw error;
  }
};

const updateMaterialUsage = async (treatmentId, inventoryId, data) => {
  const { quantity_used, unit_price } = data;
  
  try {
    // Kaydı güncelle
    const updateQuery = `
      UPDATE treatment_material_usage 
      SET quantity_used = $1, 
          unit_price = $2, 
          updated_at = NOW()
      WHERE treatment_id = $3 AND inventory_id = $4
    `;
    
    await db.query(updateQuery, [quantity_used, unit_price, treatmentId, inventoryId]);

    // Güncellenmiş veriyi getir
    const selectQuery = `
      SELECT 
        tmu.id,
        tmu.treatment_id,
        tmu.inventory_id,
        tmu.quantity_used,
        tmu.unit_price,
        tmu.updated_at,
        i.product_name,
        i.quantity as available_quantity,
        i.unit
      FROM treatment_material_usage tmu
      JOIN inventory i ON tmu.inventory_id = i.id
      WHERE tmu.treatment_id = $1 AND tmu.inventory_id = $2
    `;
    
    const result = await db.query(selectQuery, [treatmentId, inventoryId]);
    
    return result.rows && result.rows.length > 0 ? result.rows[0] : null;
  } catch (error) {
    console.error('updateMaterialUsage model hatası:', error);
    throw error;
  }
};

const deleteMaterialUsage = async (treatmentId) => {
  try {
    const query = 'DELETE FROM treatment_material_usage WHERE treatment_id = $1';
    const result = await db.query(query, [treatmentId]);
    return result;
  } catch (error) {
    console.error('deleteMaterialUsage hatası:', error);
    throw error;
  }
};

const deleteSingleMaterialUsage = async (treatmentId, inventoryId) => {
  try {
    const query = 'DELETE FROM treatment_material_usage WHERE treatment_id = $1 AND inventory_id = $2 RETURNING *';
    const result = await db.query(query, [treatmentId, inventoryId]);
    return result.rows.length > 0 ? result.rows[0] : null;
  } catch (error) {
    console.error('deleteSingleMaterialUsage hatası:', error);
    throw error;
  }
};

module.exports = {
  // Tedavi tipi işlemleri
  createTreatmentType,
  getAllTreatmentTypes,
  updateTreatmentType,
  deleteTreatmentType,
  
  // Tedavi işlemleri
  createTreatment,
  getAllTreatments,
  getTreatmentById,
  getTreatmentsByPatient,
  getTreatmentsByDoctor,
  getTreatmentsByStatus,
  updateTreatment,
  updateTreatmentStatus,
  deleteTreatment,
  getUpcomingControlTreatments,
  getPatientTreatmentReport,
  getCompletedTreatmentsReport,
  
  // Malzeme kullanım işlemleri
  getTreatmentMaterialUsage,
  createMaterialUsage,
  deleteMaterialUsage,
  deleteSingleMaterialUsage,
  getTreatmentMaterialCost,
  updateMaterialUsage,
  getMaterialUsageRecord
};