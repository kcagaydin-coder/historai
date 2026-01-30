const db = require('../config/db');

// Belge oluşturma
const createDocument = async (documentData) => {
  const {
    tenant_id,
    patient_id,
    name,
    type,
    file_path,
    file_type,
    file_size,
    description,
    uploaded_by
  } = documentData;

  const query = `
    INSERT INTO patient_documents (
      tenant_id, patient_id, name, type, file_path, file_type, 
      file_size, description, uploaded_by
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    RETURNING *
  `;

  const values = [
    tenant_id, patient_id, name, type, file_path, file_type,
    file_size, description, uploaded_by
  ];

  try {
    const result = await db.query(query, values);
    return result.rows[0];
  } catch (error) {
    console.error('Belge oluşturma hatası:', error);
    throw error;
  }
};

// Hastaya göre belgeleri getir
const getDocumentsByPatient = async (patient_id, tenant_id, userRole) => {
  try {
    let query = `
      SELECT d.*, 
        u.first_name || ' ' || u.last_name as uploader_name
      FROM patient_documents d
      LEFT JOIN users u ON d.uploaded_by = u.id
      WHERE d.patient_id = $1
    `;
    
    const params = [patient_id];
    
    // Master admin ve optiva_support değilse tenant kontrolü yap
    const hasFullAccess = ['master_admin', 'optiva_support'].includes(userRole);

    if (!hasFullAccess && tenant_id) {
      query += ` AND d.tenant_id = $2`;
      params.push(tenant_id);
    }
    
    query += ' ORDER BY d.created_at DESC';
    
    const result = await db.query(query, params);
    return result.rows;
  } catch (error) {
    console.error('Belgeleri getirme hatası:', error);
    throw error;
  }
};

// ID'ye göre belge getir
const getDocumentById = async (id, tenant_id, userRole) => {
  try {
    let query = `
      SELECT d.*, 
        u.first_name || ' ' || u.last_name as uploader_name,
        p.first_name || ' ' || p.last_name as patient_name
      FROM patient_documents d
      LEFT JOIN users u ON d.uploaded_by = u.id
      LEFT JOIN patients p ON d.patient_id = p.id
      WHERE d.id = $1
    `;
    
    const params = [id];
    
    // Master admin ve optiva_support değilse tenant kontrolü yap
    const hasFullAccess = ['master_admin', 'optiva_support'].includes(userRole);

    if (!hasFullAccess && tenant_id) {
      query += ` AND d.tenant_id = $2`;
      params.push(tenant_id);
    }
    
    const result = await db.query(query, params);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return result.rows[0];
  } catch (error) {
    console.error('Belge getirme hatası:', error);
    throw error;
  }
};

// Belge güncelle (metadata)
const updateDocument = async (id, updateData, tenant_id, userRole) => {
  const { name, description } = updateData;
  
  const fields = [];
  const values = [];
  let paramIndex = 1;

  if (name !== undefined) {
    fields.push(`name = $${paramIndex}`);
    values.push(name);
    paramIndex++;
  }

  if (description !== undefined) {
    fields.push(`description = $${paramIndex}`);
    values.push(description);
    paramIndex++;
  }

  fields.push(`updated_at = CURRENT_TIMESTAMP`);

  let query = `
    UPDATE patient_documents
    SET ${fields.join(', ')}
    WHERE id = $${paramIndex}
  `;
  
  values.push(id);
  
  // Master admin ve optiva_support değilse tenant kontrolü yap
  const hasFullAccess = ['master_admin', 'optiva_support'].includes(userRole);

  if (!hasFullAccess && tenant_id) {
    paramIndex++;
    query += ` AND tenant_id = $${paramIndex}`;
    values.push(tenant_id);
  }
  
  query += ' RETURNING *';

  try {
    const result = await db.query(query, values);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return result.rows[0];
  } catch (error) {
    console.error('Belge güncelleme hatası:', error);
    throw error;
  }
};

// Belge sil
const deleteDocument = async (id, tenant_id, userRole) => {
  try {
    let query = 'DELETE FROM patient_documents WHERE id = $1';
    const params = [id];
    
    // Master admin ve optiva_support değilse tenant kontrolü yap
    const hasFullAccess = ['master_admin', 'optiva_support'].includes(userRole);

    if (!hasFullAccess && tenant_id) {
      query += ' AND tenant_id = $2';
      params.push(tenant_id);
    }
    
    query += ' RETURNING file_path';
    
    const result = await db.query(query, params);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return result.rows[0];
  } catch (error) {
    console.error('Belge silme hatası:', error);
    throw error;
  }
};

// Tüm belgeleri getir (tenant_id'ye göre)
const getAllDocuments = async (tenant_id, userRole) => {
  try {
    let query = `
      SELECT d.*, 
        u.first_name || ' ' || u.last_name as uploader_name,
        p.first_name || ' ' || p.last_name as patient_name
      FROM patient_documents d
      LEFT JOIN users u ON d.uploaded_by = u.id
      LEFT JOIN patients p ON d.patient_id = p.id
    `;
    
    const params = [];
    
    // Master admin ve optiva_support değilse tenant kontrolü yap
    const hasFullAccess = ['master_admin', 'optiva_support'].includes(userRole);

    if (!hasFullAccess && tenant_id) {
      query += ` WHERE d.tenant_id = $1`;
      params.push(tenant_id);
    }
    
    query += ' ORDER BY d.created_at DESC';
    
    const result = await db.query(query, params);
    return result.rows;
  } catch (error) {
    console.error('Tüm belgeleri getirme hatası:', error);
    throw error;
  }
};

module.exports = {
  createDocument,
  getDocumentsByPatient,
  getDocumentById,
  updateDocument,
  deleteDocument,
  getAllDocuments
};