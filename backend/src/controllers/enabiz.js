const { validationResult } = require('express-validator');
const {
  sendExam,
  sendDocument,
  retryTransaction
} = require('../services/enabizAdapter');
const {
  findTransactionById
} = require('../models/TransactionLog');
const {
  processFailedTransactions
} = require('../services/retryWorker');

// Helper: req.user'dan güvenli tenant ve user ID alır
const resolveUserTenant = (req) => {
  const tenantId = req.user?.tenant_id || null;
  const userId = req.user?.id || null;
  
  if (!tenantId || !userId) {
     return {
        tenantId: null, 
        userId: null, 
        error: 'Kimlik doğrulama bilgisi eksik (tenant_id veya user_id)'
     };
  }
  return { tenantId, userId, error: null };
};

const sendExamController = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Kimlik doğrulama bilgisi bulunamadı'
      });
    }
    
    const { tenantId, userId, error } = resolveUserTenant(req);
    if (error) {
        return res.status(401).json({ success: false, message: error });
    }

    // YENİ: Kullanıcının Authorization Header'ını al
    const authorizationHeader = req.headers.authorization;
    
    const { examinationId, patientId, examData } = req.body;
    
    // 3. Validasyon
    if (!examinationId || !patientId) {
      return res.status(400).json({
        success: false,
        message: 'examinationId ve patientId zorunludur'
      });
    }
    
    console.log(`[EnabizController] sendExam başlatılıyor... Tenant ID: ${tenantId}, User ID: ${userId}`);

    const result = await sendExam({
      examinationId,
      patientId,
      tenantId: tenantId,
      userId: userId,   
      examData,
      authorizationHeader // <-- Adapter'a token'ı ilet
    });

    if (result.success) {
        return res.status(200).json({
            success: true,
            message: result.message,
            transactionId: result.transactionId
        });
    } else {
        // Adaptörden gelen başarısız cevabı (örn: API tarafında success:false)
        return res.status(202).json({ 
            success: false, 
            message: result.message, 
            transactionId: result.transactionId 
        });
    }


  } catch (error) {
    console.error('[EnabizController] sendExam hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Muayene gönderilirken beklenmedik bir hata oluştu',
      error: error.message
    });
  }
};

/**
 * Doküman gönder
 * POST /api/enabiz/send-document
 */
const sendDocumentController = async (req, res) => {
  try {
    // 1. Kimlik doğrulama kontrolü
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Kimlik doğrulama bilgisi bulunamadı'
      });
    }
    
    // 2. Tenant ve Kullanıcı ID'yi güvenli olarak al
    const { tenantId, userId, error } = resolveUserTenant(req);
    if (error) {
        return res.status(401).json({ success: false, message: error });
    }

    // YENİ: Kullanıcının Authorization Header'ını al
    const authorizationHeader = req.headers.authorization;

    const { documentId, patientId, documentData } = req.body;
    
    // 3. Validasyon
    if (!documentId || !patientId) {
      return res.status(400).json({
        success: false,
        message: 'documentId ve patientId zorunludur'
      });
    }
    
    console.log(`[EnabizController] sendDocument başlatılıyor... Tenant ID: ${tenantId}, User ID: ${userId}`);


    // 4. Adapter'ı çağır
    const result = await sendDocument({
      documentId,
      patientId,
      tenantId: tenantId,
      userId: userId,     
      documentData,
      authorizationHeader // <-- Adapter'a token'ı ilet
    });

    // 5. Cevap
    if (result.success) {
        return res.status(200).json({
            success: true,
            message: result.message,
            transactionId: result.transactionId
        });
    } else {
        return res.status(202).json({ 
            success: false, 
            message: result.message, 
            transactionId: result.transactionId 
        });
    }

  } catch (error) {
    console.error('[EnabizController] sendDocument hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Doküman gönderilirken beklenmedik bir hata oluştu',
      error: error.message
    });
  }
};

const getTransactionStatusController = async (req, res) => {
  try {
    if (!req.user) {
        return res.status(401).json({
            success: false,
            message: 'Kimlik doğrulama bilgisi bulunamadı'
        });
    }

    const { transactionId } = req.params;

    const transaction = await findTransactionById(transactionId, req.user.tenant_id); 

    if (!transaction || transaction.tenant_id !== req.user.tenant_id) {
      return res.status(404).json({
        success: false,
        message: 'Transaction bulunamadı veya erişim yetkiniz yok'
      });
    }

    // Response içeriği temizlendi
    return res.status(200).json({
      success: true,
      data: {
        id: transaction.transaction_id,
        status: transaction.status,
        operationType: transaction.operation_type,
        retryCount: transaction.retry_count,
        createdAt: transaction.created_at,
        updatedAt: transaction.updated_at,
      }
    });

  } catch (error) {
    console.error('[EnabizController] getTransactionStatus hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Transaction sorgulanırken bir hata oluştu',
      error: error.message
    });
  }
};

const retryTransactionController = async (req, res) => {
  try {
    if (!req.user) {
        return res.status(401).json({
            success: false,
            message: 'Kimlik doğrulama bilgisi bulunamadı'
        });
    }
    
    const { transactionId } = req.params;

    const transaction = await findTransactionById(transactionId, req.user.tenant_id);
    if (!transaction || transaction.tenant_id !== req.user.tenant_id) {
        return res.status(403).json({
            success: false,
            message: 'Erişim reddedildi. Transaction size ait değil.'
        });
    }

    const result = await retryTransaction(transactionId);

    return res.status(200).json({
      success: result.success,
      message: result.message || 'Retry işlemi tamamlandı',
      status: result.status,
      retryCount: result.retryCount
    });

  } catch (error) {
    console.error('[EnabizController] retryTransaction hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Manuel Retry yapılamadı',
      error: error.message
    });
  }
};

const processRetriesController = async (req, res) => {
  try {
    if (!req.user) {
         return res.status(401).json({
            success: false,
            message: 'Kimlik doğrulama bilgisi bulunamadı'
         });
    }

    // Role kontrolü kaldırıldı - tüm authenticated kullanıcılar çalıştırabilir
    const results = await processFailedTransactions();
    
    return res.status(200).json({
      success: true,
      message: 'Başarısız transaction\'ların toplu retry işlemi tamamlandı',
      results
    });
  } catch (error) {
    console.error('[EnabizController] processRetries hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Toplu Retry işlemi başarısız oldu',
      error: error.message
    });
  }
};

module.exports = {
  sendExamController,
  sendDocumentController,
  getTransactionStatusController,
  retryTransactionController,
  processRetriesController
};