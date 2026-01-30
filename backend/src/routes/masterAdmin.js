const express = require('express');
const router = express.Router();
const db = require('../config/db');
const bcrypt = require('bcryptjs');
const authMiddleware = require('../middleware/auth');
const { loadTenant, requireMasterAdmin } = require('../middleware/tenantIsolation');
const emailService = require('../services/emailService');
const logService = require('../services/logService');

// Tüm pending başvuruları getir
router.get(
  '/pending-clinics',
  authMiddleware,
  loadTenant,
  requireMasterAdmin,
  async (req, res) => {
    try {
      const result = await db.query(`
        SELECT 
          t.id,
          t.clinic_name,
          t.contact_email,
          t.contact_phone,
          t.created_at,
          u.first_name || ' ' || u.last_name as admin_name,
          u.email_verified
        FROM tenants t
        LEFT JOIN users u ON t.id = u.tenant_id AND u.role = 'clinic_admin'
        WHERE t.status = 'pending'
        ORDER BY t.created_at DESC
      `);
      
      res.status(200).json({
        success: true,
        count: result.rows.length,
        data: result.rows
      });
    } catch (error) {
      console.error('Pending clinics hatası:', error);
      res.status(500).json({
        success: false,
        message: 'Başvurular getirilirken hata oluştu'
      });
    }
  }
);

// Klinik başvurusunu reddet
router.delete(
  '/reject-clinic/:tenantId',
  authMiddleware,
  loadTenant,
  requireMasterAdmin,
  async (req, res) => {
    try {
      const { tenantId } = req.params;

      // Klinik pending mi?
      const clinic = await db.query(
        `SELECT * FROM tenants WHERE id = $1 AND status = 'pending'`,
        [tenantId]
      );

      if (clinic.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Klinik bulunamadı veya zaten işlenmiş.'
        });
      }

      // Klinik reddedilsin
      await db.query(
        `UPDATE tenants 
         SET status = 'rejected', is_active = FALSE 
         WHERE id = $1`,
        [tenantId]
      );

      return res.json({
        success: true,
        message: 'Klinik başvurusu reddedildi.'
      });
    } catch (error) {
      console.error('Reject clinic error:', error);
      res.status(500).json({ success: false, message: 'Sunucu hatası.' });
    }
  }
);

// ✅ Klinik başvurusunu onayla ve geçici şifre gönder
router.post(
  '/approve-clinic/:tenant_id',
  authMiddleware,
  loadTenant,
  requireMasterAdmin,
  async (req, res) => {
    const { tenant_id } = req.params;
    const clientIp = req.ip || req.connection.remoteAddress;
    const userAgent = req.headers['user-agent'];
    
    try {
      console.log('🔵 Klinik onaylama başladı - Tenant ID:', tenant_id);
      
      // 1. Tenant bilgilerini al
      const tenantResult = await db.query(
        'SELECT clinic_name, status FROM tenants WHERE id = $1',
        [tenant_id]
      );
      
      if (!tenantResult.rows || tenantResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Klinik bulunamadı'
        });
      }
      
      const tenant = tenantResult.rows[0];
      
      if (tenant.status !== 'pending') {
        return res.status(400).json({
          success: false,
          message: 'Bu klinik zaten işlenmiş (onaylanmış veya reddedilmiş)'
        });
      }
      
      const clinicName = tenant.clinic_name;
      console.log('   Clinic Name:', clinicName);
      
      // 2. Admin kullanıcısını al
      const userResult = await db.query(
        'SELECT id, email, first_name, last_name, email_verified FROM users WHERE tenant_id = $1 AND role = $2',
        [tenant_id, 'clinic_admin']
      );
      
      if (!userResult.rows || userResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Klinik admin kullanıcısı bulunamadı'
        });
      }
      
      const user = userResult.rows[0];
      console.log('   User:', { id: user.id, email: user.email, email_verified: user.email_verified });
      
      // 3. Email doğrulanmış mı kontrol et
      if (!user.email_verified) {
        return res.status(400).json({
          success: false,
          message: 'Kullanıcı henüz email adresini doğrulamamış. Lütfen kullanıcının email doğrulamasını bekleyin.'
        });
      }
      
      // 4. Yeni geçici şifre oluştur
      const temporaryPassword = Math.random().toString(36).slice(-12);
      console.log('   Geçici Şifre:', temporaryPassword);
      
      const hashedPassword = await bcrypt.hash(temporaryPassword, 10);
      
      // 5. Tenant'ı aktif et
      await db.query(
        'UPDATE tenants SET status = $1, is_active = $2, created_at = CURRENT_TIMESTAMP WHERE id = $3',
        ['active', true, tenant_id]
      );
      
      console.log('✅ Tenant aktif edildi');
      
      // 6. Kullanıcıyı aktif et ve şifreyi güncelle
      await db.query(
        'UPDATE users SET is_active = TRUE, password = $1 WHERE id = $2',
        [hashedPassword, user.id]
      );
      
      console.log('✅ Kullanıcı aktif edildi ve şifre güncellendi');
      
      // 7. Geçici şifre mailini gönder
      console.log('🔵 Geçici şifre maili hazırlanıyor...');
      console.log('   To:', user.email);
      console.log('   First Name:', user.first_name);
      console.log('   Clinic Name:', clinicName);
      console.log('   Temporary Password:', temporaryPassword);
      
      try {
        // Email template'i oluştur
        const emailTemplate = await emailService.getClinicApprovedEmailTemplate(user.first_name, user.email, temporaryPassword, tenant_id);

        
        console.log('✅ Email template oluşturuldu, karakter sayısı:', emailTemplate.length);
        
        // Email gönder
        const emailResult = await emailService.sendEmail(
          user.email,
          'Hesabınız Aktif',
          emailTemplate
        );
        
        console.log('✅✅✅ Geçici şifre maili BAŞARIYLA gönderildi!');
        console.log('   Message ID:', emailResult.messageId);
        console.log('   Response:', emailResult.response);
        
        await logService.logActivity({
          tenant_id: tenant_id,
          user_id: user.id,
          action_type: 'clinic_approved',
          action_details: {
            email: user.email,
            approved_by: req.user.id,
            temporary_password_sent: true,
            ip_address: clientIp
          },
          ip_address: clientIp,
          user_agent: userAgent
        });
        
        res.status(200).json({
          success: true,
          message: 'Klinik başarıyla onaylandı ve giriş bilgileri kullanıcıya e-posta ile gönderildi.'
        });
        
      } catch (emailError) {
        console.error('❌❌❌ Geçici şifre maili gönderilemedi!');
        console.error('Error Message:', emailError.message);
        console.error('Error Code:', emailError.code);
        console.error('Error Stack:', emailError.stack);
        console.error('Error Response:', emailError.response);
        console.error('Error ResponseCode:', emailError.responseCode);
        
        // Email gönderilemezse kullanıcıyı tekrar pasif yap
        await db.query('UPDATE users SET is_active = FALSE WHERE id = $1', [user.id]);
        await db.query('UPDATE tenants SET status = $1, is_active = FALSE WHERE id = $2', ['pending', tenant_id]);
        
        await logService.logActivity({
          tenant_id: tenant_id,
          user_id: user.id,
          action_type: 'clinic_approval_failed',
          action_details: {
            email: user.email,
            error: emailError.message,
            reason: 'email_sending_failed',
            ip_address: clientIp
          },
          ip_address: clientIp,
          user_agent: userAgent
        });
        
        return res.status(500).json({
          success: false,
          message: 'Klinik onaylandı ancak giriş bilgileri e-posta ile gönderilemedi. İşlem geri alındı.',
          error: emailError.message
        });
      }
      
    } catch (error) {
      console.error('❌ Approve clinic hatası:', error);
      
      await logService.logActivity({
        tenant_id: tenant_id || null,
        user_id: req.user?.id || null,
        action_type: 'clinic_approval_error',
        action_details: {
          error: error.message,
          ip_address: clientIp
        },
        ip_address: clientIp,
        user_agent: userAgent
      });
      
      res.status(500).json({
        success: false,
        message: 'Onaylama sırasında hata oluştu',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

// Kliniği sil (tamamen kaldır)
router.delete(
  '/delete-clinic/:tenantId',
  authMiddleware,
  loadTenant,
  requireMasterAdmin,
  async (req, res) => {
    try {
      const { tenantId } = req.params;

      if (tenantId === 'master') {
        return res.status(403).json({ success: false, message: 'Ana Master tenant silinemez.' });
      }

      await db.query(`UPDATE tenants SET status = 'deleted', is_active = FALSE WHERE id = $1`, [tenantId]);
      
      await db.query(`UPDATE users SET is_active = FALSE WHERE tenant_id = $1`, [tenantId]);

      return res.json({
        success: true,
        message: `Klinik (${tenantId}) başarıyla silindi (Soft Delete).`
      });
    } catch (error) {
      console.error('Delete clinic error:', error);
      res.status(500).json({ success: false, message: 'Kliniği silerken sunucu hatası oluştu.' });
    }
  }
);

// Klinik bilgilerini güncelle
router.put(
  '/update-clinic/:tenantId',
  authMiddleware,
  loadTenant,
  requireMasterAdmin,
  async (req, res) => {
    try {
      const { tenantId } = req.params;
      const { clinic_name, contact_email, status } = req.body;

      const updates = [];
      const values = [];
      let paramIndex = 1;

      if (clinic_name) {
        updates.push(`clinic_name = $${paramIndex++}`);
        values.push(clinic_name);
      }
      if (contact_email) {
        updates.push(`contact_email = $${paramIndex++}`);
        values.push(contact_email);
      }
      if (status) {
        updates.push(`status = $${paramIndex++}`);
        values.push(status);
        
        const isActive = status === 'active';
        updates.push(`is_active = $${paramIndex++}`);
        values.push(isActive);
      }
      
      if (updates.length === 0) {
        return res.status(400).json({ success: false, message: 'Güncellenecek veri bulunamadı.' });
      }

      values.push(tenantId);

      const query = `
        UPDATE tenants 
        SET ${updates.join(', ')}
        WHERE id = $${paramIndex}
        RETURNING *`;
        
      const result = await db.query(query, values);

      if (result.rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Klinik bulunamadı.' });
      }

      return res.json({
        success: true,
        message: 'Klinik bilgileri başarıyla güncellendi.',
        data: result.rows[0]
      });
    } catch (error) {
      console.error('Update clinic error:', error);
      res.status(500).json({ success: false, message: 'Klinik güncellenirken sunucu hatası oluştu.' });
    }
  }
);

// Tüm klinikleri listele
router.get(
  '/clinics',
  authMiddleware,
  loadTenant,
  requireMasterAdmin,
  async (req, res) => {
    try {
      const result = await db.query(`
        SELECT 
          t.id,
          t.clinic_name,
          t.contact_email,
          t.status,
          t.created_at,
          COUNT(u.id) as user_count
        FROM tenants t
        LEFT JOIN users u ON t.id = u.tenant_id
        WHERE t.status != 'deleted'
        GROUP BY t.id
        ORDER BY t.created_at DESC
      `);
      
      res.status(200).json({
        success: true,
        count: result.rows.length,
        data: result.rows
      });
    } catch (error) {
      console.error('Get clinics hatası:', error);
      res.status(500).json({
        success: false,
        message: 'Klinikler getirilirken hata oluştu'
      });
    }
  }
);

module.exports = router;