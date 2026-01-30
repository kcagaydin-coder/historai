const db = require('../config/db');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

// Kullanıcı oluşturma
const createUser = async (userData) => {
  const {
    email,
    password,
    first_name,
    last_name,
    phone_number,
    role,
    birth_date,
    tenant_id 
  } = userData;
  if (!role) throw new Error('Role is required');

  // Email'den username oluştur
  const username = email.split('@')[0];
  
  // Şifreyi hashle
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  // Doğrulama tokeni oluştur
  const verificationToken = crypto.randomBytes(32).toString('hex');
  // Token geçerlilik süresi: 24 saat
  const verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
  
  const query = `
    INSERT INTO users (
      tenant_id,
      email, 
      password, 
      first_name, 
      last_name, 
      phone_number, 
      role, 
      verification_token,
      verification_token_expires_at,
      email_verified,
      is_active,
      birth_date
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
    RETURNING id, email, first_name, last_name, phone_number, role, created_at, verification_token
  `;
  
  const values = [
    tenant_id,
    email, 
    hashedPassword, 
    first_name, 
    last_name, 
    phone_number, 
    role,
    verificationToken,
    verificationExpires,
    false,
    false,
    birth_date || null
  ];
  
  try {
    const result = await db.query(query, values);
    return result.rows[0];
  } catch (error) {
    console.error('Kullanıcı oluşturma hatası:', error);
    throw error;
  }
};

// Email'e göre kullanıcı bulma
const findUserByEmail = async (email) => {
  try {
    const query = 'SELECT * FROM users WHERE email = $1';
    const result = await db.query(query, [email]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return result.rows[0];
  } catch (error) {
    console.error('Kullanıcı bulma hatası:', error);
    throw error;
  }
};

// ID'ye göre kullanıcı bulma
const findUserById = async (id) => {
  try {
    const query = `
      SELECT *
      FROM users
      WHERE id = $1
    `;
    const result = await db.query(query, [id]);
    
    if (result.rows.length === 0) return null;

    return result.rows[0];
  } catch (error) {
    console.error('Kullanıcı bulma hatası:', error);
    throw error;
  }
};

// Tenant ID'ye göre tenant getir
const getTenantById = async (tenant_id) => {
  const query = `
    SELECT id, clinic_name
    FROM tenants
    WHERE id = $1
  `;
  
  const result = await db.query(query, [tenant_id]);
  return result.rows[0];
};;

// Şifre güncelleme
const updatePassword = async (userId, newPassword) => {
  try {
    // Şifreyi hashle
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    const query = `
      UPDATE users
      SET password = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
      RETURNING id, email, first_name, last_name, role
    `;
    
    const result = await db.query(query, [hashedPassword, userId]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return result.rows[0];
  } catch (error) {
    console.error('Şifre güncelleme hatası:', error);
    throw error;
  }
};

// Şifre doğrulama
const validatePassword = async (plainPassword, hashedPassword) => {
  try {
    return await bcrypt.compare(plainPassword, hashedPassword);
  } catch (error) {
    console.error('Şifre karşılaştırma hatası:', error);
    throw error;
  }
};

// Tüm kullanıcıları getir
const getAllUsers = async () => {
  try {
    const query = 'SELECT id, email, first_name, last_name, phone_number, role, created_at, email_verified, is_active FROM users ORDER BY created_at DESC';
    const result = await db.query(query);
    return result.rows;
  } catch (error) {
    console.error('Kullanıcıları getirme hatası:', error);
    throw error;
  }
};

// Rol değiştirme
const updateRole = async (userId, newRole) => {
  try {
    const query = `
      UPDATE users
      SET role = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
      RETURNING id, email, first_name, last_name, role
    `;
    
    const result = await db.query(query, [newRole, userId]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return result.rows[0];
  } catch (error) {
    console.error('Rol güncelleme hatası:', error);
    throw error;
  }
};

// Doğrulama tokeni ile kullanıcı bulma
const findUserByVerificationToken = async (token) => {
  try {
    const query = 'SELECT * FROM users WHERE verification_token = $1 AND verification_token_expires_at > NOW()';
    const result = await db.query(query, [token]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return result.rows[0];
  } catch (error) {
    console.error('Token ile kullanıcı bulma hatası:', error);
    throw error;
  }
};

// E-posta doğrulama
const verifyEmail = async (token) => {
  try {
    console.log('🔵 verifyEmail model fonksiyonu çağrıldı');
    console.log('   Token:', token.substring(0, 20) + '...');
    
    // Önce kullanıcıyı bul
    const userCheck = await db.query(
      `SELECT id, email, role, tenant_id, email_verified, is_active 
       FROM users 
       WHERE verification_token = $1`,
      [token]
    );
    
    if (userCheck.rows.length === 0) {
      console.log('❌ Token ile kullanıcı bulunamadı');
      throw new Error('Geçersiz veya süresi dolmuş doğrulama tokeni');
    }
    
    const user = userCheck.rows[0];
    console.log('✅ Kullanıcı bulundu:', {
      id: user.id,
      email: user.email,
      role: user.role,
      tenant_id: user.tenant_id,
      email_verified: user.email_verified,
      is_active: user.is_active
    });
    
    // Clinic admin ise SADECE email_verified güncelle, is_active DOKUNMA
    // Diğer roller için hem email_verified hem is_active güncelle
    let updateQuery;
    
    if (user.role === 'clinic_admin') {
      console.log('🔵 Clinic admin - SADECE email_verified güncelleniyor');
      updateQuery = `
        UPDATE users 
        SET email_verified = true, 
            verification_token = NULL, 
            verification_token_expires_at = NULL,
            updated_at = CURRENT_TIMESTAMP 
        WHERE verification_token = $1 
        RETURNING 
          id, 
          email, 
          first_name, 
          last_name, 
          role, 
          tenant_id, 
          email_verified,
          is_active
      `;
    } else {
      console.log('🔵 Diğer rol - email_verified VE is_active güncelleniyor');
      updateQuery = `
        UPDATE users 
        SET email_verified = true,
            is_active = true,
            verification_token = NULL, 
            verification_token_expires_at = NULL,
            updated_at = CURRENT_TIMESTAMP 
        WHERE verification_token = $1 
        RETURNING 
          id, 
          email, 
          first_name, 
          last_name, 
          role, 
          tenant_id, 
          email_verified,
          is_active
      `;
    }
    
    const result = await db.query(updateQuery, [token]);

    if (result.rows.length === 0) {
      console.log('❌ Update başarısız');
      throw new Error('Email doğrulama güncellemesi başarısız');
    }

    const updatedUser = result.rows[0];
    console.log('✅ Email doğrulama başarılı:', {
      email: updatedUser.email,
      role: updatedUser.role,
      email_verified: updatedUser.email_verified,
      is_active: updatedUser.is_active
    });

    return updatedUser;
  } catch (error) {
    console.error('❌ verifyEmail hatası:', error);
    throw error;
  }
};

// Yeni doğrulama tokeni oluştur
const generateNewVerificationToken = async (userId) => {
  try {
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 saat
    
    const query = `
      UPDATE users
      SET 
        verification_token = $1,
        verification_token_expires_at = $2,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $3
      RETURNING id, email, first_name, last_name, verification_token
    `;
    
    const result = await db.query(query, [verificationToken, verificationExpires, userId]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return result.rows[0];
  } catch (error) {
    console.error('Doğrulama tokeni oluşturma hatası:', error);
    throw error;
  }
};

const updateUser = async (id, data) => {
  const fields = [];
  const values = [];
  let idx = 1;

  for (const key in data) {
    if (data[key] !== undefined) {
      fields.push(`${key} = $${idx}`);
      values.push(data[key]);
      idx++;
    }
  }

  const query = `UPDATE users SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`;
  values.push(id);

  const result = await db.query(query, values);
  return result.rows[0];
};

// Doktorları getir (tenant bazlı)
const getDoctors = async (tenantId, role) => {
  try {
    let query = `
      SELECT id, first_name, last_name, role, phone_number, email
      FROM users
      WHERE role = 'doctor'
        AND is_active = TRUE
    `;

    let params = [];

    // Sadece master admin ve optiva_support değilse tenant filtresi uygula
    const hasFullAccess = ['master_admin', 'optiva_support'].includes(role);

    if (!hasFullAccess) {
      query += ` AND tenant_id = $1`;
      params.push(tenantId);
    }

    query += ` ORDER BY created_at DESC`;

    const result = await db.query(query, params);
    return result.rows;
  } catch (error) {
    console.error('Doktorları getirme hatası:', error);
    throw error;
  }
};

// Tenant'a göre kullanıcıları getir
const getUsersByTenantId = async (tenantId) => {
  try {
    const query = `
      SELECT 
        id, email, first_name, last_name, phone_number, role, 
        created_at, email_verified, is_active, birth_date, tenant_id
      FROM users 
      WHERE tenant_id = $1
        AND role NOT IN ('master_admin', 'optiva_support')
      ORDER BY created_at DESC
    `;
    const result = await db.query(query, [tenantId]);
    return result.rows;
  } catch (error) {
    console.error('Tenant kullanıcılarını getirme hatası:', error);
    throw error;
  }
};

// ID ve Tenant ID'ye göre kullanıcı getir
const getUserByIdAndTenant = async (userId, tenantId) => {
  try {
    const query = `
      SELECT 
        id, email, first_name, last_name, phone_number, role, 
        created_at, email_verified, is_active, birth_date, tenant_id
      FROM users 
      WHERE id = $1 AND tenant_id = $2
    `;
    const result = await db.query(query, [userId, tenantId]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return result.rows[0];
  } catch (error) {
    console.error('Kullanıcı getirme hatası:', error);
    throw error;
  }
};

// Email ve Tenant ID'ye göre kullanıcı bul
const findUserByEmailAndTenant = async (email, tenantId) => {
  try {
    const query = `
      SELECT * FROM users 
      WHERE email = $1 AND tenant_id = $2
    `;
    const result = await db.query(query, [email, tenantId]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return result.rows[0];
  } catch (error) {
    console.error('Kullanıcı bulma hatası:', error);
    throw error;
  }
};

// Kullanıcı silme (is_active = FALSE yapma)
const softDeleteUser = async (userId) => {
  try {
    const query = `
      UPDATE users 
      SET is_active = FALSE, updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING id
    `;
    const result = await db.query(query, [userId]);
    return result.rows[0];
  } catch (error) {
    console.error('Kullanıcı silme hatası:', error);
    throw error;
  }
};

// Kullanıcı durumunu değiştir
const toggleUserStatus = async (userId) => {
  try {
    const query = `
      UPDATE users 
      SET is_active = NOT is_active, updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING id, email, first_name, last_name, is_active
    `;
    const result = await db.query(query, [userId]);
    return result.rows[0];
  } catch (error) {
    console.error('Kullanıcı durum değiştirme hatası:', error);
    throw error;
  }
};
const hardDeleteUser = async (userId) => {
  try {
    const query = `
      DELETE FROM users 
      WHERE id = $1
      RETURNING id
    `;
    const result = await db.query(query, [userId]);
    
    if (result.rows.length === 0) {
      return null;
    }
    return result.rows[0];
  } catch (error) {
    console.error('Kullanıcı silme (Hard) hatası:', error);
    throw error;
  }
};

const getUserNotificationPreferences = async (userId) => {
  const query = `
    SELECT 
      email_notifications,
      sms_notifications,
      appointment_reminders,
      app_updates,
      marketing_emails
    FROM user_notification_preferences
    WHERE user_id = $1
  `;
  
  const result = await db.query(query, [userId]);
  return result.rows[0];
};

const updateUserNotificationPreferences = async (userId, preferences) => {
  const query = `
    INSERT INTO user_notification_preferences (
      user_id,
      email_notifications,
      sms_notifications,
      appointment_reminders,
      app_updates,
      marketing_emails
    ) VALUES ($1, $2, $3, $4, $5, $6)
    ON CONFLICT (user_id)
    DO UPDATE SET
      email_notifications = EXCLUDED.email_notifications,
      sms_notifications = EXCLUDED.sms_notifications,
      appointment_reminders = EXCLUDED.appointment_reminders,
      app_updates = EXCLUDED.app_updates,
      marketing_emails = EXCLUDED.marketing_emails,
      updated_at = CURRENT_TIMESTAMP
    RETURNING *
  `;
  
  const result = await db.query(query, [
    userId,
    preferences.emailNotifications,
    preferences.smsNotifications,
    preferences.appointmentReminders,
    preferences.appUpdates,
    preferences.marketingEmails
  ]);
  
  return result.rows[0];
};

module.exports = {
  createUser,
  findUserByEmail,
  findUserById,
  getTenantById,
  updatePassword,
  validatePassword,
  getAllUsers,
  updateRole,
  findUserByVerificationToken,
  verifyEmail,
  generateNewVerificationToken,
  updateUser,
  getDoctors,
  getUsersByTenantId,
  getUserByIdAndTenant,
  findUserByEmailAndTenant,
  softDeleteUser,
  toggleUserStatus,
  hardDeleteUser,
  getUserNotificationPreferences,
  updateUserNotificationPreferences
};