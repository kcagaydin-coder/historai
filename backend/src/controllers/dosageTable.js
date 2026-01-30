const { validationResult } = require('express-validator');
const dosageTableModel = require('../models/dosageTable');

// Tüm doz tablolarını getir
const getAllDosageTables = async (req, res) => {
  try {
    const tables = await dosageTableModel.getAllDosageTables();
    return res.status(200).json({
      success: true,
      count: tables.length,
      data: tables
    });
  } catch (error) {
    console.error('Doz tabloları getirme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Doz tabloları getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// ID ile doz tablosu getir
const getDosageTableById = async (req, res) => {
  try {
    const { id } = req.params;
    const table = await dosageTableModel.getDosageTableById(id);

    if (!table) {
      return res.status(404).json({
        success: false,
        message: 'Doz tablosu bulunamadı'
      });
    }

    return res.status(200).json({
      success: true,
      data: table
    });
  } catch (error) {
    console.error('Doz tablosu getirme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Doz tablosu getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// İlaç adına göre doz tablosu getir
const getDosageTableByMedication = async (req, res) => {
  try {
    const { medicationName } = req.params;
    const table = await dosageTableModel.getDosageTableByMedication(medicationName);

    if (!table) {
      return res.status(404).json({
        success: false,
        message: 'Bu ilaç için doz tablosu bulunamadı'
      });
    }

    return res.status(200).json({
      success: true,
      data: table
    });
  } catch (error) {
    console.error('Doz tablosu getirme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Doz tablosu getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Yeni doz tablosu oluştur
const createDosageTable = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Geçersiz veriler',
        errors: errors.array()
      });
    }

    const dosageTableId = await dosageTableModel.createDosageTable(req.body, req.user.id);

    return res.status(201).json({
      success: true,
      message: 'Doz tablosu başarıyla oluşturuldu',
      data: { id: dosageTableId }
    });
  } catch (error) {
    console.error('Doz tablosu oluşturma hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Doz tablosu oluşturulurken bir hata oluştu',
      error: error.message
    });
  }
};

// Doz tablosu güncelle
const updateDosageTable = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Geçersiz veriler',
        errors: errors.array()
      });
    }

    const { id } = req.params;
    const updated = await dosageTableModel.updateDosageTable(id, req.body);

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'Doz tablosu bulunamadı'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Doz tablosu başarıyla güncellendi'
    });
  } catch (error) {
    console.error('Doz tablosu güncelleme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Doz tablosu güncellenirken bir hata oluştu',
      error: error.message
    });
  }
};

// Doz tablosu sil
const deleteDosageTable = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await dosageTableModel.deleteDosageTable(id);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Doz tablosu bulunamadı'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Doz tablosu başarıyla silindi'
    });
  } catch (error) {
    console.error('Doz tablosu silme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Doz tablosu silinirken bir hata oluştu',
      error: error.message
    });
  }
};

// Doz hesapla
const calculateDosage = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Geçersiz veriler',
        errors: errors.array()
      });
    }

    const { medication_name, weight, age, height } = req.body;

    const result = await dosageTableModel.calculateDosage(
      medication_name,
      weight,
      age,
      height
    );

    return res.status(200).json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Doz hesaplama hatası:', error);
    
    // Özel hata mesajları
    if (error.message.includes('bulunamadı') || error.message.includes('uygun değil')) {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Doz hesaplanırken bir hata oluştu',
      error: error.message
    });
  }
};

module.exports = {
  getAllDosageTables,
  getDosageTableById,
  getDosageTableByMedication,
  createDosageTable,
  updateDosageTable,
  deleteDosageTable,
  calculateDosage
};