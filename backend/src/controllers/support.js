const supportModel = require('../models/support');

// Tüm destek sayfaları (tenant bazlı)
const getAllSupports = async (req, res) => {
  try {
    const tenant_id = req.user.tenant_id;
    const supports = await supportModel.getAllSupports(tenant_id);
    res.status(200).json({ success: true, count: supports.length, data: supports });
  } catch (error) {
    console.error("Destek sayfaları getirme hatası:", error);
    res.status(500).json({ success: false, message: "Destek sayfaları alınırken hata oluştu", error: error.message });
  }
};

// Tek destek sayfası (tenant bazlı)
const getSupportById = async (req, res) => {
  try {
    const tenant_id = req.user.tenant_id;
    const support = await supportModel.getSupportById(req.params.id, tenant_id);
    if (!support) {
      return res.status(404).json({ success: false, message: "Destek sayfası bulunamadı" });
    }
    res.status(200).json({ success: true, data: support });
  } catch (error) {
    console.error("Destek sayfası getirme hatası:", error);
    res.status(500).json({ success: false, message: "Hata", error: error.message });
  }
};

// Yeni oluştur (tenant bazlı)
const createSupport = async (req, res) => {
  try {
    const tenant_id = req.user.tenant_id;
    const supportData = { ...req.body, tenant_id };
    const support = await supportModel.createSupport(supportData);
    res.status(201).json({ success: true, data: support });
  } catch (error) {
    console.error("Destek sayfası oluşturma hatası:", error);
    res.status(500).json({ success: false, message: "Hata", error: error.message });
  }
};

// Güncelle (tenant bazlı)
const updateSupport = async (req, res) => {
  try {
    const tenant_id = req.user.tenant_id;
    const support = await supportModel.updateSupport(req.params.id, req.body, tenant_id);
    if (!support) {
      return res.status(404).json({ success: false, message: "Destek sayfası bulunamadı" });
    }
    res.status(200).json({ success: true, data: support });
  } catch (error) {
    console.error("Destek sayfası güncelleme hatası:", error);
    res.status(500).json({ success: false, message: "Hata", error: error.message });
  }
};

// Sil (tenant bazlı)
const deleteSupport = async (req, res) => {
  try {
    const tenant_id = req.user.tenant_id;
    const deleted = await supportModel.deleteSupport(req.params.id, tenant_id);
    if (!deleted) return res.status(404).json({ success: false, message: "Destek sayfası bulunamadı" });

    res.status(200).json({ success: true, message: "Destek sayfası silindi" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Silinirken hata oluştu", error: error.message });
  }
};

// FAQ Sil (tenant YOK)
const deleteFaq = async (req, res) => {
  try {
    const deleted = await supportModel.deleteFaq(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: "FAQ bulunamadı" });

    res.status(200).json({ success: true, message: "FAQ silindi" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Silinirken hata oluştu", error: error.message });
  }
};

// ID'ye göre FAQ getir (tenant YOK)
const getFaqById = async (req, res) => {
  try {
    const faq = await supportModel.getFaqById(req.params.id);

    if (!faq) {
      return res.status(404).json({
        success: false,
        message: 'FAQ bulunamadı'
      });
    }

    res.status(200).json({
      success: true,
      data: faq
    });
  } catch (error) {
    console.error('FAQ ID ile getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'FAQ getirilirken hata oluştu',
      error: error.message
    });
  }
};

// Yeni FAQ oluştur (tenant YOK)
const createFaq = async (req, res) => {
  try {
    const faq = await supportModel.createFaq(req.body);
    res.status(201).json({
      success: true,
      data: faq
    });
  } catch (error) {
    console.error('FAQ oluşturma hatası:', error);
    res.status(500).json({
      success: false,
      message: 'FAQ oluşturulurken hata oluştu',
      error: error.message
    });
  }
};

// FAQ Güncelle (tenant YOK)
const updateFaq = async (req, res) => {
  try {
    const faq = await supportModel.updateFaq(req.params.id, req.body);

    if (!faq) {
      return res.status(404).json({
        success: false,
        message: 'FAQ bulunamadı'
      });
    }

    res.status(200).json({
      success: true,
      data: faq
    });
  } catch (error) {
    console.error('FAQ güncelleme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'FAQ güncellenirken hata oluştu',
      error: error.message
    });
  }
};

// Tüm FAQ'ları getir (tenant YOK)
const getAllFaqs = async (req, res) => {
  try {
    const faqs = await supportModel.getAllFaqs();
    res.status(200).json({ success: true, data: faqs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Destek kategorileri (tenant YOK)
const getSupportCategories = async (req, res) => {
  try {
    const categories = await supportModel.getSupportCategories();
    res.status(200).json({ success: true, data: categories });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Destek atananları getir (tenant YOK)
const getSupportAssignees = async (req, res) => {
  try {
    const assignees = await supportModel.getSupportAssignees();
    res.status(200).json({ success: true, data: assignees });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = {
  getAllSupports,
  getSupportById,
  createSupport,
  updateSupport,
  deleteSupport,
  getAllFaqs,
  getFaqById,
  createFaq,
  updateFaq,
  deleteFaq,
  getSupportCategories,
  getSupportAssignees
};