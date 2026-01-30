const redis = require('redis');
require('dotenv').config();

const redisClient = redis.createClient({
  socket: {
    host: process.env.REDIS_HOST || 'redis',
    port: process.env.REDIS_PORT || 6379
  }
});
redisClient.on('error', (err) => {
  console.error('Redis bağlantı hatası:', err);
});

redisClient.on('connect', () => {
  console.log('Redis sunucusuna bağlandı');
});

// Redis Client'ı başlat
(async () => {
  try {
    await redisClient.connect();
  } catch (err) {
    console.error('Redis bağlantı hatası:', err);
  }
})();

module.exports = redisClient;
