const db = require('../config/db');
const { ROLES } = require('../config/permissions'); 

const SUPER_ADMIN_ROLES = [ROLES.MASTER_ADMIN, ROLES.OPTIVA_SUPPORT];

const getTenantCondition = (userRole, tenant_id, paramIndex) => {
  // Eğer kullanıcı SUPER_ADMIN rollerinden biriyse, tenant_id koşulunu atla.
  if (SUPER_ADMIN_ROLES.includes(userRole)) {
    return { condition: '', values: [] };
  }
  return { condition: `tp.tenant_id::text = $${paramIndex}::text`, values: [tenant_id] };
};

// Tüm tedavi planlarını getir (tenant_id'ye göre)
const getAllTreatmentPlans = async (tenant_id, userRole) => {
  try {
    console.log('🔍 getAllTreatmentPlans - tenant_id:', tenant_id, 'userRole:', userRole);
    
    // Koşul ve değerleri al
    const { condition, values } = getTenantCondition(userRole, tenant_id, 1);
    
    const query = `
      SELECT tp.*, 
        p.first_name as patient_first_name,
        p.last_name as patient_last_name,
        p.identity_number as patient_identity_number,
        tt.name as treatment_type_name,
        pm.name as payment_method_name,
        u.first_name as created_by_first_name,
        u.last_name as created_by_last_name
      FROM treatment_plans tp
      LEFT JOIN patients p ON tp.patient_id = p.id
      LEFT JOIN treatment_types tt ON tp.treatment_type_id = tt.id
      LEFT JOIN payment_methods pm ON tp.payment_method_id = pm.id
      LEFT JOIN users u ON tp.created_by = u.id
      ${condition ? 'WHERE ' + condition : ''}
      ORDER BY tp.created_at DESC
    `;
    
    const res = await db.query(query, values);
    console.log('✅ Bulunan tedavi planı sayısı:', res.rows.length);
    return res.rows;
  } catch (error) {
    console.error('❌ Tedavi planlarını getirme hatası:', error);
    throw error;
  }
};

// ID'ye göre tedavi planı getir (tenant_id kontrolü ile)
const getTreatmentPlanById = async (id, tenant_id, userRole) => {
  try {
    // Koşul ve değerleri al. id zaten 1. parametre olduğu için tenant_id'nin indeksi 2'den başlar.
    const { condition, values } = getTenantCondition(userRole, tenant_id, 2);
    
    const queryValues = [id, ...values];

    const query = `
      SELECT tp.*, 
        p.first_name as patient_first_name,
        p.last_name as patient_last_name,
        p.identity_number as patient_identity_number,
        tt.name as treatment_type_name,
        pm.name as payment_method_name,
        u.first_name as created_by_first_name,
        u.last_name as created_by_last_name
      FROM treatment_plans tp
      LEFT JOIN patients p ON tp.patient_id = p.id
      LEFT JOIN treatment_types tt ON tp.treatment_type_id = tt.id
      LEFT JOIN payment_methods pm ON tp.payment_method_id = pm.id
      LEFT JOIN users u ON tp.created_by = u.id
      WHERE tp.id = $1 ${condition ? 'AND ' + condition : ''}
    `;
    
    const res = await db.query(query, queryValues);
    return res.rows[0];
  } catch (error) {
    console.error('Tedavi planı getirme hatası:', error);
    throw error;
  }
};

// Hastaya göre tedavi planlarını getir
const getTreatmentPlansByPatient = async (patient_id, tenant_id, userRole) => {
  try {
    const { condition, values } = getTenantCondition(userRole, tenant_id, 2);
    
    const queryValues = [patient_id, ...values];

    const query = `
      SELECT tp.*, 
        p.first_name as patient_first_name,
        p.last_name as patient_last_name,
        p.identity_number as patient_identity_number,
        tt.name as treatment_type_name,
        pm.name as payment_method_name,
        u.first_name as created_by_first_name,
        u.last_name as created_by_last_name
      FROM treatment_plans tp
      LEFT JOIN patients p ON tp.patient_id = p.id
      LEFT JOIN treatment_types tt ON tp.treatment_type_id = tt.id
      LEFT JOIN payment_methods pm ON tp.payment_method_id = pm.id
      LEFT JOIN users u ON tp.created_by = u.id
      WHERE tp.patient_id = $1 ${condition ? 'AND ' + condition : ''}
      ORDER BY tp.created_at DESC
    `;
    
    const res = await db.query(query, queryValues);
    return res.rows;
  } catch (error) {
    console.error('Hasta tedavi planlarını getirme hatası:', error);
    throw error;
  }
};

// Duruma göre tedavi planlarını getir
const getTreatmentPlansByStatus = async (status, tenant_id, userRole) => {
  try {
    const { condition, values } = getTenantCondition(userRole, tenant_id, 2);
    
    const queryValues = [status, ...values];

    const query = `
      SELECT tp.*, 
        p.first_name as patient_first_name,
        p.last_name as patient_last_name,
        p.identity_number as patient_identity_number,
        tt.name as treatment_type_name,
        pm.name as payment_method_name,
        u.first_name as created_by_first_name,
        u.last_name as created_by_last_name
      FROM treatment_plans tp
      LEFT JOIN patients p ON tp.patient_id = p.id
      LEFT JOIN treatment_types tt ON tp.treatment_type_id = tt.id
      LEFT JOIN payment_methods pm ON tp.payment_method_id = pm.id
      LEFT JOIN users u ON tp.created_by = u.id
      WHERE tp.status = $1 ${condition ? 'AND ' + condition : ''}
      ORDER BY tp.created_at DESC
    `;
    
    const res = await db.query(query, queryValues);
    return res.rows;
  } catch (error) {
    console.error('Durum bazlı tedavi planlarını getirme hatası:', error);
    throw error;
  }
};

// Yeni tedavi planı oluştur (tenant_id zorunlu kalır, tüm rollerde)
const createTreatmentPlan = async (planData) => {
  const { 
    tenant_id,
    patient_id, 
    treatment_type_id, 
    treatment_date, 
    tooth_number, 
    status, 
    price, 
    discount, 
    payment_method_id, 
    notes, 
    created_by 
  } = planData;

  const original_price = price;
  const discount_percentage = discount || 0;
  const final_price = original_price - (original_price * discount_percentage / 100);

  try {
    const query = `
      INSERT INTO treatment_plans 
        (tenant_id, patient_id, treatment_type_id, treatment_date, tooth_number, status, 
         original_price, discount_percentage, final_price, payment_method_id, notes, created_by) 
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) 
      RETURNING *
    `;
    
    const res = await db.query(query, [
      tenant_id,
      patient_id, 
      treatment_type_id, 
      treatment_date, 
      tooth_number, 
      status, 
      original_price, 
      discount_percentage, 
      final_price, 
      payment_method_id, 
      notes, 
      created_by
    ]);

    return res.rows[0];
  } catch (error) {
    console.error('Tedavi planı oluşturma hatası:', error);
    throw error;
  }
};

// Tedavi planı güncelle (tenant_id zorunlu kalır, tüm rollerde)
const updateTreatmentPlan = async (id, planData, tenant_id) => {
  const { 
    treatment_date, 
    tooth_number, 
    status, 
    price, 
    discount, 
    payment_method_id, 
    notes 
  } = planData;

  const original_price = price;
  const discount_percentage = discount || 0;
  const final_price = original_price - (original_price * discount_percentage / 100);

  try {
    const query = `
      UPDATE treatment_plans 
      SET treatment_date = $1, 
          tooth_number = $2, 
          status = $3, 
          original_price = $4, 
          discount_percentage = $5, 
          final_price = $6, 
          payment_method_id = $7, 
          notes = $8, 
          updated_at = NOW()
      WHERE id = $9 AND tenant_id::text = $10::text
      RETURNING *
    `;
    
    const res = await db.query(query, [
      treatment_date, 
      tooth_number, 
      status, 
      original_price, 
      discount_percentage, 
      final_price, 
      payment_method_id, 
      notes, 
      id,
      tenant_id
    ]);

    if (res.rows.length === 0) {
      return null;
    }

    return res.rows[0];
  } catch (error) {
    console.error('Tedavi planı güncelleme hatası:', error);
    throw error;
  }
};

// Tedavi planı sil (tenant_id zorunlu kalır, tüm rollerde)
const deleteTreatmentPlan = async (id, tenant_id) => {
  try {
    const query = 'DELETE FROM treatment_plans WHERE id = $1 AND tenant_id::text = $2::text RETURNING *';
    const res = await db.query(query, [id, tenant_id]);
    
    if (res.rows.length === 0) {
      return null;
    }
    
    return res.rows[0];
  } catch (error) {
    console.error('Tedavi planı silme hatası:', error);
    throw error;
  }
};

// Tedavi planı durumunu güncelle (tenant_id zorunlu kalır, tüm rollerde)
const updateTreatmentPlanStatus = async (id, status, tenant_id) => {
  try {
    const query = `
      UPDATE treatment_plans 
      SET status = $1, updated_at = NOW()
      WHERE id = $2 AND tenant_id::text = $3::text
      RETURNING *
    `;
    
    const res = await db.query(query, [status, id, tenant_id]);
    
    if (res.rows.length === 0) {
      return null;
    }
    
    return res.rows[0];
  } catch (error) {
    console.error('Tedavi planı durumu güncelleme hatası:', error);
    throw error;
  }
};

module.exports = {
  getAllTreatmentPlans,
  getTreatmentPlanById,
  getTreatmentPlansByPatient,
  getTreatmentPlansByStatus,
  createTreatmentPlan,
  updateTreatmentPlan,
  deleteTreatmentPlan,
  updateTreatmentPlanStatus
};