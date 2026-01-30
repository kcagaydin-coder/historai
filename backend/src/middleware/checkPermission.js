const { PERMISSIONS } = require('../config/permissions');

const checkPermission = (actionKey) => {
  return (req, res, next) => {
    try {
      const userRole = req.user?.role;
      
      if (!userRole) {
        return res.status(401).json({
          success: false,
          message: 'Kimlik doğrulaması gerekli'
        });
      }

      const allowedRoles = PERMISSIONS[actionKey];
      
      if (!allowedRoles) {
        return res.status(500).json({
          success: false,
          message: 'İzin tanımı bulunamadı: ' + actionKey
        });
      }

      if (actionKey === 'patients.view_full' && userRole === 'optiva_support') {
        const maskedPermission = PERMISSIONS['patients.view_masked'];
        if (maskedPermission && maskedPermission.includes(userRole)) {
          return next(); // İzin ver, ama maskelenmiş veri dönecek
        }
      }

      if (!allowedRoles.includes(userRole)) {
        console.log(`[RBAC] Yetkisiz erişim: ${req.user.id} - ${actionKey} - ${req.ip}`);
        
        return res.status(403).json({
          success: false,
          message: 'Bu işlem için yetkiniz bulunmuyor',
          required: allowedRoles,
          yourRole: userRole
        });
      }

      next();
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: 'Yetkilendirme hatası: ' + error.message
      });
    }
  };
};

module.exports = checkPermission;