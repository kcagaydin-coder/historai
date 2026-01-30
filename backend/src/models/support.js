const db = require('../config/db');

// ---------------- Support ----------------

// Yeni destek sayfası oluştur
const createSupport = async (data) => {
  const query = `
    INSERT INTO support (tenant_id, title, content, category, status, priority, assigned_to, created_by)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
    RETURNING *
  `;
  const values = [
    data.tenant_id,
    data.title,
    data.content,
    data.category || null,
    data.status || 'open',
    data.priority || 'medium',
    data.assigned_to || 'Unassigned',
    data.created_by || null
  ];

  const result = await db.query(query, values);
  return result.rows[0];
};

// Tüm destek sayfaları (tenant bazlı)
const getAllSupports = async (tenant_id) => {
  const query = `SELECT * FROM support WHERE tenant_id = $1 ORDER BY created_at DESC`;
  const result = await db.query(query, [tenant_id]);
  return result.rows;
};

// ID'ye göre destek sayfası (tenant bazlı)
const getSupportById = async (id, tenant_id) => {
  const query = `SELECT * FROM support WHERE id = $1 AND tenant_id = $2`;
  const result = await db.query(query, [id, tenant_id]);
  return result.rows[0];
};

// Güncelle (tenant bazlı)
const updateSupport = async (id, data, tenant_id) => {
  // Mevcut destek kaydını al (tenant kontrolü ile)
  const existingSupport = await db.query(
    `SELECT * FROM support WHERE id = $1 AND tenant_id = $2`, 
    [id, tenant_id]
  );
  if (!existingSupport.rows[0]) return null;

  const currentReplies = existingSupport.rows[0].replies || [];

  // Yeni gelen replies varsa ekle
  const newReplies = data.replies || [];
  const mergedReplies = [...currentReplies, ...newReplies];

  const query = `
    UPDATE support
    SET title = $1,
        content = $2,
        category = $3,
        status = $4,
        priority = $5,
        assigned_to = $6,
        replies = $7,
        updated_at = NOW()
    WHERE id = $8 AND tenant_id = $9
    RETURNING *
  `;
  const values = [
    data.title,
    data.content,
    data.category,
    data.status,
    data.priority,
    data.assigned_to,
    JSON.stringify(mergedReplies),
    id,
    tenant_id
  ];

  const result = await db.query(query, values);
  return result.rows[0];
};

// Sil (tenant bazlı)
const deleteSupport = async (id, tenant_id) => {
  const query = `DELETE FROM support WHERE id = $1 AND tenant_id = $2 RETURNING id`;
  const result = await db.query(query, [id, tenant_id]);
  return result.rows[0]; 
};

// ---------------- FAQ (Tenant ID YOK) ----------------

// Yeni SSS oluştur
const createFaq = async (data) => {
  const query = `
    INSERT INTO faq (question, answer, category)
    VALUES ($1,$2,$3)
    RETURNING *
  `;
  const values = [
    data.question,
    data.answer,
    data.category || null
  ];

  const result = await db.query(query, values);
  return result.rows[0];
};

// Tüm SSS kayıtları (tenant yok)
const getAllFaqs = async () => {
  const query = `SELECT * FROM faq ORDER BY created_at DESC`;
  const result = await db.query(query);
  return result.rows;
};

// ID'ye göre SSS getir (tenant yok)
const getFaqById = async (id) => {
  const query = `SELECT * FROM faq WHERE id = $1`;
  const result = await db.query(query, [id]);
  return result.rows[0];
};

// Güncelle (tenant yok)
const updateFaq = async (id, data) => {
  const query = `
    UPDATE faq
    SET question = $1, answer = $2, category = $3
    WHERE id = $4
    RETURNING *
  `;
  const values = [data.question, data.answer, data.category, id];
  const result = await db.query(query, values);
  return result.rows[0];
};

// Sil (tenant yok)
const deleteFaq = async (id) => {
  const query = `DELETE FROM faq WHERE id = $1 RETURNING id`;
  const result = await db.query(query, [id]);
  return result.rows[0];
};

// Tüm kategorileri getir (tenant yok)
const getSupportCategories = async () => {
  const result = await db.query(
    'SELECT id, name FROM support_categories ORDER BY name'
  );
  return result.rows;
};

// Tüm destek atananları (tenant yok)
const getSupportAssignees = async () => {
  const result = await db.query(
    'SELECT id, full_name, role FROM support_assignees ORDER BY full_name'
  );
  return result.rows;
};

module.exports = {
  createSupport,
  getAllSupports,
  getSupportById,
  updateSupport,
  deleteSupport,
  createFaq,
  getAllFaqs,
  getFaqById,
  updateFaq,
  deleteFaq,
  getSupportCategories,
  getSupportAssignees
};