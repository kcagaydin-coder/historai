const axios = require('axios');
const {
  createTransactionLog,
  updateTransactionResponseWithoutTenant,
  incrementRetryCount,
  findTransactionById
} = require('../models/TransactionLog');

const ENABIZ_BASE_URL = process.env.ENABIZ_BASE_URL || 'http://localhost:5001/mock-enabiz';
const MAX_RETRY_COUNT = 3;

// Helper fonksiyon: Payload'u güvenli şekilde ayrıştırır
const parsePayload = (payload) => {
    if (typeof payload === 'string') {
        try {
            return JSON.parse(payload);
        } catch (e) {
            console.error('[EnabizAdapter] Payload ayrıştırma hatası:', e.message);
            throw new Error('Transaction Payload geçersiz JSON formatında.');
        }
    } else if (typeof payload === 'object' && payload !== null) {
        // Zaten ayrıştırılmış bir obje ise doğrudan kullan
        return payload;
    }
    throw new Error('Transaction Payload geçersiz bir veri tipinde.');
};

const sendExam = async ({ examinationId, patientId, tenantId, userId, examData, authorizationHeader }) => { 
  let transactionLog;

  try {
    // 1. Transaction log oluştur
    transactionLog = await createTransactionLog({
      tenantId,
      userId,
      operationType: 'send_exam',
      requestPayload: { examinationId, patientId, examData },
      status: 'pending',
      retryCount: 0,
      authToken: authorizationHeader
    });

    console.log(`[EnabizAdapter] Muayene gönderiliyor... Transaction ID: ${transactionLog.transaction_id}`);

    // 2. E-Nabız API'sine istek at (Kullanıcı token'ı ile)
    const response = await axios.post(`${ENABIZ_BASE_URL}/exam`, {
      examinationId,
      patientId,
      examData
    }, {
      timeout: 10000,
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': authorizationHeader || ''
      }
    });

    if (response.data.success) {
      await updateTransactionResponseWithoutTenant(transactionLog.transaction_id, {
        responsePayload: response.data,
        status: 'success'
      });

      console.log(`✅ Muayene başarıyla gönderildi. E-Nabız ID: ${response.data.enabizId}`);

      return {
        success: true,
        message: 'Muayene başarıyla E-Nabız\'a gönderildi',
        transactionId: transactionLog.transaction_id,
        enabizId: response.data.enabizId
      };
    } else {
      await updateTransactionResponseWithoutTenant(transactionLog.transaction_id, {
        responsePayload: response.data,
        status: 'failed'
      });

      console.warn(`⚠️ E-Nabız muayene gönderimi başarısız: ${response.data.message}`);

      return {
        success: false,
        message: response.data.message || 'Muayene gönderilemedi',
        transactionId: transactionLog.transaction_id
      };
    }

  } catch (error) {
    console.error('[EnabizAdapter] Muayene gönderme hatası:', error.message);

    if (transactionLog) {
      await updateTransactionResponseWithoutTenant(transactionLog.transaction_id, {
        responsePayload: { 
          error: error.message,
          code: error.code,
          status: error.response?.status
        },
        status: 'failed'
      });
    }

    return {
      success: false,
      message: 'Muayene gönderilemedi, retry yapılacak',
      transactionId: transactionLog?.transaction_id,
      error: error.message
    };
  }
};

const sendDocument = async ({ documentId, patientId, tenantId, userId, documentData, authorizationHeader }) => {
  let transactionLog;

  try {
    // 1. Transaction log oluştur
    transactionLog = await createTransactionLog({
      tenantId,
      userId,
      operationType: 'send_document',
      requestPayload: { documentId, patientId, documentData },
      status: 'pending',
      retryCount: 0,
      authToken: authorizationHeader
    });

    console.log(`[EnabizAdapter] Doküman gönderiliyor... Transaction ID: ${transactionLog.transaction_id}`);

    const response = await axios.post(`${ENABIZ_BASE_URL}/document`, {
      documentId,
      patientId,
      documentData
    }, {
      timeout: 10000,
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': authorizationHeader || ''
      }
    });

    if (response.data.success) {
      await updateTransactionResponseWithoutTenant(transactionLog.transaction_id, {
        responsePayload: response.data,
        status: 'success'
      });

      console.log(`✅ Doküman başarıyla gönderildi. E-Nabız ID: ${response.data.enabizId}`);

      return {
        success: true,
        message: 'Doküman başarıyla E-Nabız\'a gönderildi',
        transactionId: transactionLog.transaction_id,
        enabizId: response.data.enabizId
      };
    } else {
      await updateTransactionResponseWithoutTenant(transactionLog.transaction_id, {
        responsePayload: response.data,
        status: 'failed'
      });

      console.warn(`⚠️ E-Nabız doküman gönderimi başarısız: ${response.data.message}`);

      return {
        success: false,
        message: response.data.message || 'Doküman gönderilemedi',
        transactionId: transactionLog.transaction_id
      };
    }

  } catch (error) {
    console.error('[EnabizAdapter] Doküman gönderme hatası:', error.message);

    if (transactionLog) {
      await updateTransactionResponseWithoutTenant(transactionLog.transaction_id, {
        responsePayload: { 
          error: error.message,
          code: error.code,
          status: error.response?.status
        },
        status: 'failed'
      });
    }

    return {
      success: false,
      message: 'Doküman gönderilemedi, retry yapılacak',
      transactionId: transactionLog?.transaction_id,
      error: error.message
    };
  }
};

const retryTransaction = async (transactionId) => {
  try {
    const transaction = await findTransactionById(transactionId);

    if (!transaction) {
      return {
        success: false,
        message: 'Transaction bulunamadı'
      };
    }

    // Max retry kontrolü
    if (transaction.retry_count >= MAX_RETRY_COUNT) {
      return {
        success: false,
        message: `Maximum retry sayısına (${MAX_RETRY_COUNT}) ulaşıldı`,
        status: 'max_retry_reached',
        retryCount: transaction.retry_count
      };
    }

    // Retry count artır
    await incrementRetryCount(transactionId);

    console.log(`[EnabizAdapter] Retry başlatılıyor... Transaction: ${transactionId}, Retry: ${transaction.retry_count + 1}`);

    const requestPayload = parsePayload(transaction.request_payload); 
    let result;

    const headers = { 
      'Content-Type': 'application/json',
      'Authorization': transaction.auth_token || '' // <-- Kaydedilen token'ı kullan
    };
    
    if (transaction.operation_type === 'send_exam') {
      const response = await axios.post(`${ENABIZ_BASE_URL}/exam`, {
        examinationId: requestPayload.examinationId,
        patientId: requestPayload.patientId,
        examData: requestPayload.examData
      }, {
        timeout: 10000,
        headers
      });

      result = response.data;

    } else if (transaction.operation_type === 'send_document') {
      const response = await axios.post(`${ENABIZ_BASE_URL}/document`, {
        documentId: requestPayload.documentId,
        patientId: requestPayload.patientId,
        documentData: requestPayload.documentData
      }, {
        timeout: 10000,
        headers 
      });

      result = response.data;
    }

    if (result.success) {
      await updateTransactionResponseWithoutTenant(transactionId, {
        responsePayload: result,
        status: 'success'
      });

      console.log(`✅ Retry başarılı. Transaction: ${transactionId}`);

      return {
        success: true,
        message: 'Retry başarılı',
        status: 'success',
        retryCount: transaction.retry_count + 1
      };
    } else {
      await updateTransactionResponseWithoutTenant(transactionId, {
        responsePayload: result,
        status: 'failed'
      });

      console.warn(`⚠️ Retry başarısız. Transaction: ${transactionId}`);

      return {
        success: false,
        message: result.message || 'Retry başarısız',
        status: 'failed',
        retryCount: transaction.retry_count + 1
      };
    }

  } catch (error) {
    console.error('[EnabizAdapter] Retry hatası:', error.message);

    await updateTransactionResponseWithoutTenant(transactionId, {
      responsePayload: { 
        error: error.message,
        code: error.code 
      },
      status: 'failed'
    });

    return {
      success: false,
      message: 'Retry sırasında hata oluştu',
      error: error.message
    };
  }
};

module.exports = {
  sendExam,
  sendDocument,
  retryTransaction
};