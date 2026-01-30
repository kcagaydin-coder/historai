const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');

router.post('/exam', authMiddleware, (req, res) => {
  console.log('📩 Mock E-Nabız exam isteği:', req.body);
  
    const isSuccess = Math.random() > 0.3;
    //const isSuccess = false;
    //const isSuccess = true;

  
  if (isSuccess) {
    return res.status(200).json({
      success: true,
      message: 'Muayene başarıyla kaydedildi',
      enabizId: `ENB-${Date.now()}`
    });
  } else {
    return res.status(500).json({
      success: false,
      message: 'E-Nabız servisi geçici olarak erişilemez'
    });
  }
});

router.post('/document', authMiddleware, (req, res) => {
  console.log('📩 Mock E-Nabız document isteği:', req.body);
  
   const isSuccess = Math.random() > 0.3;
     // const isSuccess = false;
    //const isSuccess = true;
  
  if (isSuccess) {
    return res.status(200).json({
      success: true,
      message: 'Doküman başarıyla kaydedildi',
      enabizId: `DOC-${Date.now()}`
    });
  } else {
    return res.status(500).json({
      success: false,
      message: 'E-Nabız servisi geçici olarak erişilemez'
    });
  }
});

module.exports = router;