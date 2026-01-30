const db = require('../config/db');

// Yeni transaction log oluştur
const createTransactionLog = async (data) => {
  const query = `
    INSERT INTO transaction_logs 
      (tenant_id, user_id, operation_type, request_payload, status, retry_count, auth_token)
    VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING *
  `;
  
  const values = [
    data.tenantId,
    data.userId,
    data.operationType,
    JSON.stringify(data.requestPayload),
    data.status || 'pending',
    data.retryCount || 0,
    data.authToken || null  // Token'ı kaydet
  ];
  
  const result = await db.query(query, values);
  return result.rows[0];
};

// Tüm transaction logları (tenant bazlı)
const getAllTransactionLogs = async (tenant_id) => {
  const query = `
    SELECT * FROM transaction_logs 
    WHERE tenant_id = $1 
    ORDER BY created_at DESC
  `;
  const result = await db.query(query, [tenant_id]);
  return result.rows;
};

// ID'ye göre transaction log getir (tenant bazlı)
const getTransactionLogById = async (transaction_id, tenant_id) => {
  const query = `
    SELECT * FROM transaction_logs 
    WHERE transaction_id = $1 AND tenant_id = $2
  `;
  const result = await db.query(query, [transaction_id, tenant_id]);
  return result.rows[0];
};

// Transaction ID ile getir (tenant kontrolü olmadan - retry worker için)
const findTransactionById = async (transaction_id) => {
  const query = `
    SELECT * FROM transaction_logs
    WHERE transaction_id = $1
  `;
  
  const result = await db.query(query, [transaction_id]);
  return result.rows[0];
};

// Transaction'ı güncelle - response geldiğinde (tenant bazlı)
const updateTransactionResponse = async (transaction_id, data, tenant_id) => {
  const query = `
    UPDATE transaction_logs 
    SET response_payload = $1, 
        status = $2, 
        updated_at = CURRENT_TIMESTAMP
    WHERE transaction_id = $3 AND tenant_id = $4
    RETURNING *
  `;
  
  const values = [
    JSON.stringify(data.responsePayload), 
    data.status, 
    transaction_id,
    tenant_id
  ];
  
  const result = await db.query(query, values);
  return result.rows[0];
};

// Transaction'ı güncelle - tenant kontrolü olmadan (retry worker için)
const updateTransactionResponseWithoutTenant = async (transaction_id, data) => {
  const query = `
    UPDATE transaction_logs 
    SET response_payload = $1, 
        status = $2, 
        updated_at = CURRENT_TIMESTAMP
    WHERE transaction_id = $3
    RETURNING *
  `;
  
  const values = [
    JSON.stringify(data.responsePayload), 
    data.status, 
    transaction_id
  ];
  
  const result = await db.query(query, values);
  return result.rows[0];
};

// Retry count'u artır
const incrementRetryCount = async (transaction_id) => {
  const query = `
    UPDATE transaction_logs 
    SET retry_count = retry_count + 1,
        updated_at = CURRENT_TIMESTAMP
    WHERE transaction_id = $1
    RETURNING *
  `;
  
  const result = await db.query(query, [transaction_id]);
  return result.rows[0];
};

// Retry edilecek transaction'ları getir (tüm tenant'lar - retry worker için)
const getFailedTransactions = async (maxRetryCount = 3) => {
  const query = `
    SELECT * FROM transaction_logs
    WHERE status = 'failed' 
      AND retry_count < $1
      AND auth_token IS NOT NULL
    ORDER BY created_at ASC
  `;
  
  const result = await db.query(query, [maxRetryCount]);
  return result.rows;
};

// Status'e göre transaction'ları getir (tenant bazlı)
const getTransactionsByStatus = async (status, tenant_id) => {
  const query = `
    SELECT * FROM transaction_logs
    WHERE status = $1 AND tenant_id = $2
    ORDER BY created_at DESC
  `;
  const result = await db.query(query, [status, tenant_id]);
  return result.rows;
};

// Operation type'a göre transaction'ları getir (tenant bazlı)
const getTransactionsByOperationType = async (operation_type, tenant_id) => {
  const query = `
    SELECT * FROM transaction_logs
    WHERE operation_type = $1 AND tenant_id = $2
    ORDER BY created_at DESC
  `;
  const result = await db.query(query, [operation_type, tenant_id]);
  return result.rows;
};

// Transaction sil (tenant bazlı)
const deleteTransactionLog = async (transaction_id, tenant_id) => {
  const query = `
    DELETE FROM transaction_logs 
    WHERE transaction_id = $1 AND tenant_id = $2 
    RETURNING transaction_id
  `;
  const result = await db.query(query, [transaction_id, tenant_id]);
  return result.rows[0];
};

module.exports = {
  createTransactionLog,
  getAllTransactionLogs,
  getTransactionLogById,
  findTransactionById,
  updateTransactionResponse,
  updateTransactionResponseWithoutTenant,
  incrementRetryCount,
  getFailedTransactions,
  getTransactionsByStatus,
  getTransactionsByOperationType,
  deleteTransactionLog
};