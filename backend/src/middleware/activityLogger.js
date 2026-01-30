const logService = require('../services/logService');

const activityLogger = (actionType) => {
  return async (req, res, next) => {
    const originalJson = res.json;
    
    res.json = function(data) {
      if (data.success) {
        logService.logActivity({
          tenant_id: req.tenantId,
          user_id: req.user?.id,
          action_type: actionType,
          action_details: {
            endpoint: req.originalUrl,
            method: req.method,
            body: req.body,
            query: req.query
          },
          target_id: req.params.id || req.body.id || null,
          target_type: req.params.type || null,
          ip_address: req.ip || req.connection.remoteAddress,
          user_agent: req.get('user-agent')
        }).catch(err => {
          console.error('Activity log error:', err);
        });
      }
      
      return originalJson.call(this, data);
    };
    
    next();
  };
};

module.exports = activityLogger;