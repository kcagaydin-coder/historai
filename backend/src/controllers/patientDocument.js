const { validationResult } = require('express-validator');
const documentModel = require('../models/patientDocument');
const patientModel = require('../models/patient');
const logService = require('../services/logService');
const fs = require('fs').promises;
const path = require('path');

// Belge yükle
const uploadDocument = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Dosya yüklenmedi'
      });
    }

    const { patient_id, name, description } = req.body;
    const tenant_id = req.user.tenant_id;
    const uploaded_by = req.user.id;

    // Hasta kontrolü
    const patient = await patientModel.getPatientById(patient_id, tenant_id, req.user.role);
    if (!patient) {
      // Yüklenen dosyayı sil
      await fs.unlink(req.file.path);
      return res.status(404).json({
        success: false,
        message: 'Hasta bulunamadı'
      });
    }

    // Dosya türünü belirle
    const fileType = req.file.mimetype.startsWith('image/') ? 'image' : 'document';

    const documentData = {
      tenant_id,
      patient_id,
      name,
      type: fileType,
      file_path: req.file.path,
      file_type: req.file.mimetype,
      file_size: req.file.size,
      description,
      uploaded_by
    };

    const document = await documentModel.createDocument(documentData);

    // Log kaydı
    await logService.logActivity({
      tenant_id: req.user.tenant_id,
      user_id: req.user.id,
      action_type: 'create_patient_document', // Log listenize uygun bir tip seçin
      action_details: { filename: req.file.filename },
      target_id: patient_id,
      target_type: 'patient'
    });

    res.status(201).json({
      success: true,
      message: 'Belge başarıyla yüklendi',
      data: document
    });
  } catch (error) {
    console.error('Belge yükleme hatası:', error);
    
    // Hata durumunda dosyayı sil
    if (req.file) {
      try {
        await fs.unlink(req.file.path);
      } catch (unlinkError) {
        console.error('Dosya silme hatası:', unlinkError);
      }
    }
    
    res.status(500).json({
      success: false,
      message: 'Belge yüklenirken bir hata oluştu',
      error: error.message
    });
  }
};

// Hastaya göre belgeleri getir
const getDocumentsByPatient = async (req, res) => {
  try {
    const { patientId } = req.params;
    const tenant_id = req.user.tenant_id;

    // Hasta kontrolü
    const patient = await patientModel.getPatientById(patientId, tenant_id, req.user.role);
    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Hasta bulunamadı'
      });
    }

    const documents = await documentModel.getDocumentsByPatient(
      patientId,
      tenant_id,
      req.user.role
    );

    res.status(200).json({
      success: true,
      count: documents.length,
      data: documents
    });
  } catch (error) {
    console.error('Belgeleri getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Belgeler getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// ID'ye göre belge getir
const getDocumentById = async (req, res) => {
  try {
    const { id } = req.params;
    const tenant_id = req.user.tenant_id;

    const document = await documentModel.getDocumentById(id, tenant_id, req.user.role);

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Belge bulunamadı'
      });
    }

    res.status(200).json({
      success: true,
      data: document
    });
  } catch (error) {
    console.error('Belge getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Belge getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Belge güncelle (metadata)
const updateDocument = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { id } = req.params;
    const { name, description } = req.body;
    const tenant_id = req.user.tenant_id;

    const updatedDocument = await documentModel.updateDocument(
      id,
      { name, description },
      tenant_id,
      req.user.role
    );

    if (!updatedDocument) {
      return res.status(404).json({
        success: false,
        message: 'Belge bulunamadı veya güncelleme yetkisi yok'
      });
    }

    // Log kaydı
    await logService.logActivity({
      tenant_id: req.user.tenant_id,
      user_id: req.user.id,
      action_type: 'update_patient_document', // Log listenize uygun bir tip seçin
      action_details: { 
        document_id: id, 
        updated_filename: updatedDocument.name 
      },
      target_id: updatedDocument.patient_id,
      target_type: 'patient'
    });

    res.status(200).json({
      success: true,
      message: 'Belge başarıyla güncellendi',
      data: updatedDocument
    });
  } catch (error) {
    console.error('Belge güncelleme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Belge güncellenirken bir hata oluştu',
      error: error.message
    });
  }
};

// Belge sil
const deleteDocument = async (req, res) => {
  try {
    const { id } = req.params;
    const tenant_id = req.user.tenant_id;

    const deletedDocument = await documentModel.deleteDocument(id, tenant_id, req.user.role);

    if (!deletedDocument) {
      return res.status(404).json({
        success: false,
        message: 'Belge bulunamadı veya silme yetkisi yok'
      });
    }

    // Dosyayı fiziksel olarak sil
    try {
      await fs.unlink(deletedDocument.file_path);
    } catch (fileError) {
      console.error('Dosya silme hatası:', fileError);
      // Dosya silinmese bile devam et
    }

    // Log kaydı
    await logService.logActivity({
      tenant_id: req.user.tenant_id,
      user_id: req.user.id,
      action_type: 'delete_patient_document',
      action_details: { 
        document_id: id, 
        deleted_filename: deletedDocument.name 
      },
      target_id: deletedDocument.patient_id, 
      target_type: 'patient'
    });

    res.status(200).json({
      success: true,
      message: 'Belge başarıyla silindi'
    });
  } catch (error) {
    console.error('Belge silme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Belge silinirken bir hata oluştu',
      error: error.message
    });
  }
};

// Belge görüntüle/indir
const viewDocument = async (req, res) => {
  try {
    const { id } = req.params;
    const tenant_id = req.user.tenant_id;
    const { download } = req.query;

    const document = await documentModel.getDocumentById(id, tenant_id, req.user.role);

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Belge bulunamadı'
      });
    }

    // Dosya var mı kontrol et
    try {
      await fs.access(document.file_path);
    } catch {
      return res.status(404).json({
        success: false,
        message: 'Dosya sistemde bulunamadı'
      });
    }

    // Content-Type ayarla
    res.setHeader('Content-Type', document.file_type);
    
    // İndirme mi yoksa görüntüleme mi?
    if (download === 'true') {
      // Dosya ismini güvenli hale getiriyoruz (Türkçe karakter desteği için)
      const safeName = encodeURIComponent(document.name);
      res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${safeName}`);
    } else {
      const safeName = encodeURIComponent(document.name);
      res.setHeader('Content-Disposition', `inline; filename*=UTF-8''${safeName}`);
    }

    // Dosyayı gönder
    res.sendFile(path.resolve(document.file_path));
  } catch (error) {
    console.error('Belge görüntüleme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Belge görüntülenirken bir hata oluştu',
      error: error.message
    });
  }
};

// Tüm belgeleri getir
const getAllDocuments = async (req, res) => {
  try {
    const tenant_id = req.user.tenant_id;

    const documents = await documentModel.getAllDocuments(tenant_id, req.user.role);

    res.status(200).json({
      success: true,
      count: documents.length,
      data: documents
    });
  } catch (error) {
    console.error('Tüm belgeleri getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Belgeler getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

module.exports = {
  uploadDocument,
  getDocumentsByPatient,
  getDocumentById,
  updateDocument,
  deleteDocument,
  viewDocument,
  getAllDocuments
};