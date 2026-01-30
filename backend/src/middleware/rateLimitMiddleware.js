const rateLimit = require('express-rate-limit');
const slowDown = require('express-slow-down');

// Login endpoint için rate limiter
const loginLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 dakika
  max: 5, // 5 istek
  message: {
    success: false,
    message: 'Çok fazla giriş denemesi yaptınız. Lütfen 5 dakika sonra tekrar deneyin.',
    retryAfter: '5 dakika'
  },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: false,
  skipFailedRequests: false,
  
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message: 'Çok fazla giriş denemesi yaptınız. Lütfen 5 dakika sonra tekrar deneyin.',
      retryAfter: Math.ceil((req.rateLimit.resetTime - Date.now()) / 1000 / 60) + ' dakika'
    });
  }
});

// Forgot password endpoint için rate limiter
const forgotPasswordLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 dakika
  max: 3, // 3 istek
  message: {
    success: false,
    message: 'Çok fazla şifre sıfırlama talebi gönderdiniz. Lütfen 10 dakika sonra tekrar deneyin.',
    retryAfter: '10 dakika'
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message: 'Çok fazla şifre sıfırlama talebi gönderdiniz. Lütfen 10 dakika sonra tekrar deneyin.',
      retryAfter: Math.ceil((req.rateLimit.resetTime - Date.now()) / 1000 / 60) + ' dakika'
    });
  }
});

// Public signup endpoint için rate limiter
const signupLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 saat
  max: 3,
  message: {
    success: false,
    message: 'Çok fazla kayıt denemesi yaptınız. Lütfen 1 saat sonra tekrar deneyin.',
    retryAfter: '1 saat'
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message: 'Çok fazla kayıt denemesi yaptınız. Lütfen 1 saat sonra tekrar deneyin.',
      retryAfter: Math.ceil((req.rateLimit.resetTime - Date.now()) / 1000 / 60 / 60) + ' saat'
    });
  }
});

// Genel API rate limiter
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 dakika
  max: 100000, // 100000 istek
  message: {
    success: false,
    message: 'Çok fazla istek gönderdiniz. Lütfen daha sonra tekrar deneyin.'
  },
  standardHeaders: true,
  legacyHeaders: false
});

// Speed limiter
const speedLimiter = slowDown({
  windowMs: 15 * 60 * 1000, // 15 dakika
  delayAfter: 50, // 50 istekten sonra yavaşlatmaya başla
  delayMs: () => 500 // Her istek için 500ms gecikme ekle
});

// Email bazlı rate limiter 
const createEmailBasedLimiter = (windowMs, max) => {
  const requests = new Map();
  
  return (req, res, next) => {
    const email = req.body?.email || 'anonymous';
    const now = Date.now();
    const key = `email_${email}`;
    
    // Eski kayıtları temizle
    if (requests.has(key)) {
      const data = requests.get(key);
      if (now - data.firstRequest > windowMs) {
        requests.delete(key);
      }
    }
    
    // Rate limit kontrolü
    if (!requests.has(key)) {
      requests.set(key, { count: 1, firstRequest: now });
      return next();
    }
    
    const data = requests.get(key);
    
    if (data.count >= max) {
      const resetTime = data.firstRequest + windowMs;
      const waitMinutes = Math.ceil((resetTime - now) / 1000 / 60);
      
      return res.status(429).json({
        success: false,
        message: 'Bu e-posta adresi ile çok fazla deneme yapıldı. Lütfen daha sonra tekrar deneyin.',
        retryAfter: `${waitMinutes} dakika`
      });
    }
    
    data.count++;
    requests.set(key, data);
    next();
  };
};

// Login için email bazlı limiter
const loginEmailLimiter = createEmailBasedLimiter(15 * 60 * 1000, 10);

// Redis ile gelişmiş rate limiting
const createRedisRateLimiter = (redisClient, options) => {
  return async (req, res, next) => {
    if (!redisClient || !redisClient.isReady) {
      return next();
    }

    const key = `rate_limit:${options.prefix}:${req.ip}`;
    
    try {
      const current = await redisClient.incr(key);
      
      if (current === 1) {
        await redisClient.expire(key, options.windowSeconds);
      }
      
      if (current > options.max) {
        const ttl = await redisClient.ttl(key);
        return res.status(429).json({
          success: false,
          message: options.message || 'Çok fazla istek. Lütfen bekleyin.',
          retryAfter: `${Math.ceil(ttl / 60)} dakika`
        });
      }
      
      res.setHeader('X-RateLimit-Limit', options.max);
      res.setHeader('X-RateLimit-Remaining', Math.max(0, options.max - current));
      
      next();
    } catch (error) {
      console.error('Redis rate limit hatası:', error);
      next();
    }
  };
};

// Progresif gecikme
const createProgressiveDelay = (redisClient) => {
  return async (req, res, next) => {
    if (!redisClient || !redisClient.isReady) {
      return next();
    }

    const key = `failed_attempts:${req.ip}:${req.body?.email || 'unknown'}`;
    
    try {
      const attempts = await redisClient.get(key);
      const attemptCount = parseInt(attempts) || 0;
      
      if (attemptCount > 0) {
        const delay = Math.min(Math.pow(2, attemptCount) * 1000, 30000);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
      
      next();
    } catch (error) {
      console.error('Progressive delay hatası:', error);
      next();
    }
  };
};

// Başarısız giriş takibi
const trackFailedLogin = async (redisClient, email, ip) => {
  if (!redisClient || !redisClient.isReady) return;
  
  const key = `failed_attempts:${ip}:${email}`;
  try {
    await redisClient.incr(key);
    await redisClient.expire(key, 300);
    
    const attempts = await redisClient.get(key);
    console.log(`❌ Başarısız giriş - Email: ${email}, IP: ${ip}, Toplam: ${attempts}/5`);
  } catch (error) {
    console.error('Failed login tracking hatası:', error);
  }
};

// Başarılı girişte sıfırla
const resetFailedLogin = async (redisClient, email, ip) => {
  if (!redisClient || !redisClient.isReady) return;
  
  const key = `failed_attempts:${ip}:${email}`;
  try {
    await redisClient.del(key);
  } catch (error) {
    console.error('Reset failed login hatası:', error);
  }
};

module.exports = {
  loginLimiter,
  forgotPasswordLimiter,
  signupLimiter,
  apiLimiter,
  speedLimiter,
  loginEmailLimiter,
  createRedisRateLimiter,
  createProgressiveDelay,
  trackFailedLogin,
  resetFailedLogin
};