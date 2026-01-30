module.exports = {
    // Mock E-Nabız endpoint (şimdilik)
    mockEndpoint: process.env.ENABIZ_MOCK_URL || 'http://localhost:5001/mock-enabiz',
    
    // Gerçek E-Nabız endpoint (gelecekte kullanılacak)
    realEndpoint: process.env.ENABIZ_REAL_URL || 'https://enabiz.gov.tr/api',
    
    // Şimdilik mock kullanıyoruz
    useMock: process.env.ENABIZ_USE_MOCK !== 'false', // default true
    
    // Retry ayarları
    maxRetryCount: 3,
    retryDelayMs: 5000, // 5 saniye
    
    // Timeout
    requestTimeout: 30000 // 30 saniye
  };
  