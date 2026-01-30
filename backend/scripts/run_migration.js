const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

// .env dosyasını doğru yoldan yükle
dotenv.config({ path: path.join(__dirname, '../.env') });

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD
});

async function runMigration(migrationFile) {
  try {
    const filePath = path.join(__dirname, '../src/db/migrations', migrationFile);
    const sql = fs.readFileSync(filePath, 'utf8');
    
    console.log(`Migrasyon dosyası çalıştırılıyor: ${migrationFile}`);
    
    const client = await pool.connect();
    try {
      await client.query(sql);
      console.log(`${migrationFile} başarıyla uygulandı`);
    } finally {
      client.release();
    }
  } catch (err) {
    console.error(`Migrasyon hatası: ${err.message}`);
    throw err;
  }
}

async function main() {
  const migrationFile = process.argv[2];
  
  if (!migrationFile) {
    console.error('Migrasyon dosyası belirtilmedi. Kullanım: node run_migration.js <dosya_adı>');
    process.exit(1);
  }
  
  try {
    await runMigration(migrationFile);
    console.log('Migrasyon başarıyla tamamlandı');
  } catch (err) {
    console.error('Migrasyon başarısız oldu:', err);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

main(); 