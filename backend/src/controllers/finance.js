const { validationResult } = require('express-validator');
const financeModel = require('../models/finance');
const patientModel = require('../models/patient');
const logService = require('../services/logService');
const { maskFinanceData, maskInvoiceData } = require('../middleware/dataMasking');

// Tüm faturaları getir
const getAllInvoices = async (req, res) => {
  try {
    const { role, tenant_id } = req.user;

    // Master admin ve optiva_support tüm faturaları görebilir
    const canViewAllInvoices = ['master_admin', 'optiva_support'].includes(role);

    const invoices = await financeModel.getAllInvoices(
      canViewAllInvoices ? null : tenant_id,
      role
    );   

    const maskedInvoices = invoices.map(invoice => 
      maskInvoiceData(invoice, role)
    );

    res.status(200).json({
      success: true,
      count: maskedInvoices.length, 
      data: maskedInvoices
    });
  } catch (error) {
    console.error('Faturaları getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Faturalar getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// ID'ye göre fatura getir
const getInvoiceById = async (req, res) => {
  try {
    const tenant_id = req.user.tenant_id;
    const invoice = await financeModel.getInvoiceById(req.params.id, tenant_id);
    
    if (!invoice) {
      return res.status(404).json({
        success: false,
        message: 'Fatura bulunamadı'
      });
    }
    const maskedInvoice = maskInvoiceData(invoice, role);


    res.status(200).json({
      success: true,
      data: maskedInvoice
    });
  } catch (error) {
    console.error('Fatura getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Fatura getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Hastaya göre fatura getir
const getInvoicesByPatient = async (req, res) => {
  try {
    const tenant_id = req.user.tenant_id;
    const invoices = await financeModel.getInvoicesByPatient(req.params.patient_id, tenant_id);
    
    res.status(200).json({
      success: true,
      count: invoices.length,
      data: invoices
    });
  } catch (error) {
    console.error('Hasta faturalarını getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Hasta faturaları getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Duruma göre fatura getir
const getInvoicesByStatus = async (req, res) => {
  try {
    const tenant_id = req.user.tenant_id;
    const invoices = await financeModel.getInvoicesByStatus(req.params.status, tenant_id);
    
    res.status(200).json({
      success: true,
      count: invoices.length,
      data: invoices
    });
  } catch (error) {
    console.error('Durum bazlı faturaları getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Durum bazlı faturalar getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Tarih aralığına göre fatura getir
const getInvoicesByDateRange = async (req, res) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  const { start_date, end_date } = req.body;
  const tenant_id = req.user.tenant_id;
  
  try {
    const invoices = await financeModel.getInvoicesByDateRange(start_date, end_date, tenant_id);
    
    res.status(200).json({
      success: true,
      count: invoices.length,
      data: invoices
    });
  } catch (error) {
    console.error('Tarih aralığına göre faturaları getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Tarih aralığına göre faturalar getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Vadesi geçmiş faturaları getir
const getOverdueInvoices = async (req, res) => {
  try {
    const tenant_id = req.user.tenant_id;
    const invoices = await financeModel.getOverdueInvoices(tenant_id);
    
    res.status(200).json({
      success: true,
      count: invoices.length,
      data: invoices
    });
  } catch (error) {
    console.error('Vadesi geçmiş faturaları getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Vadesi geçmiş faturalar getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Yeni fatura oluştur
const createInvoice = async (req, res) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  try {
    const invoiceData = {
      patient_id: req.body.patient_id,
      invoice_date: req.body.invoice_date,
      due_date: req.body.due_date,
      total_amount: req.body.total_amount,
      discount: req.body.discount,
      tax: req.body.tax,
      notes: req.body.notes,
      status: req.body.status,
      user_id: req.user.id,
      tenant_id: req.user.tenant_id,
      treatments: req.body.treatments,
      paid_amount: req.body.paid_amount,
      payment_method: req.body.payment_method
    };
    
    const invoice = await financeModel.createInvoice(invoiceData);

    // Oluşturulan faturanın tüm detaylarını getir
    const createdInvoice = await financeModel.getInvoiceById(invoice.id, req.user.tenant_id);

    let patientIdentityNumber = null;
    let patientName = 'Bilinmeyen Hasta';

    try {
      const finalPatientId = createdInvoice.patient_id;
      const patient = await patientModel.getPatientById(finalPatientId, req.user.tenant_id);
      if (patient) {
        patientIdentityNumber = patient.identity_number;
        patientName = `${patient.first_name} ${patient.last_name}`;
      }
    } catch (patientError) {
      console.error('❌ Hasta bilgisi alınamadı:', patientError);
    }

    await logService.logActivity({
      tenant_id: createdInvoice.tenant_id,
      user_id: req.user.id,
      action_type: 'create_invoice',
      action_details: {
        patient_id: createdInvoice.patient_id,
        patient_name: patientName,
        identity_number: patientIdentityNumber,
        doctor_id: createdInvoice.doctor_id,
        invoice_id:createdInvoice.id,
      },
      target_id: createdInvoice.id,
      target_type: 'invoice',
      ip_address: req.ip || req.connection.remoteAddress,
      user_agent: req.headers['user-agent']
    });

    
    res.status(201).json({
      success: true,
      data: createdInvoice
    });
  } catch (error) {
    console.error('Fatura oluşturma hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Fatura oluşturulurken bir hata oluştu',
      error: error.message
    });
  }
};

// Fatura güncelle
const updateInvoice = async (req, res) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array(),
    });
  }

  try {
    // 1️⃣ Giriş yapan kullanıcı bilgisi (JWT'den alınır)
    const user_id = req.user?.id;
    const tenant_id = req.user?.tenant_id;

    const invoiceExists = await financeModel.getInvoiceById(req.params.id, tenant_id);

    if (!invoiceExists) {
      return res.status(404).json({
        success: false,
        message: "Fatura bulunamadı",
      });
    }

    const invoiceData = { user_id, tenant_id };

    const allowedFields = [
      "patient_id",
      "invoice_date",
      "due_date",
      "total_amount",
      "discount",
      "tax",
      "notes",
      "status",
      "treatments",
      "paid_amount",
      "payment_method",
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        invoiceData[field] = req.body[field];
      }
    });

    const invoice = await financeModel.updateInvoice(req.params.id, invoiceData, tenant_id);

    const updatedInvoice = await financeModel.getInvoiceById(req.params.id, tenant_id);

    let patientIdentityNumber = null;
    let patientName = 'Bilinmeyen Hasta';

    try {
      const finalPatientId = updatedInvoice.patient_id;
      const patient = await patientModel.getPatientById(finalPatientId, tenant_id);
      if (patient) {
        patientIdentityNumber = patient.identity_number;
        patientName = `${patient.first_name} ${patient.last_name}`;
      }
    } catch (patientError) {
      console.error('❌ Hasta bilgisi alınamadı:', patientError);
    }

    await logService.logActivity({
      tenant_id: updatedInvoice.tenant_id,
      user_id: req.user.id,
      action_type: 'update_invoice',
      action_details: {
        patient_id: updatedInvoice.patient_id,
        patient_name: patientName,
        identity_number: patientIdentityNumber,
        doctor_id: updatedInvoice.doctor_id,
        invoice_id: updatedInvoice.id,
      },
      target_id: updatedInvoice.id,
      target_type: 'invoice',
      ip_address: req.ip || req.connection.remoteAddress,
      user_agent: req.headers['user-agent']
    });

    res.status(200).json({
      success: true,
      data: updatedInvoice,
    });
  } catch (error) {
    console.error("Fatura güncelleme hatası:", error);
    res.status(500).json({
      success: false,
      message: "Fatura güncellenirken bir hata oluştu",
      error: error.message,
    });
  }
};

// Fatura durumu güncelle
const updateInvoiceStatus = async (req, res) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  try {
    const tenant_id = req.user.tenant_id;
    const invoiceExists = await financeModel.getInvoiceById(req.params.id, tenant_id);
    
    if (!invoiceExists) {
      return res.status(404).json({
        success: false,
        message: 'Fatura bulunamadı'
      });
    }
    
    const { status } = req.body;
    
    if (!status) {
      return res.status(400).json({
        success: false,
        message: 'Durum alanı zorunludur'
      });
    }
    
    const validStatuses = ['pending', 'partially_paid', 'paid', 'cancelled'];
    
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Geçersiz durum değeri. Geçerli değerler: pending, partially_paid, paid, cancelled'
      });
    }
    
    const invoice = await financeModel.updateInvoiceStatus(req.params.id, status, tenant_id);
    
    res.status(200).json({
      success: true,
      data: invoice
    });
  } catch (error) {
    console.error('Fatura durumu güncelleme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Fatura durumu güncellenirken bir hata oluştu',
      error: error.message
    });
  }
};

// Fatura sil
const deleteInvoice = async (req, res) => {
  try {
    const tenant_id = req.user.tenant_id;
    const invoiceExists = await financeModel.getInvoiceById(req.params.id, tenant_id);
    
    if (!invoiceExists) {
      return res.status(404).json({
        success: false,
        message: 'Fatura bulunamadı'
      });
    }
    
    const invoice = await financeModel.deleteInvoice(req.params.id, tenant_id);

    let patientIdentityNumber = null;
    let patientName = 'Bilinmeyen Hasta';

    try {
      const finalPatientId = invoice.patient_id;
      const patient = await patientModel.getPatientById(finalPatientId, tenant_id);
      if (patient) {
        patientIdentityNumber = patient.identity_number;
        patientName = `${patient.first_name} ${patient.last_name}`;
      }
    } catch (patientError) {
      console.error('❌ Hasta bilgisi alınamadı:', patientError);
    }

    await logService.logActivity({
      tenant_id: invoice.tenant_id,
      user_id: req.user.id,
      action_type: 'delete_invoice',
      action_details: {
        patient_id: invoice.patient_id,
        patient_name: patientName,
        identity_number: patientIdentityNumber,
        doctor_id: invoice.doctor_id,
        invoice_id: invoice.id,
      },
      target_id: invoice.id,
      target_type: 'invoice',
      ip_address: req.ip || req.connection.remoteAddress,
      user_agent: req.headers['user-agent']
    });
    
    res.status(200).json({
      success: true,
      message: 'Fatura başarıyla silindi',
      data: invoice
    });
  } catch (error) {
    console.error('Fatura silme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Fatura silinirken bir hata oluştu',
      error: error.message
    });
  }
};

// Yeni ödeme oluştur
const createPayment = async (req, res) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  try {
    const paymentData = {
      invoice_id: req.body.invoice_id,
      amount: req.body.amount,
      payment_date: req.body.payment_date,
      payment_method: req.body.payment_method,
      reference: req.body.reference,
      notes: req.body.notes,
      user_id: req.user.id,
      tenant_id: req.user.tenant_id
    };
    
    const payment = await financeModel.createPayment(paymentData);
    
    const updatedInvoice = await financeModel.getInvoiceById(payment.invoice_id, req.user.tenant_id);
    
    res.status(201).json({
      success: true,
      data: {
        payment,
        invoice: updatedInvoice
      }
    });
  } catch (error) {
    console.error('Ödeme oluşturma hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Ödeme oluşturulurken bir hata oluştu',
      error: error.message
    });
  }
};

// ID'ye göre ödeme getir
const getPaymentById = async (req, res) => {
  try {
    const tenant_id = req.user.tenant_id;
    const payment = await financeModel.getPaymentById(req.params.id, tenant_id);
    
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Ödeme bulunamadı'
      });
    }
    
    res.status(200).json({
      success: true,
      data: payment
    });
  } catch (error) {
    console.error('Ödeme getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Ödeme getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Faturaya göre ödeme getir
const getPaymentsByInvoice = async (req, res) => {
  try {
    const tenant_id = req.user.tenant_id;
    const payments = await financeModel.getPaymentsByInvoice(req.params.invoice_id, tenant_id);
    
    res.status(200).json({
      success: true,
      count: payments.length,
      data: payments
    });
  } catch (error) {
    console.error('Fatura ödemelerini getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Fatura ödemeleri getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Tarih aralığına göre ödeme getir
const getPaymentsByDateRange = async (req, res) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  const { start_date, end_date } = req.body;
  const tenant_id = req.user.tenant_id;
  
  try {
    const payments = await financeModel.getPaymentsByDateRange(start_date, end_date, tenant_id);
    
    res.status(200).json({
      success: true,
      count: payments.length,
      data: payments
    });
  } catch (error) {
    console.error('Tarih aralığına göre ödemeleri getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Tarih aralığına göre ödemeler getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Ödeme güncelle
const updatePayment = async (req, res) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  try {
    const tenant_id = req.user.tenant_id;
    const paymentExists = await financeModel.getPaymentById(req.params.id, tenant_id);
    
    if (!paymentExists) {
      return res.status(404).json({
        success: false,
        message: 'Ödeme bulunamadı'
      });
    }
    
    const paymentData = {};
    
    const allowedFields = ['amount', 'payment_date', 'payment_method', 'reference', 'notes'];
    
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        paymentData[field] = req.body[field];
      }
    });
    
    const payment = await financeModel.updatePayment(req.params.id, paymentData, tenant_id);
    
    const updatedInvoice = await financeModel.getInvoiceById(payment.invoice_id, tenant_id);
    
    res.status(200).json({
      success: true,
      data: {
        payment,
        invoice: updatedInvoice
      }
    });
  } catch (error) {
    console.error('Ödeme güncelleme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Ödeme güncellenirken bir hata oluştu',
      error: error.message
    });
  }
};

// Ödeme sil
const deletePayment = async (req, res) => {
  try {
    const tenant_id = req.user.tenant_id;
    const paymentExists = await financeModel.getPaymentById(req.params.id, tenant_id);
    
    if (!paymentExists) {
      return res.status(404).json({
        success: false,
        message: 'Ödeme bulunamadı'
      });
    }
    
    const invoice_id = paymentExists.invoice_id;
    const payment = await financeModel.deletePayment(req.params.id, tenant_id);
    
    const updatedInvoice = await financeModel.getInvoiceById(invoice_id, tenant_id);
    
    res.status(200).json({
      success: true,
      message: 'Ödeme başarıyla silindi',
      data: {
        payment,
        invoice: updatedInvoice
      }
    });
  } catch (error) {
    console.error('Ödeme silme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Ödeme silinirken bir hata oluştu',
      error: error.message
    });
  }
};

// Gelir raporu oluştur
const getIncomeReport = async (req, res) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  const { start_date, end_date } = req.body;
  const tenant_id = req.user.tenant_id;
  
  try {
    const report = await financeModel.getIncomeReport(start_date, end_date, tenant_id);
    
    res.status(200).json({
      success: true,
      data: report
    });
  } catch (error) {
    console.error('Gelir raporu oluşturma hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Gelir raporu oluşturulurken bir hata oluştu',
      error: error.message
    });
  }
};

// Finansal özet getir
const getFinancialSummary = async (req, res) => {
  try {
    const tenant_id = req.user.tenant_id;
    const summary = await financeModel.getFinancialSummary(tenant_id);
    
    res.status(200).json({
      success: true,
      data: summary
    });
  } catch (error) {
    console.error('Finansal özet getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Finansal özet getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

const addTransaction = async (req, res) => {
  try {
    const { 
      type,
      amount,
      date,
      description,
      category,
      payment_method,
      status,
      related_id,
      notes,
      tax_rate,
      discount,
      net_amount
    } = req.body;

    if (!type || !amount) {
      return res.status(400).json({ success: false, message: 'Eksik alanlar var' });
    }
    const tenant_id = req.user.tenant_id;

    const transaction = await financeModel.addTransaction({
      type,
      amount,
      date,
      description,
      category,
      payment_method,
      status,
      related_id,
      notes,
      tax_rate,
      discount,
      net_amount,
      tenant_id: req.user.tenant_id
    });  
    
    let patientIdentityNumber = null;
    let patientName = 'Bilinmeyen Hasta';

    try {
      const finalPatientId = related_id || transaction.related_id;
      const patient = await patientModel.getPatientById(finalPatientId, tenant_id);
      if (patient) {
        patientIdentityNumber = patient.identity_number;
        patientName = `${patient.first_name} ${patient.last_name}`;
      }
    } catch (patientError) {
      console.error('❌ Hasta bilgisi alınamadı:', patientError);
    }

    await logService.logActivity({
      tenant_id: transaction.tenant_id,
      user_id: req.user.id,
      action_type: 'create_transaction',
      action_details: {
        patient_id: transaction.related_id,
        patient_name: patientName,
        identity_number: patientIdentityNumber,
        doctor_id: transaction.doctor_id,
      },
      target_id: transaction.id,
      target_type: 'transaction',
      ip_address: req.ip || req.connection.remoteAddress,
      user_agent: req.headers['user-agent']
    });

    res.status(201).json({
      success: true,
      message: 'İşlem başarıyla eklendi',
      data: transaction
    });
  } catch (error) {
    console.error('İşlem ekleme hatası:', error);
    res.status(500).json({ success: false, message: 'Sunucu hatası', error: error.message });
  }
};

const getTransactions = async (req, res) => {
  try {
    const { tenant_id, role } = req.user;

    const transactions = await financeModel.getTransactions(tenant_id, role);

    const maskedTransactions = transactions.map(transaction => 
      maskFinanceData(transaction, role)
    );

    res.status(200).json({
      success: true,
      count: maskedTransactions.length,
      data: maskedTransactions
    });
  } catch (error) {
    console.error('İşlemler getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'İşlemler getirilirken hata oluştu',
      error: error.message
    });
  }
};

const deleteTransaction = async (req, res) => {
  const id = Number(req.params.id);
  if (!id) return res.status(400).json({ success: false, message: 'Geçersiz ID' });

  try {
    const tenant_id = req.user.tenant_id;
    const deletedTransaction = await financeModel.deleteTransaction(id, tenant_id, req.user.role);

    let patientIdentityNumber = null;
    let patientName = 'Bilinmeyen Hasta';

    try {
      const finalPatientId = deletedTransaction.related_id;
      const patient = await patientModel.getPatientById(finalPatientId, tenant_id, req.user.role);
      if (patient) {
        patientIdentityNumber = patient.identity_number;
        patientName = `${patient.first_name} ${patient.last_name}`;
      }
    } catch (patientError) {
      console.error('❌ Hasta bilgisi alınamadı:', patientError);
    }

    await logService.logActivity({
      tenant_id: deletedTransaction.tenant_id,
      user_id: req.user.id,
      action_type: 'delete_transaction',
      action_details: {
        patient_id: deletedTransaction.related_id,
        patient_name: patientName,
        identity_number: patientIdentityNumber,
        doctor_id: deletedTransaction.doctor_id,
      },
      target_id: deletedTransaction.id,
      target_type: 'transaction',
      ip_address: req.ip || req.connection.remoteAddress,
      user_agent: req.headers['user-agent']
    });
    if (!deletedTransaction) {
      return res.status(404).json({ success: false, message: 'İşlem bulunamadı' });
    }
    return res.json({ success: true, data: deletedTransaction });
  } catch (err) {
    console.error('İşlem silme hatası:', err);
    return res.status(500).json({ success: false, message: 'Sunucu hatası', error: err.message });
  }
};

const updateTransaction = async (req, res) => {
  const id = Number(req.params.id);
  if (!id) return res.status(400).json({ success: false, message: 'Geçersiz ID' });

  try {
    const tenant_id = req.user.tenant_id;
    const transactionExists = await financeModel.getTransactionById(id, tenant_id, req.user.role);
    if (!transactionExists) {
      return res.status(404).json({ success: false, message: 'İşlem bulunamadı' });
    }

    const transactionData = {};
    const allowedFields = [
      'type',
      'amount',
      'date',
      'description',
      'category',
      'payment_method',
      'status',
      'related_id',
      'notes',
      'tax_rate',
      'discount',
      'net_amount'
    ];

    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        transactionData[field] = req.body[field];
      }
    });

    const updatedTransaction = await financeModel.updateTransaction(id, transactionData, tenant_id, req.user.role);
    
    let patientIdentityNumber = null;
    let patientName = 'Bilinmeyen Hasta';

    try {
      const finalPatientId = req.body.related_id || updatedTransaction.related_id;
      const patient = await patientModel.getPatientById(finalPatientId, tenant_id, req.user.role);
      if (patient) {
        patientIdentityNumber = patient.identity_number;
        patientName = `${patient.first_name} ${patient.last_name}`;
      }
    } catch (patientError) {
      console.error('❌ Hasta bilgisi alınamadı:', patientError);
    }

    await logService.logActivity({
      tenant_id: updatedTransaction.tenant_id,
      user_id: req.user.id,
      action_type: 'update_transaction',
      action_details: {
        patient_id: updatedTransaction.related_id,
        patient_name: patientName,
        identity_number: patientIdentityNumber,
        doctor_id: updatedTransaction.doctor_id,
      },
      target_id: updatedTransaction.id,
      target_type: 'transaction',
      ip_address: req.ip || req.connection.remoteAddress,
      user_agent: req.headers['user-agent']
    });

    res.status(200).json({
      success: true,
      message: 'İşlem başarıyla güncellendi',
      data: updatedTransaction
    });
  } catch (error) {
    console.error('İşlem güncelleme hatası:', error);
    res.status(500).json({ success: false, message: 'Sunucu hatası', error: error.message });
  }
};

const getTransactionById = async (req, res) => {
  try {
    const { id } = req.params;
    const tenant_id = req.user.tenant_id;
    const transaction = await financeModel.getTransactionById(Number(id), tenant_id, req.user.role);
    if (!transaction) {
      return res.status(404).json({ success: false, message: 'İşlem bulunamadı' });
    }
    const maskedTransaction = maskFinanceData(transaction, role);

    res.status(200).json({ success: true, data: maskedTransaction });
  } catch (error) {
    console.error('Transaction get error:', error);
    res.status(500).json({ success: false, message: 'İşlem alınamadı', error: error.message });
  }
};

const getTransactionCategories = async (req, res) => {
  try {
    const { tenant_id, role } = req.user;

    const categories = await financeModel.getTransactionCategories(tenant_id, role);

    res.status(200).json({ success: true, data: categories });
  } catch (error) {
    console.error('Kategori alma hatası:', error);
    res.status(500).json({ success: false, message: 'Kategoriler alınamadı', error: error.message });
  }
};

// const getPaymentMethods = async (req, res) => {
//   try {
//     const tenant_id = req.user.tenant_id;
//     const role = req.user.role;

//     const methods = await financeModel.getPaymentMethods(tenant_id, role);

//     res.status(200).json({ 
//       success: true, 
//       data: methods 
//     });
//   } catch (error) {
//     console.error('Payment methods error:', error);
//     res.status(500).json({ 
//       success: false, 
//       message: 'Ödeme yöntemleri alınamadı', 
//       error: error.message 
//     });
//   }
// };

// ödeme türünde tenant komntrolü yapma
const getPaymentMethods = async (req, res) => {
  try {
    const userRole = req.user.role;
    const methods = await financeModel.getPaymentMethods(userRole);

    res.status(200).json({ 
      success: true, 
      data: methods 
    });
  } catch (error) {
    console.error('Payment methods error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Ödeme yöntemleri alınamadı', 
      error: error.message 
    });
  }
};

const getAllTransactions = async (req, res) => {
  try {
    const userRole = req.user.role;
    const tenant_id = req.user.tenant_id;

    // Master admin ve optiva_support tüm işlemleri görebilir
    const canViewAllTransactions = ['master_admin', 'optiva_support'].includes(userRole);

    const AllTransactions = await financeModel.getAllTransactions(
      canViewAllTransactions ? null : tenant_id,
      userRole
    );
    const maskedTransactions = AllTransactions.map(transaction => 
      maskFinanceData(transaction, role)
    );
    
    res.status(200).json({
      success: true,
      count: maskedTransactions.length,
      data: maskedTransactions
    });
  } catch (error) {
    console.error('Ödemeleri getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Ödemeler getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

module.exports = {
  getAllInvoices,
  getInvoiceById,
  getInvoicesByPatient,
  getInvoicesByStatus,
  getInvoicesByDateRange,
  getOverdueInvoices,
  createInvoice,
  updateInvoice,
  updateInvoiceStatus,
  deleteInvoice,
  createPayment,
  getPaymentById,
  getPaymentsByInvoice,
  getPaymentsByDateRange,
  updatePayment,
  deletePayment,
  getIncomeReport,
  getFinancialSummary,
  addTransaction,
  getTransactions,
  deleteTransaction,
  updateTransaction,
  getTransactionById,
  getTransactionCategories,
  getPaymentMethods,
  getAllTransactions
};