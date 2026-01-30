const laboratoryModel = require('../models/laboratory');
const { validationResult } = require('express-validator');
const { maskLaboratoryData } = require('../middleware/dataMasking');

// Test Yönetimi - tenant_id KULLANILMAZ
const getAllTests = async (req, res) => {
  try {
    const { category, is_active } = req.query;
    const userRole = req.user.role;
    
    const tests = await laboratoryModel.getAllTests(userRole, category, is_active);
    
    res.status(200).json({
      success: true,
      count: tests.length,
      data: tests
    });
  } catch (error) {
    console.error('Testleri getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Testler getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

const getTestById = async (req, res) => {
  try {
    const userRole = req.user.role;
    const test = await laboratoryModel.getTestById(req.params.id, userRole);
    
    if (!test) {
      return res.status(404).json({
        success: false,
        message: 'Test bulunamadı'
      });
    }
    
    res.status(200).json({
      success: true,
      data: test
    });
  } catch (error) {
    console.error('Test getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Test getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

const getTestsByCategory = async (req, res) => {
  try {
    const userRole = req.user.role;
    const tests = await laboratoryModel.getTestsByCategory(req.params.category, userRole);
    
    res.status(200).json({
      success: true,
      count: tests.length,
      data: tests
    });
  } catch (error) {
    console.error('Kategori testleri getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Kategori testleri getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

const createTest = async (req, res) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  try {
    const testData = {
      name: req.body.name,
      description: req.body.description,
      price: req.body.price,
      preparation_instructions: req.body.preparation_instructions,
      result_time: req.body.result_time,
      category: req.body.category,
      reference_range: req.body.reference_range
    };
    
    const newTest = await laboratoryModel.createTest(testData);
    
    res.status(201).json({
      success: true,
      data: newTest
    });
  } catch (error) {
    console.error('Test oluşturma hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Test oluşturulurken bir hata oluştu',
      error: error.message
    });
  }
};

const updateTest = async (req, res) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  try {
    const userRole = req.user.role;
    
    const testData = {
      name: req.body.name,
      description: req.body.description,
      price: req.body.price,
      preparation_instructions: req.body.preparation_instructions,
      result_time: req.body.result_time,
      category: req.body.category,
      reference_range: req.body.reference_range,
      is_active: req.body.is_active
    };
    
    const updatedTest = await laboratoryModel.updateTest(req.params.id, testData, userRole);
    
    if (!updatedTest) {
      return res.status(404).json({
        success: false,
        message: 'Test bulunamadı'
      });
    }
    
    res.status(200).json({
      success: true,
      data: updatedTest
    });
  } catch (error) {
    console.error('Test güncelleme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Test güncellenirken bir hata oluştu',
      error: error.message
    });
  }
};

const deleteTest = async (req, res) => {
  try {
    const userRole = req.user.role;
    const test = await laboratoryModel.deleteTest(req.params.id, userRole);
    
    if (!test) {
      return res.status(404).json({
        success: false,
        message: 'Test bulunamadı'
      });
    }
    
    res.status(200).json({
      success: true,
      message: 'Test başarıyla silindi',
      data: test
    });
  } catch (error) {
    console.error('Test silme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Test silinirken bir hata oluştu',
      error: error.message
    });
  }
};

// Laboratuvar İstekleri - tenant_id GEREKLİ
const createRequest = async (req, res) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  try {
    const tenant_id = req.user.tenant_id;
    const { patient_id, test_ids, notes } = req.body;
    
    if (!patient_id || !test_ids || test_ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Hasta ve test seçimi zorunludur'
      });
    }
    
    const requestData = {
      patient_id,
      doctor_id: req.user.id,
      test_ids,
      notes,
      created_by: req.user.id
    };
    
    const newRequest = await laboratoryModel.createRequest(tenant_id, requestData);
    
    res.status(201).json({
      success: true,
      data: newRequest
    });
  } catch (error) {
    console.error('İstek oluşturma hatası:', error);
    res.status(500).json({
      success: false,
      message: 'İstek oluşturulurken bir hata oluştu',
      error: error.message
    });
  }
};

const getAllRequests = async (req, res) => {
  try {
    const tenant_id = req.user.tenant_id;
    const userRole = req.user.role;
    const { status, start_date, end_date } = req.query;
    
    const filters = {
      status,
      start_date,
      end_date,
      user_id: req.user.id,
      user_role: req.user.role
    };
    
    const requests = await laboratoryModel.getAllRequests(tenant_id, userRole, filters);
    const maskedRequests = requests.map(request => 
      maskLaboratoryData(request, req.user.role)
    );
    
    res.status(200).json({
      success: true,
      count: maskedRequests.length,
      data: maskedRequests
    });
  } catch (error) {
    console.error('İstekleri getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'İstekler getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

const getRequestById = async (req, res) => {
  try {
    const tenant_id = req.user.tenant_id;
    const userRole = req.user.role;
    const request = await laboratoryModel.getRequestById(tenant_id, req.params.id, userRole);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'İstek bulunamadı'
      });
    }
    
    const maskedRequest = maskLaboratoryData(request, req.user.role);

    res.status(200).json({
      success: true,
      data: maskedRequest
    });
  } catch (error) {
    console.error('İstek getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'İstek getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

const getRequestsByPatient = async (req, res) => {
  try {
    const tenant_id = req.user.tenant_id;
    const userRole = req.user.role;
    const requests = await laboratoryModel.getRequestsByPatient(tenant_id, req.params.patient_id, userRole);
    
    res.status(200).json({
      success: true,
      count: requests.length,
      data: requests
    });
  } catch (error) {
    console.error('Hasta istekleri getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Hasta istekleri getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

const getRequestsByStatus = async (req, res) => {
  try {
    const tenant_id = req.user.tenant_id;
    const userRole = req.user.role;
    const requests = await laboratoryModel.getRequestsByStatus(tenant_id, req.params.status, userRole);
    
    res.status(200).json({
      success: true,
      count: requests.length,
      data: requests
    });
  } catch (error) {
    console.error('Durum istekleri getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Durum istekleri getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

const updateRequestStatus = async (req, res) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  try {
    const tenant_id = req.user.tenant_id;
    const userRole = req.user.role;
    const { status } = req.body;
    
    const updatedRequest = await laboratoryModel.updateRequestStatus(
      tenant_id,
      req.params.id,
      status,
      req.user.id,
      userRole
    );
    
    if (!updatedRequest) {
      return res.status(404).json({
        success: false,
        message: 'İstek bulunamadı'
      });
    }
    
    res.status(200).json({
      success: true,
      data: updatedRequest
    });
  } catch (error) {
    console.error('Durum güncelleme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Durum güncellenirken bir hata oluştu',
      error: error.message
    });
  }
};

const deleteRequest = async (req, res) => {
  try {
    const tenant_id = req.user.tenant_id;
    const userRole = req.user.role;
    const request = await laboratoryModel.deleteRequest(tenant_id, req.params.id, userRole);
    
    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'İstek bulunamadı'
      });
    }
    
    res.status(200).json({
      success: true,
      message: 'İstek başarıyla silindi',
      data: request
    });
  } catch (error) {
    console.error('İstek silme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'İstek silinirken bir hata oluştu',
      error: error.message
    });
  }
};

// Test Sonuçları - tenant_id GEREKLİ
const getRequestDetails = async (req, res) => {
  try {
    const tenant_id = req.user.tenant_id;
    const userRole = req.user.role;
    const details = await laboratoryModel.getRequestDetails(tenant_id, req.params.request_id, userRole);
    
    res.status(200).json({
      success: true,
      count: details.length,
      data: details
    });
  } catch (error) {
    console.error('Detayları getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Detaylar getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

const updateTestResult = async (req, res) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  try {
    const tenant_id = req.user.tenant_id;
    const userRole = req.user.role;
    const { result_value, result_unit, notes, is_abnormal } = req.body;
    
    const resultData = {
      result_value,
      result_unit,
      notes,
      is_abnormal,
      updated_by: req.user.id
    };
    
    const updatedResult = await laboratoryModel.updateTestResult(
      tenant_id,
      req.params.detail_id,
      resultData,
      userRole
    );
    
    if (!updatedResult) {
      return res.status(404).json({
        success: false,
        message: 'Test sonucu bulunamadı'
      });
    }
    
    res.status(200).json({
      success: true,
      data: updatedResult
    });
  } catch (error) {
    console.error('Sonuç güncelleme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Sonuç güncellenirken bir hata oluştu',
      error: error.message
    });
  }
};

const approveTestResult = async (req, res) => {
  try {
    const tenant_id = req.user.tenant_id;
    const userRole = req.user.role;
    
    const approvedResult = await laboratoryModel.approveTestResult(
      tenant_id,
      req.params.detail_id,
      req.user.id,
      userRole
    );
    
    if (!approvedResult) {
      return res.status(404).json({
        success: false,
        message: 'Test sonucu bulunamadı'
      });
    }
    
    res.status(200).json({
      success: true,
      data: approvedResult
    });
  } catch (error) {
    console.error('Sonuç onaylama hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Sonuç onaylanırken bir hata oluştu',
      error: error.message
    });
  }
};

// Raporlama - tenant_id GEREKLİ
const getPatientReport = async (req, res) => {
  try {
    const tenant_id = req.user.tenant_id;
    const userRole = req.user.role;
    const { start_date, end_date } = req.query;
    
    const report = await laboratoryModel.getPatientReport(
      tenant_id,
      req.params.patient_id,
      userRole,
      start_date,
      end_date
    );
    
    res.status(200).json({
      success: true,
      count: report.length,
      data: report
    });
  } catch (error) {
    console.error('Hasta raporu getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Hasta raporu getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

const getStatistics = async (req, res) => {
  try {
    const tenant_id = req.user.tenant_id;
    const userRole = req.user.role;
    const { start_date, end_date } = req.query;
    
    const statistics = await laboratoryModel.getStatistics(tenant_id, userRole, start_date, end_date);
    
    res.status(200).json({
      success: true,
      data: statistics
    });
  } catch (error) {
    console.error('İstatistikleri getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'İstatistikler getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

const getReportByDateRange = async (req, res) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  try {
    const tenant_id = req.user.tenant_id;
    const userRole = req.user.role;
    const { start_date, end_date } = req.query;
    
    const report = await laboratoryModel.getReportByDateRange(tenant_id, start_date, end_date, userRole);
    
    res.status(200).json({
      success: true,
      count: report.length,
      data: report
    });
  } catch (error) {
    console.error('Tarih raporu getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Tarih raporu getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Test Birimleri - tenant_id KULLANILMAZ
const getAllUnits = async (req, res) => {
  try {
    const userRole = req.user.role;
    const { unit_type, is_active } = req.query;
    
    const units = await laboratoryModel.getAllUnits(userRole, unit_type, is_active);
    
    res.status(200).json({
      success: true,
      count: units.length,
      data: units
    });
  } catch (error) {
    console.error('Birimleri getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Birimler getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

const getUnitById = async (req, res) => {
  try {
    const userRole = req.user.role;
    const unit = await laboratoryModel.getUnitById(req.params.id, userRole);
    
    if (!unit) {
      return res.status(404).json({
        success: false,
        message: 'Birim bulunamadı'
      });
    }
    
    res.status(200).json({
      success: true,
      data: unit
    });
  } catch (error) {
    console.error('Birim getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Birim getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

const getUnitByCode = async (req, res) => {
  try {
    const userRole = req.user.role;
    const unit = await laboratoryModel.getUnitByCode(req.params.code, userRole);
    
    if (!unit) {
      return res.status(404).json({
        success: false,
        message: 'Birim bulunamadı'
      });
    }
    
    res.status(200).json({
      success: true,
      data: unit
    });
  } catch (error) {
    console.error('Birim getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Birim getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

const getUnitsByType = async (req, res) => {
  try {
    const userRole = req.user.role;
    const units = await laboratoryModel.getUnitsByType(req.params.type, userRole);
    
    res.status(200).json({
      success: true,
      count: units.length,
      data: units
    });
  } catch (error) {
    console.error('Tip birimleri getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Tip birimleri getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

const createUnit = async (req, res) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  try {
    const unitData = {
      unit_code: req.body.unit_code,
      unit_name: req.body.unit_name,
      unit_type: req.body.unit_type,
      description: req.body.description,
      sort_order: req.body.sort_order
    };
    
    const newUnit = await laboratoryModel.createUnit(unitData);
    
    res.status(201).json({
      success: true,
      data: newUnit
    });
  } catch (error) {
    console.error('Birim oluşturma hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Birim oluşturulurken bir hata oluştu',
      error: error.message
    });
  }
};

const updateUnit = async (req, res) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  try {
    const userRole = req.user.role;
    
    const unitData = {
      unit_code: req.body.unit_code,
      unit_name: req.body.unit_name,
      unit_type: req.body.unit_type,
      description: req.body.description,
      sort_order: req.body.sort_order,
      is_active: req.body.is_active
    };
    
    const updatedUnit = await laboratoryModel.updateUnit(req.params.id, unitData, userRole);
    
    if (!updatedUnit) {
      return res.status(404).json({
        success: false,
        message: 'Birim bulunamadı'
      });
    }
    
    res.status(200).json({
      success: true,
      data: updatedUnit
    });
  } catch (error) {
    console.error('Birim güncelleme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Birim güncellenirken bir hata oluştu',
      error: error.message
    });
  }
};

const deleteUnit = async (req, res) => {
  try {
    const userRole = req.user.role;
    const unit = await laboratoryModel.deleteUnit(req.params.id, userRole);
    
    if (!unit) {
      return res.status(404).json({
        success: false,
        message: 'Birim bulunamadı'
      });
    }
    
    res.status(200).json({
      success: true,
      message: 'Birim başarıyla silindi',
      data: unit
    });
  } catch (error) {
    console.error('Birim silme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Birim silinirken bir hata oluştu',
      error: error.message
    });
  }
};

const getAllowedUnitsForTest = async (req, res) => {
  try {
    const userRole = req.user.role;
    const result = await laboratoryModel.getAllowedUnitsForTest(req.params.test_id, userRole);
    
    res.status(200).json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Test birimlerini getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Test birimleri getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

const setDefaultUnitForTest = async (req, res) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  try {
    const userRole = req.user.role;
    
    const updatedTest = await laboratoryModel.setDefaultUnitForTest(
      req.params.test_id,
      req.body.unit_id,
      userRole
    );
    
    if (!updatedTest) {
      return res.status(404).json({
        success: false,
        message: 'Test bulunamadı'
      });
    }
    
    res.status(200).json({
      success: true,
      data: updatedTest
    });
  } catch (error) {
    console.error('Varsayılan birim ayarlama hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Varsayılan birim ayarlanırken bir hata oluştu',
      error: error.message
    });
  }
};

const setAllowedUnitsForTest = async (req, res) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  try {
    const userRole = req.user.role;
    
    const updatedTest = await laboratoryModel.setAllowedUnitsForTest(
      req.params.test_id,
      req.body.unit_ids,
      userRole
    );
    
    if (!updatedTest) {
      return res.status(404).json({
        success: false,
        message: 'Test bulunamadı'
      });
    }
    
    res.status(200).json({
      success: true,
      data: updatedTest
    });
  } catch (error) {
    console.error('İzin verilen birimler ayarlama hatası:', error);
    res.status(500).json({
      success: false,
      message: 'İzin verilen birimler ayarlanırken bir hata oluştu',
      error: error.message
    });
  }
};

const getUnitTypes = async (req, res) => {
  try {
    const userRole = req.user.role;
    const types = await laboratoryModel.getUnitTypes(userRole);
    
    res.status(200).json({
      success: true,
      count: types.length,
      data: types
    });
  } catch (error) {
    console.error('Birim tiplerini getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Birim tipleri getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

module.exports = {
  getAllTests,
  getTestById,
  getTestsByCategory,
  createTest,
  updateTest,
  deleteTest,
  createRequest,
  getAllRequests,
  getRequestById,
  getRequestsByPatient,
  getRequestsByStatus,
  updateRequestStatus,
  deleteRequest,
  getRequestDetails,
  updateTestResult,
  approveTestResult,
  getPatientReport,
  getStatistics,
  getReportByDateRange,
  getAllUnits,
  getUnitById,
  getUnitByCode,
  getUnitsByType,
  createUnit,
  updateUnit,
  deleteUnit,
  getAllowedUnitsForTest,
  setDefaultUnitForTest,
  setAllowedUnitsForTest,
  getUnitTypes
};