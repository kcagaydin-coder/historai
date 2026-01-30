const express = require('express');
const router = express.Router();
const { check } = require('express-validator');
const authMiddleware = require('../middleware/auth');
const { loadTenant, requireTenant, requireMasterAdmin } = require('../middleware/tenantIsolation');
const userController = require('../controllers/user');


// Kendi kliniğindeki tüm kullanıcıları getir
router.get(
  '/',
  authMiddleware,
  loadTenant,
  requireTenant,
  userController.getAllUsersInTenant
);

// Kendi kliniğindeki bir kullanıcıyı getir
router.get(
  '/:id',
  authMiddleware,
  loadTenant,
  requireTenant,
  userController.getUserById
);

// Kendi kliniğine yeni kullanıcı ekle
router.post(
  '/',
  authMiddleware,
  loadTenant,
  requireTenant,
  [
    check('email', 'Geçerli bir e-posta giriniz').isEmail(),
    check('password', 'Şifre en az 6 karakter olmalıdır').isLength({ min: 6 }),
    check('first_name', 'Ad alanı gereklidir').not().isEmpty(),
    check('last_name', 'Soyad alanı gereklidir').not().isEmpty(),
    check('role', 'Rol gereklidir').isIn(['doctor', 'nurse', 'receptionist', 'assistant', 'user'])
  ],
  userController.createUserInTenant
);

// Kendi kliniğindeki bir kullanıcıyı güncelle
router.put(
  '/:id',
  authMiddleware,
  loadTenant,
  requireTenant,
  userController.updateUserInTenant
);

// Kendi kliniğindeki bir kullanıcıyı sil
router.delete(
  '/:id',
  authMiddleware,
  loadTenant,
  requireTenant,
  userController.deleteUserInTenant
);

// Kullanıcıyı aktif/pasif yap
router.patch(
  '/:id/toggle-status',
  authMiddleware,
  loadTenant,
  requireTenant,
  userController.toggleUserStatus
);

// Tüm kliniklerdeki tüm kullanıcıları getir (Master Admin)
router.get(
  '/master/all-users',
  authMiddleware,
  loadTenant,
  requireMasterAdmin,
  userController.getAllUsersAllTenants
);

// Belirli bir klinikteki kullanıcıları getir (Master Admin)
router.get(
  '/master/tenant/:tenantId/users',
  authMiddleware,
  loadTenant,
  requireMasterAdmin,
  userController.getUsersByTenantId
);

module.exports = router;