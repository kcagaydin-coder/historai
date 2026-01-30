const db = require('../config/db');

// Destek belgesi yükle
const uploadDocument = async (data) => {
  const query = `
    INSERT INTO support_documents (
      support_id, tenant_id, file_name, file_path, 
      file_type, file_size, description
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING *
  `;
  
  const values = [
    data.support_id,
    data.tenant_id,
    data.file_name,
    data.file_path,
    data.file_type,
    data.file_size,
    data.description || null
  ];

  const result = await db.query(query, values);
  return result.rows[0];
};

// Belirli destek talebinin tüm belgelerini getir
const getDocumentsBySupportId = async (support_id, tenant_id) => {
  const query = `
    SELECT * FROM support_documents 
    WHERE support_id = $1 AND tenant_id = $2 
    ORDER BY created_at DESC
  `;
  const result = await db.query(query, [support_id, tenant_id]);
  return result.rows;
};

// ID'ye göre belge getir
const getDocumentById = async (id, tenant_id) => {
  const query = `
    SELECT * FROM support_documents 
    WHERE id = $1 AND tenant_id = $2
  `;
  const result = await db.query(query, [id, tenant_id]);
  return result.rows[0];
};

// Belge sil
const deleteDocument = async (id, tenant_id) => {
  const query = `
    DELETE FROM support_documents 
    WHERE id = $1 AND tenant_id = $2 
    RETURNING *
  `;
  const result = await db.query(query, [id, tenant_id]);
  return result.rows[0];
};

// Tüm belgeleri getir (tenant bazlı)
const getAllDocuments = async (tenant_id) => {
  const query = `
    SELECT sd.*, s.title as support_title 
    FROM support_documents sd
    LEFT JOIN support s ON sd.support_id = s.id
    WHERE sd.tenant_id = $1
    ORDER BY sd.created_at DESC
  `;
  const result = await db.query(query, [tenant_id]);
  return result.rows;
};

module.exports = {
  uploadDocument,
  getDocumentsBySupportId,
  getDocumentById,
  deleteDocument,
  getAllDocuments
};