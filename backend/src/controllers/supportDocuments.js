const supportDocumentsModel = require('../models/supportDocuments');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Multer yapılandırması
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/support_documents';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|pdf|doc|docx|xls|xlsx/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error('Sadece resim, PDF ve Office dosyaları yüklenebilir!'));
  }
};

const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: fileFilter
});

// Belge yükle
const uploadDocument = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Dosya yüklenmedi'
      });
    }

    const tenant_id = req.user.tenant_id;
    const { support_id, description } = req.body;

    if (!support_id) {
      // Yüklenen dosyayı sil
      fs.unlinkSync(req.file.path);
      return res.status(400).json({
        success: false,
        message: 'Destek talebi ID gereklidir'
      });
    }

    const documentData = {
      support_id: parseInt(support_id),
      tenant_id,
      file_name: req.file.originalname,
      file_path: req.file.path,
      file_type: req.file.mimetype,
      file_size: req.file.size,
      description: description || null
    };

    const document = await supportDocumentsModel.uploadDocument(documentData);

    res.status(201).json({
      success: true,
      message: 'Belge başarıyla yüklendi',
      data: document
    });
  } catch (error) {
    console.error('Belge yükleme hatası:', error);
    // Hata durumunda dosyayı sil
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({
      success: false,
      message: 'Belge yüklenirken hata oluştu',
      error: error.message
    });
  }
};

// Destek talebine ait belgeleri getir
const getDocumentsBySupportId = async (req, res) => {
  try {
    const tenant_id = req.user.tenant_id;
    const { support_id } = req.params;

    const documents = await supportDocumentsModel.getDocumentsBySupportId(
      parseInt(support_id),
      tenant_id
    );

    res.status(200).json({
      success: true,
      count: documents.length,
      data: documents
    });
  } catch (error) {
    console.error('Belgeler getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Belgeler alınırken hata oluştu',
      error: error.message
    });
  }
};

// Tüm belgeleri getir
const getAllDocuments = async (req, res) => {
  try {
    const tenant_id = req.user.tenant_id;
    const documents = await supportDocumentsModel.getAllDocuments(tenant_id);

    res.status(200).json({
      success: true,
      count: documents.length,
      data: documents
    });
  } catch (error) {
    console.error('Belgeler getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Belgeler alınırken hata oluştu',
      error: error.message
    });
  }
};

// Belgeyi indir
const downloadDocument = async (req, res) => {
    try {
      const tenant_id = req.user.tenant_id;
      const { id } = req.params;
  
      const document = await supportDocumentsModel.getDocumentById(
        parseInt(id),
        tenant_id
      );
  
      if (!document) {
        return res.status(404).json({
          success: false,
          message: 'Belge bulunamadı'
        });
      }
  
      if (!fs.existsSync(document.file_path)) {
        return res.status(404).json({
          success: false,
          message: 'Dosya sistemde bulunamadı'
        });
      }
  
      const ext = path.extname(document.file_name).toLowerCase();
      let contentType = document.file_type;
      
      // Eğer file_type yanlış kaydedildiyse, uzantıya göre düzelt
      if (ext === '.png') contentType = 'image/png';
      else if (ext === '.jpg' || ext === '.jpeg') contentType = 'image/jpeg';
      else if (ext === '.gif') contentType = 'image/gif';
      else if (ext === '.pdf') contentType = 'application/pdf';
      else if (ext === '.doc') contentType = 'application/msword';
      else if (ext === '.docx') contentType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      else if (ext === '.xls') contentType = 'application/vnd.ms-excel';
      else if (ext === '.xlsx') contentType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  
      res.setHeader('Content-Type', contentType);
      
      const encodedFileName = encodeURIComponent(document.file_name);
      res.setHeader(
        'Content-Disposition',
        `attachment; filename*=UTF-8''${encodedFileName}`
      );
      
      res.setHeader('Content-Length', document.file_size);
  
      const fileStream = fs.createReadStream(document.file_path);
      fileStream.pipe(res);
  
    } catch (error) {
      console.error('Belge indirme hatası:', error);
      res.status(500).json({
        success: false,
        message: 'Belge indirilirken hata oluştu',
        error: error.message
      });
    }
  };

// Belge sil
const deleteDocument = async (req, res) => {
  try {
    const tenant_id = req.user.tenant_id;
    const { id } = req.params;

    const document = await supportDocumentsModel.getDocumentById(
      parseInt(id),
      tenant_id
    );

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Belge bulunamadı'
      });
    }

    // Veritabanından sil
    await supportDocumentsModel.deleteDocument(parseInt(id), tenant_id);

    // Dosyayı sil
    if (fs.existsSync(document.file_path)) {
      fs.unlinkSync(document.file_path);
    }

    res.status(200).json({
      success: true,
      message: 'Belge başarıyla silindi'
    });
  } catch (error) {
    console.error('Belge silme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Belge silinirken hata oluştu',
      error: error.message
    });
  }
};

module.exports = {
  upload,
  uploadDocument,
  getDocumentsBySupportId,
  getAllDocuments,
  downloadDocument,
  deleteDocument
};