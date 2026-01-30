const { validationResult } = require('express-validator');
const inventoryModel = require('../models/inventory');
const { maskInventoryData } = require('../middleware/dataMasking');

// Tüm ürünleri getir
const getAllProducts = async (req, res) => {
  const tenant_id = req.user.tenant_id;
  const userRole = req.user.role;
  
  try {
    const products = await inventoryModel.getAllProducts(tenant_id, userRole);
    
    // Maskeleme uygula
    const maskedProducts = products.map(product => 
      maskInventoryData(product, userRole)
    );
    
    return res.status(200).json({
      success: true,
      count: maskedProducts.length,
      data: maskedProducts
    });
  } catch (error) {
    console.error('Tüm ürünleri getirme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Ürünler getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// ID'ye göre ürün getir
const getProductById = async (req, res) => {
  const tenant_id = req.user.tenant_id;
  const userRole = req.user.role;
  
  try {
    const { id } = req.params;
    const product = await inventoryModel.getProductById(id, tenant_id, userRole);
    
    if (!product) {
      return res.status(404).json({
        success: false,
        message: `ID'si ${id} olan ürün bulunamadı`
      });
    }
    
    // Maskeleme uygula
    const maskedProduct = maskInventoryData(product, userRole);
    
    return res.status(200).json({
      success: true,
      data: maskedProduct
    });
  } catch (error) {
    console.error('Ürün getirme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Ürün getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Kategoriye göre ürünleri getir
const getProductsByCategory = async (req, res) => {
  const tenant_id = req.user.tenant_id;
  const userRole = req.user.role;
  
  try {
    const { category } = req.params;
    const products = await inventoryModel.getProductsByCategory(category, tenant_id, userRole);
    
    // Maskeleme uygula
    const maskedProducts = products.map(product => 
      maskInventoryData(product, userRole)
    );
    
    return res.status(200).json({
      success: true,
      count: maskedProducts.length,
      data: maskedProducts
    });
  } catch (error) {
    console.error('Kategoriye göre ürün getirme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Kategoriye göre ürünler getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Tedarikçiye göre ürünleri getir
const getProductsBySupplier = async (req, res) => {
  const tenant_id = req.user.tenant_id;
  const userRole = req.user.role;
  
  try {
    const { supplier } = req.params;
    const products = await inventoryModel.getProductsBySupplier(supplier, tenant_id, userRole);
    
    // Maskeleme uygula
    const maskedProducts = products.map(product => 
      maskInventoryData(product, userRole)
    );
    
    return res.status(200).json({
      success: true,
      count: maskedProducts.length,
      data: maskedProducts
    });
  } catch (error) {
    console.error('Tedarikçiye göre ürün getirme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Tedarikçiye göre ürünler getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Düşük stok seviyesindeki ürünleri getir
const getLowStockProducts = async (req, res) => {
  const tenant_id = req.user.tenant_id;
  const userRole = req.user.role;
  
  try {
    const products = await inventoryModel.getLowStockProducts(tenant_id, userRole);
    
    // Maskeleme uygula
    const maskedProducts = products.map(product => 
      maskInventoryData(product, userRole)
    );
    
    return res.status(200).json({
      success: true,
      count: maskedProducts.length,
      data: maskedProducts
    });
  } catch (error) {
    console.error('Düşük stok ürünlerini getirme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Düşük stok ürünleri getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Son kullanma tarihi yaklaşan ürünleri getir
const getNearExpiryProducts = async (req, res) => {
  const tenant_id = req.user.tenant_id;
  const userRole = req.user.role;
  
  try {
    const { days } = req.query;
    const daysNumber = days ? parseInt(days) : 30;
    
    const products = await inventoryModel.getNearExpiryProducts(daysNumber, tenant_id, userRole);
    
    // Maskeleme uygula
    const maskedProducts = products.map(product => 
      maskInventoryData(product, userRole)
    );
    
    return res.status(200).json({
      success: true,
      count: maskedProducts.length,
      data: maskedProducts
    });
  } catch (error) {
    console.error('Son kullanma tarihi yaklaşan ürünleri getirme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Son kullanma tarihi yaklaşan ürünler getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Yeni ürün ekle
const addProduct = async (req, res) => {
  const tenant_id = req.user.tenant_id;
  const userRole = req.user.role;
  
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }
    
    const productData = {
      ...req.body,
      tenant_id
    };
    
    const newProduct = await inventoryModel.addProduct(productData, userRole);
    
    return res.status(201).json({
      success: true,
      message: 'Ürün başarıyla eklendi',
      data: newProduct
    });
  } catch (error) {
    console.error('Ürün ekleme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Ürün eklenirken bir hata oluştu',
      error: error.message
    });
  }
};

// Ürün güncelle
const updateProduct = async (req, res) => {
  const tenant_id = req.user.tenant_id;
  const userRole = req.user.role;
  
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }
    
    const { id } = req.params;
    const productData = req.body;
    
    // Ürünün var olduğunu kontrol et
    const existingProduct = await inventoryModel.getProductById(id, tenant_id, userRole);
    if (!existingProduct) {
      return res.status(404).json({
        success: false,
        message: `ID'si ${id} olan ürün bulunamadı`
      });
    }
    
    const updatedProduct = await inventoryModel.updateProduct(id, productData, tenant_id, userRole);
    
    return res.status(200).json({
      success: true,
      message: 'Ürün başarıyla güncellendi',
      data: updatedProduct
    });
  } catch (error) {
    console.error('Ürün güncelleme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Ürün güncellenirken bir hata oluştu',
      error: error.message
    });
  }
};

// Stok güncelle
const updateStock = async (req, res) => {
  const tenant_id = req.user.tenant_id;
  const userRole = req.user.role;
  
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }
    
    const { id } = req.params;
    const { quantity, operation } = req.body;
    
    // Ürünün var olduğunu kontrol et
    const existingProduct = await inventoryModel.getProductById(id, tenant_id, userRole);
    if (!existingProduct) {
      return res.status(404).json({
        success: false,
        message: `ID'si ${id} olan ürün bulunamadı`
      });
    }
    
    const updatedProduct = await inventoryModel.updateStock(id, quantity, operation, tenant_id, userRole);
    
    return res.status(200).json({
      success: true,
      message: 'Stok başarıyla güncellendi',
      data: updatedProduct
    });
  } catch (error) {
    console.error('Stok güncelleme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Stok güncellenirken bir hata oluştu',
      error: error.message
    });
  }
};

// Ürün sil
const deleteProduct = async (req, res) => {
  const tenant_id = req.user.tenant_id;
  const userRole = req.user.role;
  
  try {
    const { id } = req.params;
    
    // Ürünün var olduğunu kontrol et
    const existingProduct = await inventoryModel.getProductById(id, tenant_id, userRole);
    if (!existingProduct) {
      return res.status(404).json({
        success: false,
        message: `ID'si ${id} olan ürün bulunamadı`
      });
    }
    
    await inventoryModel.deleteProduct(id, tenant_id, userRole);
    
    return res.status(200).json({
      success: true,
      message: 'Ürün başarıyla silindi',
      data: {}
    });
  } catch (error) {
    console.error('Ürün silme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Ürün silinirken bir hata oluştu',
      error: error.message
    });
  }
};

// Stok hareketi ekle
const addStockMovement = async (req, res) => {
  const tenant_id = req.user.tenant_id;
  const userRole = req.user.role;
  
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }
    
    const movementData = {
      ...req.body,
      tenant_id,
      user_id: req.body.user_id || req.user.id
    };
    
    // Ürünün var olduğunu kontrol et
    const existingProduct = await inventoryModel.getProductById(movementData.product_id, tenant_id, userRole);
    if (!existingProduct) {
      return res.status(404).json({
        success: false,
        message: `ID'si ${movementData.product_id} olan ürün bulunamadı`
      });
    }
    
    const newMovement = await inventoryModel.addStockMovement(movementData, userRole);
    
    return res.status(201).json({
      success: true,
      message: 'Stok hareketi başarıyla eklendi',
      data: newMovement
    });
  } catch (error) {
    console.error('Stok hareketi ekleme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Stok hareketi eklenirken bir hata oluştu',
      error: error.message
    });
  }
};

// Ürün stok hareketlerini getir
const getProductMovements = async (req, res) => {
  const tenant_id = req.user.tenant_id;
  const userRole = req.user.role;
  
  try {
    const { product_id } = req.params;
    
    // Ürünün var olduğunu kontrol et
    const existingProduct = await inventoryModel.getProductById(product_id, tenant_id, userRole);
    if (!existingProduct) {
      return res.status(404).json({
        success: false,
        message: `ID'si ${product_id} olan ürün bulunamadı`
      });
    }
    
    const movements = await inventoryModel.getProductMovements(product_id, tenant_id, userRole);
    
    // Maskeleme uygula
    const maskedMovements = movements.map(movement => 
      maskInventoryData(movement, userRole)
    );
    
    return res.status(200).json({
      success: true,
      count: maskedMovements.length,
      data: maskedMovements
    });
  } catch (error) {
    console.error('Ürün stok hareketlerini getirme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Ürün stok hareketleri getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Stok raporu getir
const getStockReport = async (req, res) => {
  const tenant_id = req.user.tenant_id;
  const userRole = req.user.role;
  
  try {
    const report = await inventoryModel.getStockReport(tenant_id, userRole);
    
    // Maskeleme uygula
    const maskedReport = report.map(item => 
      maskInventoryData(item, userRole)
    );
    
    return res.status(200).json({
      success: true,
      count: maskedReport.length,
      data: maskedReport
    });
  } catch (error) {
    console.error('Stok raporu getirme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Stok raporu getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Tarih aralığına göre stok hareket raporu
const getMovementReportByDateRange = async (req, res) => {
  const tenant_id = req.user.tenant_id;
  const userRole = req.user.role;
  
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }
    
    const { start_date, end_date } = req.query;
    const report = await inventoryModel.getMovementReportByDateRange(start_date, end_date, tenant_id, userRole);
    
    // Maskeleme uygula
    const maskedReport = report.map(item => 
      maskInventoryData(item, userRole)
    );
    
    return res.status(200).json({
      success: true,
      count: maskedReport.length,
      data: maskedReport
    });
  } catch (error) {
    console.error('Tarih aralığına göre stok hareket raporu getirme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Tarih aralığına göre stok hareket raporu getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Stok değer raporu getir
const getStockValueReport = async (req, res) => {
  const tenant_id = req.user.tenant_id;
  const userRole = req.user.role;
  
  try {
    const report = await inventoryModel.getStockValueReport(tenant_id, userRole);
    
    // Maskeleme uygula
    const maskedReport = report.map(item => 
      maskInventoryData(item, userRole)
    );
    
    return res.status(200).json({
      success: true,
      count: maskedReport.length,
      data: maskedReport
    });
  } catch (error) {
    console.error('Stok değer raporu getirme hatası:', error);
    return res.status(500).json({
      success: false,
      message: 'Stok değer raporu getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Kategorileri getir
// const getCategories = async (req, res) => {
//   const tenant_id = req.user.tenant_id;
//   const userRole = req.user.role;
  
//   try {
//     const categories = await inventoryModel.getCategories(tenant_id, userRole);
//     res.status(200).json({ success: true, data: categories });
//   } catch (err) {
//     res.status(500).json({ success: false, message: err.message });
//   }
// };

//tenant id'siz
const getCategories = async (req, res) => {
  const userRole = req.user.role;
  
  try {
    const categories = await inventoryModel.getCategories(userRole);
    res.status(200).json({ success: true, data: categories });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Tedarikçileri getir
const getSuppliers = async (req, res) => {
  const tenant_id = req.user.tenant_id;
  const userRole = req.user.role;
  
  try {
    const suppliers = await inventoryModel.getSuppliers(tenant_id, userRole);
    res.status(200).json({ success: true, data: suppliers });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Birimleri getir
// const getUnits = async (req, res) => {
//   const tenant_id = req.user.tenant_id;
//   const userRole = req.user.role;
  
//   try {
//     const units = await inventoryModel.getUnits(tenant_id, userRole);
//     res.status(200).json({ success: true, data: units });
//   } catch (err) {
//     res.status(500).json({ success: false, message: err.message });
//   }
// };

//tenant id'siz
const getUnits = async (req, res) => {
  const userRole = req.user.role;
  
  try {
    const units = await inventoryModel.getUnits(userRole);
    res.status(200).json({ success: true, data: units });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = {
  getAllProducts,
  getProductById,
  getProductsByCategory,
  getProductsBySupplier,
  getLowStockProducts,
  getNearExpiryProducts,
  addProduct,
  updateProduct,
  updateStock,
  deleteProduct,
  addStockMovement,
  getProductMovements,
  getStockReport,
  getMovementReportByDateRange,
  getStockValueReport,
  getCategories,
  getSuppliers,
  getUnits
};