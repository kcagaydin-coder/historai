const userModel = require('../models/user');
const { validationResult } = require('express-validator');
const logService = require('../services/logService');
const emailService = require('../services/emailService');


// Kendi tenant'ındaki tüm kullanıcıları getir
const getAllUsersInTenant = async (req, res) => {
  try {
    const users = await userModel.getUsersByTenantId(req.tenantId);
    
    res.status(200).json({
      success: true,
      count: users.length,
      data: users
    });
  } catch (error) {
    console.error('Kullanıcıları getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Kullanıcılar getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Kendi tenant'ındaki bir kullanıcıyı getir
const getUserById = async (req, res) => {
  try {
    const user = await userModel.getUserByIdAndTenant(
      req.params.id,
      req.tenantId
    );
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Kullanıcı bulunamadı'
      });
    }
    
    res.status(200).json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Kullanıcı getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Kullanıcı getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Kendi tenant'ına yeni kullanıcı ekle
const createUserInTenant = async (req, res) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  
  const { email, password, first_name, last_name, phone_number, role, birth_date } = req.body;
  const clientIp = req.ip || req.connection.remoteAddress;
  const userAgent = req.headers['user-agent'];
  
  // Clinic admin veya altı roller için
  if (!['doctor', 'nurse', 'receptionist', 'user', 'assistant'].includes(role)) {
    return res.status(400).json({
      success: false,
      message: 'Geçersiz rol. Sadece doctor, nurse, assistant, receptionist veya user olabilir.'
    });
  }
  
  try {
    // Email kontrolü (aynı tenant içinde)
    const existingUser = await userModel.findUserByEmailAndTenant(email, req.tenantId);
    
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Bu e-posta adresi bu klinik içinde zaten kullanılıyor'
      });
    }
    
    // Kullanıcı oluştur
    const user = await userModel.createUser({
      email,
      password,
      first_name,
      last_name,
      phone_number,
      role,
      birth_date,
      tenant_id: req.tenantId
    });
    
    // Log kaydet
    await logService.logActivity({
      tenant_id: req.tenantId,
      user_id: req.user.id, 
      action_type: 'user_created',
      action_details: {
        created_user_id: user.id,
        created_user_email: user.email,
        created_user_role: user.role,
        created_by_role: req.user.role,
        created_by_admin: true
      },
      ip_address: clientIp,
      user_agent: userAgent
    });
    
    // Email gönderimi
    const verificationUrl = `${process.env.FRONTEND_URL}/verify-email/${user.verification_token}`;
    let emailPreviewUrl = null;
    
    try {
      const emailResult = await emailService.sendEmail(
        user.email,
        'Hesabınız Oluşturuldu',
        await emailService.getAdminCreatedUserEmailTemplate(
          user.first_name,
          email,
          password,
          verificationUrl,
          req.tenantId 
        )
      );
      
      console.log('✅ Kullanıcı bilgilendirme emaili gönderildi:', user.email);
      
      if (emailResult && emailResult.previewUrl) {
        emailPreviewUrl = emailResult.previewUrl;
        console.log('📧 Email önizleme linki:', emailPreviewUrl);
      }
      
      // Email gönderim logunu kaydet
      await logService.logActivity({
        tenant_id: req.tenantId,
        user_id: user.id,
        action_type: 'user_credentials_sent',
        action_details: {
          email: user.email,
          sent_by_admin: req.user.id,
          email_type: 'admin_created_user'
        },
        ip_address: clientIp,
        user_agent: userAgent
      });
      
    } catch (emailError) {
      console.error('❌ Email gönderme hatası:', emailError);
      
      // Email hatası logla ama kullanıcı oluşturma başarılı
      await logService.logActivity({
        tenant_id: req.tenantId,
        user_id: user.id,
        action_type: 'user_credentials_email_failed',
        action_details: {
          email: user.email,
          error: emailError.message
        },
        ip_address: clientIp,
        user_agent: userAgent
      });
    }
    
    // Başarılı yanıt
    const responseData = {
      success: true,
      message: 'Kullanıcı başarıyla oluşturuldu ve giriş bilgileri email ile gönderildi.',
      data: {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        role: user.role
      }
    };
    
    // Geliştirme ortamında preview URL ekle
    if (process.env.NODE_ENV === 'development' && emailPreviewUrl) {
      responseData.emailPreview = emailPreviewUrl;
    }
    
    res.status(201).json(responseData);
    
  } catch (error) {
    console.error('Kullanıcı oluşturma hatası:', error);
    
    // Hata logla
    await logService.logActivity({
      tenant_id: req.tenantId,
      user_id: req.user.id,
      action_type: 'user_creation_error',
      action_details: {
        email,
        error: error.message
      },
      ip_address: clientIp,
      user_agent: userAgent
    });
    
    res.status(500).json({
      success: false,
      message: 'Kullanıcı oluşturulurken bir hata oluştu',
      error: error.message
    });
  }
};

// Kendi tenant'ındaki kullanıcıyı güncelle
const updateUserInTenant = async (req, res) => {
  try {
    // Önce kullanıcı bu tenant'a ait mi kontrol et
    const existingUser = await userModel.getUserByIdAndTenant(
      req.params.id,
      req.tenantId
    );
    
    if (!existingUser) {
      return res.status(404).json({
        success: false,
        message: 'Kullanıcı bulunamadı'
      });
    }
    
    const updatedUser = await userModel.updateUser(req.params.id, req.body);

    await logService.logActivity({
      tenant_id: req.tenantId,
      user_id: req.user.id, 
      action_type: 'user_updated',
      action_details: {
        created_user_id: updatedUser.id,
        created_user_email: updatedUser.email,
        created_user_role: updatedUser.role,
        created_by_role: req.user.role
      },
      ip_address: req.clientIp,
      user_agent: req.headers['user-agent']
    });
    res.status(200).json({
      success: true,
      message: 'Kullanıcı başarıyla güncellendi',
      data: updatedUser
    });
  } catch (error) {
    console.error('Kullanıcı güncelleme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Kullanıcı güncellenirken bir hata oluştu',
      error: error.message
    });
  }
};

// Kendi tenant'ındaki kullanıcıyı sil
const deleteUserInTenant = async (req, res) => {
  try {
    const existingUser = await userModel.getUserByIdAndTenant(
      req.params.id,
      req.tenantId
    );
    
    if (!existingUser) {
      return res.status(404).json({
        success: false,
        message: 'Kullanıcı bulunamadı'
      });
    }
    
    const deletedUser = await userModel.hardDeleteUser(req.params.id); 
    await logService.logActivity({
      tenant_id: req.tenantId,
      user_id: req.user.id, 
      action_type: 'user_deleted',
      action_details: {
        created_user_id: deletedUser.id,
        created_user_email: deletedUser.email,
        created_user_role: deletedUser.role,
        created_by_role: req.user.role
      },
      ip_address: req.clientIp,
      user_agent: req.headers['user-agent']
    });
    if (!deletedUser) {
        return res.status(404).json({
            success: false,
            message: 'Kullanıcı silinirken bulunamadı'
        });
    }

    res.status(200).json({
      success: true,
      message: 'Kullanıcı başarıyla veritabanından silindi'
    });
  } catch (error) {
    console.error('Kullanıcı silme hatası:', error);
    if (error.code === '23503') { 
         return res.status(400).json({
            success: false,
            message: 'Bu kullanıcı silinemez. Önce bu kullanıcıya bağlı olan (randevu, hasta, finansal kayıt vb.) tüm verileri silmeli veya başka bir kullanıcıya devretmelisiniz.',
            error: error.message
        });
    }
    
    res.status(500).json({
      success: false,
      message: 'Kullanıcı silinirken bir hata oluştu',
      error: error.message
    });
  }
};

// Kullanıcıyı aktif/pasif yap
const toggleUserStatus = async (req, res) => {
  try {
    const user = await userModel.getUserByIdAndTenant(
      req.params.id,
      req.tenantId
    );
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Kullanıcı bulunamadı'
      });
    }
    
    const updatedUser = await userModel.toggleUserStatus(req.params.id);
    
    res.status(200).json({
      success: true,
      message: `Kullanıcı ${updatedUser.is_active ? 'aktif' : 'pasif'} duruma getirildi`,
      data: updatedUser
    });
  } catch (error) {
    console.error('Kullanıcı durum değiştirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Kullanıcı durumu değiştirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Tüm kliniklerdeki tüm kullanıcıları getir
const getAllUsersAllTenants = async (req, res) => {
  try {
    const users = await userModel.getAllUsers();
    
    res.status(200).json({
      success: true,
      count: users.length,
      data: users
    });
  } catch (error) {
    console.error('Tüm kullanıcıları getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Kullanıcılar getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

// Belirli bir klinikteki kullanıcıları getir
const getUsersByTenantId = async (req, res) => {
  try {
    const users = await userModel.getUsersByTenantId(req.params.tenantId);
    
    res.status(200).json({
      success: true,
      count: users.length,
      data: users
    });
  } catch (error) {
    console.error('Tenant kullanıcılarını getirme hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Kullanıcılar getirilirken bir hata oluştu',
      error: error.message
    });
  }
};

module.exports = {
  getAllUsersInTenant,
  getUserById,
  createUserInTenant,
  updateUserInTenant,
  deleteUserInTenant,
  toggleUserStatus,
  getAllUsersAllTenants,
  getUsersByTenantId
};