const { Pool, types } = require('pg'); // types'ı içeri aktardık
require('dotenv').config();

// --- ZAMAN DİLİMİ DÜZELTMESİ ---
// 1114: TIMESTAMP (Zaman dilimsiz)
// 1184: TIMESTAMPTZ (Zaman dilimli)
// Bu ayar, DB'den gelen tarihleri JS Date objesine çevirmeden 
// olduğu gibi (string) bırakır, böylece 3 saat geri gitmez.
types.setTypeParser(1082, (stringValue) => stringValue);
types.setTypeParser(1114, (stringValue) => stringValue);
types.setTypeParser(1184, (stringValue) => stringValue);
// ------------------------------

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

// Veritabanı bağlantısını test et
pool.connect((err, client, release) => {
  if (err) {
    console.error('Veritabanı bağlantı hatası:', err);
  } else {
    console.log('PostgreSQL veritabanına bağlandı');
    release();
  }
});

module.exports = {
  query: (text, params) => pool.query(text, params),
  pool,
  getClient: () => pool.connect(),
};