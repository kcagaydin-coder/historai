async function loadTenant(req, res, next) {
  if (!req.user?.id) {
    return res.status(401).json({ 
      success: false, 
      message: 'Unauthorized' 
    });
  }

  try {
    const db = require('../config/db');
    
    const result = await db.query(
      'SELECT id, tenant_id, role FROM users WHERE id = $1',
      [req.user.id]
    );

    if (!result.rows[0]) {
      return res.status(401).json({ 
        success: false, 
        message: 'User not found' 
      });
    }

    const user = result.rows[0];

    // Master admin ve optiva_support herhangi bir tenant'a erişebilir
    const hasFullAccess = ['master_admin', 'optiva_support'].includes(user.role);

    if (hasFullAccess) {
      req.tenantId = req.query.tenant_id || req.body.tenant_id || null;
      req.isMasterAdmin = true;
    } else {
      // Normal kullanıcılar sadece kendi tenant'larına erişir
      req.tenantId = user.tenant_id;
      req.isMasterAdmin = false;
    }

    next();
  } catch (error) {
    console.error('Tenant loading error:', error);
    return res.status(500).json({ 
      success: false, 
      message: 'Server error' 
    });
  }
}

function requireTenant(req, res, next) {
  if (req.isMasterAdmin) {
    return next();
  }
  
  if (!req.tenantId) {
    return res.status(403).json({ 
      success: false, 
      message: 'No tenant access' 
    });
  }
  
  next();
}

function requireMasterAdmin(req, res, next) {
  if (!req.isMasterAdmin) {
    return res.status(403).json({ 
      success: false, 
      message: 'Master admin access required' 
    });
  }
  next();
}

module.exports = { 
  loadTenant, 
  requireTenant, 
  requireMasterAdmin 
};