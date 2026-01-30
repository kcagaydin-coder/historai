const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const { loadTenant, requireTenant, requireMasterAdmin } = require('../middleware/tenantIsolation');
const logService = require('../services/logService');

const db = require('../config/db'); 

// Log config'i getir (hem Clinic Admin hem Master Admin için)
router.get('/config', authMiddleware, loadTenant, async (req, res) => {
  try {
    const isMasterAdmin = req.user.role === 'master_admin';
    const tenantId = isMasterAdmin ? null : req.tenantId;
    
    if (!isMasterAdmin && !tenantId) {
      return res.status(403).json({
        success: false,
        message: 'Yetkisiz erişim - Tenant ID bulunamadı'
      });
    }

    const config = await logService.getLogConfig(tenantId);

    if (!config) {
      return res.status(404).json({
        success: false,
        message: 'Log Ayarları bulunamadı'
      });
    }

    res.json({
        login_logout_logging_enabled: config.login_logout_logging_enabled,
        patient_access_logging_enabled: config.patient_access_logging_enabled,
        appointment_action_logging_enabled: config.appointment_action_logging_enabled,
        treatment_action_logging_enabled: config.treatment_action_logging_enabled,
        transaction_action_logging_enabled: config.transaction_action_logging_enabled,
        invoice_action_logging_enabled: config.invoice_action_logging_enabled,
        user_action_logging_enabled: config.user_action_logging_enabled,
    });
  } catch (error) {
    console.error('Log config get error:', error);
    res.status(500).json({
      success: false,
      message: 'Log ayarları yüklenirken hata oluştu'
    });
  }
});

// Log config'i güncelle (hem Clinic Admin hem Master Admin için)
router.put('/config', authMiddleware, loadTenant, async (req, res) => {
  try {
    const isMasterAdmin = req.user.role === 'master_admin';
    const tenantId = isMasterAdmin ? null : req.tenantId;
    
    if (!isMasterAdmin && !tenantId) {
      return res.status(403).json({
        success: false,
        message: 'Yetkisiz erişim - Tenant ID bulunamadı'
      });
    }

    const {
      login_logout_logging_enabled,
      patient_access_logging_enabled,
      appointment_action_logging_enabled,
      treatment_action_logging_enabled,
      transaction_action_logging_enabled,
      invoice_action_logging_enabled,
      user_action_logging_enabled
    } = req.body;
    
    await logService.updateLogConfig({
        login_logout: login_logout_logging_enabled,
        patient_access: patient_access_logging_enabled,
        appointment_action: appointment_action_logging_enabled,
        treatment_action: treatment_action_logging_enabled,
        transaction_action: transaction_action_logging_enabled,
        invoice_action: invoice_action_logging_enabled,
        user_action: user_action_logging_enabled,
        tenant_id: tenantId 
    });

    res.json({
      success: true,
      message: isMasterAdmin 
        ? 'Merkezi log ayarları başarıyla güncellendi'
        : 'Log ayarları başarıyla güncellendi'
    });
  } catch (error) {
    console.error('Log config update error:', error);
    res.status(500).json({
      success: false,
      message: 'Log ayarları güncellenirken hata oluştu'
    });
  }
});

router.get(
  '/',
  authMiddleware,
  loadTenant,
  requireTenant,
  async (req, res) => {
    try {
      const { user_id, action_type, user_name, limit, start_date, end_date } = req.query; 
      
      const logs = await logService.getActivityLogs({
        tenant_id: req.tenantId, 
        user_id: user_id ? parseInt(user_id) : null,
        action_type,
        user_name,
        start_date: start_date || null,
        end_date: end_date || null,
        limit: limit ? parseInt(limit) : null,
        is_master_admin: false 
      });
      
      res.status(200).json({
        success: true,
        count: logs.length,
        data: logs
      });
    } catch (error) {
      console.error('Kiracı logları getirme hatası:', error);
      res.status(500).json({
        success: false,
        message: 'Loglar getirilirken hata oluştu',
        error: error.message
      });
    }
  }
);
router.get(
  '/all-tenants',
  authMiddleware,
  loadTenant,
  requireMasterAdmin,
  async (req, res) => {
    try {
      // BURADA user_name eklendi ⬇️
      const { user_id, action_type, tenant_id, user_name, limit, start_date, end_date } = req.query;
      
      const logs = await logService.getActivityLogs({
        tenant_id: tenant_id || null,
        user_id: user_id ? parseInt(user_id) : null,
        user_name: user_name || null,  // ⬅️ BURADA da eklendi
        action_type,
        start_date: start_date || null,
        end_date: end_date || null,
        limit: limit ? parseInt(limit) : null,
        is_master_admin: true
      });
      
      res.status(200).json({
        success: true,
        count: logs.length,
        data: logs
      });
    } catch (error) {
      console.error('Tüm tenant logları getirme hatası:', error);
      res.status(500).json({
        success: false,
        message: 'Loglar getirilirken hata oluştu',
        error: error.message
      });
    }
  }
);

module.exports = router;