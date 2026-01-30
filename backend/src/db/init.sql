-- Database: dental_db

-- İlk olarak veritabanını oluşturalım (eğer yeni kurulacaksa)
-- CREATE DATABASE dental_db;

-- Klinik/Tenant tablosu
CREATE TABLE IF NOT EXISTS tenants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_name VARCHAR(255) NOT NULL,
  contact_email VARCHAR(255) NOT NULL,
  contact_phone VARCHAR(20),
  address TEXT,
  status VARCHAR(20) DEFAULT 'pending', -- pending, active, suspended
  subdomain VARCHAR(100) UNIQUE,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  approved_at TIMESTAMPTZ,
  approved_by INTEGER, -- Master admin user id
  is_active BOOLEAN DEFAULT TRUE
);

-- Kullanıcı tablosu
-- Kullanıcı tablosu (güncel)
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  phone_number VARCHAR(20),
  role VARCHAR(50) NOT NULL DEFAULT 'user',
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  email_verified BOOLEAN DEFAULT FALSE,
  verification_token VARCHAR(255),
  verification_token_expires_at TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT FALSE,
  birth_date DATE
);

INSERT INTO users (
  tenant_id,
  email,
  password,
  first_name,
  last_name,
  role,
  is_active,
  email_verified
) VALUES (
  NULL,
  'master@system.com',
  '$2b$10$YE0WqMKrJCziU90Y2p/lRuIr8SdudXTM60YKekbMHMTwUxt0Rzvyy',
  'Master',
  'Admin',
  'master_admin',
  true,
  true
);

-- Hasta tablosu
CREATE TABLE IF NOT EXISTS patients (
  id SERIAL PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  phone_number VARCHAR(20) NOT NULL,
  identity_number VARCHAR(20) NOT NULL UNIQUE, -- TC Kimlik No
  birth_date DATE,
  birth_place VARCHAR(100),
  sms_permission BOOLEAN DEFAULT TRUE,
  nationality VARCHAR(50) DEFAULT 'TC',
  protocol_number VARCHAR(50),
  doctor_id INTEGER REFERENCES users(id),
  patient_group VARCHAR(100),
  important_note TEXT,
  profession VARCHAR(100),
  reference VARCHAR(100),
  gender VARCHAR(20),
  blood_type VARCHAR(10),
  face_shape VARCHAR(50),
  patient_type VARCHAR(50),
  health_type VARCHAR(50),
  email VARCHAR(255),
  discount_percentage INTEGER DEFAULT 0,
  insurance_provider VARCHAR(255),
  insurance_number VARCHAR(255),
  title VARCHAR(50),
  how_found VARCHAR(100),
  referred_by_patient_id INTEGER,
  height VARCHAR(10),
  weight VARCHAR(10),
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Hasta acil durum kişi bilgileri tablosu
CREATE TABLE IF NOT EXISTS emergency_contacts (
  id SERIAL PRIMARY KEY,
  patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100),
  phone_number VARCHAR(20) NOT NULL,
  relationship VARCHAR(50),
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Hasta anamnez bilgileri tablosu
CREATE TABLE IF NOT EXISTS anamnesis (
  id SERIAL PRIMARY KEY,
  patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  previous_treatments TEXT,
  current_treatment BOOLEAN DEFAULT FALSE,
  current_medication TEXT,
  has_disease BOOLEAN DEFAULT FALSE,
  disease_details TEXT,
  radiotherapy BOOLEAN DEFAULT FALSE,
  bleeding_problem BOOLEAN DEFAULT FALSE,
  drug_allergy BOOLEAN DEFAULT FALSE,
  allergy_details TEXT,
  other_medical_issues TEXT,
  pregnancy_info TEXT,
  bad_habits TEXT,
  last_dental_visit DATE,
  previous_dentist VARCHAR(100),
  dental_complaint TEXT,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Hasta iletişim bilgileri tablosu
CREATE TABLE IF NOT EXISTS patient_contacts (
  id SERIAL PRIMARY KEY,
  patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  secondary_phone VARCHAR(20),
  work_phone VARCHAR(20),
  fax VARCHAR(20),
  home_phone VARCHAR(20),
  email VARCHAR(255),
  home_address TEXT,
  city VARCHAR(100),
  district VARCHAR(100),
  neighborhood VARCHAR(100),
  work_address TEXT,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);


-- Hasta not tablosu
CREATE TABLE IF NOT EXISTS patient_notes (
  id SERIAL PRIMARY KEY,
  patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  note TEXT NOT NULL,
  created_by INTEGER REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Randevu tablosu
CREATE TABLE IF NOT EXISTS appointments (
  id SERIAL PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,  
  patient_id INTEGER REFERENCES patients(id) ON DELETE CASCADE,
  
  -- Hızlı randevu için (patient_name ve phone_number dolu olacak)
  patient_name VARCHAR(255),
  phone_number VARCHAR(20),
  is_quick_appointment BOOLEAN DEFAULT false NOT NULL,
  
  doctor_id INTEGER NOT NULL REFERENCES users(id),
  appointment_type VARCHAR(100) NOT NULL,
  appointment_date TIMESTAMPTZ NOT NULL,
  duration INTEGER NOT NULL DEFAULT 30,
  status VARCHAR(50) NOT NULL DEFAULT 'scheduled',
  notes TEXT,
  patient_condition VARCHAR(10) DEFAULT 'easy',
  tooth_number VARCHAR(400),
  tooth_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);


-- Tedavi türleri tablosu (zaten CREATE TABLE yapıldıysa tekrar çalışmaz)
CREATE TABLE treatment_types (
  id SERIAL PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,  -- ✅ NOT NULL kaldırıldı
  name VARCHAR(100) NOT NULL,
  description TEXT,
  price NUMERIC(10, 2) NOT NULL,
  model_key VARCHAR(50) UNIQUE,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT treatment_types_tenant_model_key_unique
    UNIQUE (tenant_id, model_key)
);


-- -- Varsayılan tedavi türleri
-- INSERT INTO treatment_types (tenant_id, name, description, model_key, price)
-- VALUES
--   (
--     NULL,
--     'Genel Muayene',
--     'Ağız ve diş sağlığının genel olarak değerlendirildiği rutin kontrol muayenesi.',
--     'Base',
--     500
--   ),
--   (
--     NULL,
--     'Dolgu',
--     'Çürük veya madde kaybı olan dişin dolgu materyali ile restore edilmesi.',
--     'Filling',
--     2500
--   ),
--   (
--     NULL,
--     'Kanal Tedavisi',
--     'Diş sinirlerinin temizlenip kök kanallarının doldurulması işlemi.',
--     'RootCanal',
--     6000
--   ),
--   (
--     NULL,
--     'Kaplama',
--     'Hasarlı dişin estetik ve fonksiyonel olarak kaplama ile güçlendirilmesi.',
--     'CrownBase',
--     7000
--   ),
--   (
--     NULL,
--     'Veneer',
--     'Ön dişlerde estetik amaçlı uygulanan ince porselen kaplama.',
--     'Veneer',
--     8000
--   ),
--   (
--     NULL,
--     'İmplant',
--     'Eksik dişlerin yerine çene kemiğine yerleştirilen titanyum vida uygulaması.',
--     'ImplantTop',
--     18000
--   ),
--   (
--     NULL,
--     'Ortodonti',
--     'Dişlerin ve çenenin ideal konuma getirilmesi için uygulanan tel tedavisi.',
--     'BracerBase',
--     20000
--   ),
--   (
--     NULL,
--     'Diş Çekimi',
--     'Kurtarılamayan dişin cerrahi veya basit yöntemlerle ağızdan uzaklaştırılması.',
--     NULL,
--     1500
--   );

-- Diagnoz tablosu
CREATE TABLE IF NOT EXISTS diagnoses (
  id SERIAL PRIMARY KEY,
  patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  doctor_id INTEGER NOT NULL REFERENCES users(id),
  description TEXT NOT NULL,
  diagnosis_date TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Tedavi tablosu
CREATE TABLE IF NOT EXISTS treatments (
  id SERIAL PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  doctor_id INTEGER NOT NULL REFERENCES users(id),
  treatment_type_id INTEGER NOT NULL REFERENCES treatment_types(id),
  description TEXT NOT NULL,
  tooth_number VARCHAR(400),
  tooth_count INTEGER DEFAULT 1,
  price DECIMAL(10, 2) NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'planned', -- planned, in-progress, completed
  treatment_date TIMESTAMPTZ,
  control_date TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Görüşme tablosu
CREATE TABLE IF NOT EXISTS consultations (
  id SERIAL PRIMARY KEY,
  patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  consultation_date TIMESTAMPTZ NOT NULL,
  consultation_type VARCHAR(100) NOT NULL,
  notes TEXT,
  status VARCHAR(50) NOT NULL DEFAULT 'planned', -- planned, in-progress, completed
  user_id INTEGER REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Stok/Depo tablosu
CREATE TABLE IF NOT EXISTS inventory_depots (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Tedarikçi tablosu
CREATE TABLE IF NOT EXISTS suppliers (
  id SERIAL PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  contact_person VARCHAR(100),
  phone VARCHAR(20),
  email VARCHAR(255),
  address TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO suppliers (name, contact_person, phone, email, address, notes, created_at, updated_at) VALUES
('DentalSupplies Inc.', '', '', '', '', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('MedTech Solutions', '', '', '', '', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('MediGuard', '', '', '', '', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('PharmaDent', '', '', '', '', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('OrthoDental', '', '', '', '', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('ImplantTech', '', '', '', '', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- Stok ürünleri tablosu
CREATE TABLE IF NOT EXISTS inventory_items (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  code VARCHAR(50) UNIQUE,
  description TEXT,
  critical_stock_level INTEGER DEFAULT 10,
  unit VARCHAR(50) DEFAULT 'adet',
  unit_price DECIMAL(10, 2),
  depot_id INTEGER REFERENCES inventory_depots(id),
  supplier_id INTEGER REFERENCES suppliers(id),
  current_stock INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Cihaz tablosu
CREATE TABLE IF NOT EXISTS devices (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  sterilization_note TEXT,
  sterilization_period_days INTEGER DEFAULT 30,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Stok haraketleri tablosu
CREATE TABLE IF NOT EXISTS inventory_transactions (
  id SERIAL PRIMARY KEY,
  inventory_item_id INTEGER NOT NULL REFERENCES inventory_items(id),
  supplier_id INTEGER REFERENCES suppliers(id),
  transaction_type VARCHAR(50) NOT NULL, -- GIRIS, CIKIS
  transaction_date TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  quantity INTEGER NOT NULL,
  unit_price DECIMAL(10, 2),
  notes TEXT,
  doctor_id INTEGER REFERENCES users(id), -- işlem yapan doktor
  user_id INTEGER NOT NULL REFERENCES users(id), -- işlem yapan kullanıcı
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Giderler tablosu
CREATE TABLE IF NOT EXISTS expenses (
  id SERIAL PRIMARY KEY,
  payee VARCHAR(255) NOT NULL, -- Ödeme yapılacak kurum/kişi
  expense_tag VARCHAR(100), -- Ödeme etiketi
  payment_method VARCHAR(50) NOT NULL, -- Ödeme yöntemi
  payment_date DATE NOT NULL, -- Ödeme günü
  reminder_date DATE, -- Ödeme hatırlatma
  expense_group VARCHAR(100), -- Ödeme grubu
  amount DECIMAL(10, 2) NOT NULL, -- Ödeme tutarı
  planned_payment_date DATE, -- Planlanan ödeme günü
  status VARCHAR(50) DEFAULT 'pending', -- pending, paid
  notes TEXT,
  created_by INTEGER NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Kasa tablosu
CREATE TABLE IF NOT EXISTS cashboxes (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  current_balance DECIMAL(10, 2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO cashboxes (name, description, current_balance, created_at, updated_at)
VALUES ('Ana Kasa', 'Sistemdeki varsayılan işlem kasası', 0.00, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
RETURNING id;

-- Kasa haraketleri tablosu
CREATE TABLE IF NOT EXISTS cashbox_transactions (
  id SERIAL PRIMARY KEY,
  cashbox_id INTEGER NOT NULL REFERENCES cashboxes(id),
  transaction_type VARCHAR(50) NOT NULL, -- GIRIS, CIKIS
  amount DECIMAL(10, 2) NOT NULL,
  description TEXT,
  transaction_date TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  related_patient_id INTEGER REFERENCES patients(id),
  related_treatment_id INTEGER REFERENCES treatments(id),
  related_expense_id INTEGER REFERENCES expenses(id),
  created_by INTEGER NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);


-- SMS/Email işlemleri tablosu
CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  appointment_id INTEGER REFERENCES appointments(id) ON DELETE CASCADE,
  treatment_id INTEGER REFERENCES treatments(id) ON DELETE CASCADE,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  type VARCHAR(50) NOT NULL,
  notification_type VARCHAR(50) NOT NULL DEFAULT 'email',
  notification_status VARCHAR(50) NOT NULL DEFAULT 'pending',
  subject VARCHAR(255),
  content TEXT,
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  error_message TEXT
);

-- Notification Settings Tablosu
CREATE TABLE IF NOT EXISTS notification_templates (
  id SERIAL PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,  
  name VARCHAR(255) NOT NULL,
  type VARCHAR(20) NOT NULL CHECK (type IN ('email', 'sms')),
  subject VARCHAR(255), 
  content TEXT NOT NULL,
  category VARCHAR(50) DEFAULT 'custom' CHECK (category IN ('appointment', 'treatment', 'birthday', 'missed', 'promotion', 'custom')),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT unique_template_name_per_tenant UNIQUE (tenant_id, name)
);


CREATE TABLE IF NOT EXISTS notification_settings (
  id SERIAL PRIMARY KEY,
  tenant_id UUID UNIQUE NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,  
  appointment_reminder_enabled BOOLEAN DEFAULT true,
  appointment_reminder_hours INTEGER DEFAULT 48,
  appointment_reminder_template_id INTEGER REFERENCES notification_templates(id) ON DELETE SET NULL,  
  missed_appointment_enabled BOOLEAN DEFAULT true,
  missed_appointment_template_id INTEGER REFERENCES notification_templates(id) ON DELETE SET NULL,  
  birthday_notification_enabled BOOLEAN DEFAULT true,
  birthday_notification_template_id INTEGER REFERENCES notification_templates(id) ON DELETE SET NULL,  
  treatment_reminder_enabled BOOLEAN DEFAULT false,
  treatment_reminder_hours INTEGER DEFAULT 48,
  treatment_reminder_template_id INTEGER REFERENCES notification_templates(id) ON DELETE SET NULL,
  promotions_enabled BOOLEAN DEFAULT false,
  send_email BOOLEAN DEFAULT true,
  send_sms BOOLEAN DEFAULT true,
  smtp_host VARCHAR(255) DEFAULT 'smtp.resend.com',
  smtp_port INTEGER DEFAULT 587,
  smtp_username VARCHAR(255) DEFAULT 'resend',
  smtp_password TEXT,
  smtp_from_email VARCHAR(255),
  smtp_from_name VARCHAR(255),
  smtp_use_ssl BOOLEAN DEFAULT false,
  sms_api_key TEXT,
  sms_api_hash TEXT,
  sms_sender_name TEXT,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

--  gelir / gider transactions tablosu
CREATE TABLE IF NOT EXISTS transactions (
    id SERIAL PRIMARY KEY,
    tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
    type VARCHAR(10) NOT NULL,
    amount NUMERIC(12,2) NOT NULL,
    date TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    description TEXT,
    category VARCHAR(50),
    payment_method VARCHAR(50),
    status VARCHAR(20) DEFAULT 'tamamlandı',
    related_id VARCHAR(50),
    notes TEXT,
    tax_rate NUMERIC(5,2) DEFAULT 0,
    discount NUMERIC(5,2) DEFAULT 0,
    net_amount NUMERIC(12,2) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    created_by INTEGER REFERENCES users(id),
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS consultation_types (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO consultation_types (name, description) VALUES
  ('İlk Muayene', 'Hastanın ilk defa kliniğe başvurduğu genel muayene'),
  ('Kontrol Muayenesi', 'Daha önce yapılan tedavilerin ve ağız sağlığının kontrolü'),
  ('Acil Muayene', 'Ağrı, şişlik veya acil şikayetlerle yapılan muayene'),
  ('Ortodonti Konsültasyonu', 'Ortodontik tedavi gereksiniminin değerlendirilmesi'),
  ('Cerrahi Konsültasyonu', 'Diş çekimi, implant gibi cerrahi işlemler için değerlendirme'),
  ('Protez Konsültasyonu', 'Protez planlaması ve uygunluk değerlendirmesi'),
  ('Estetik Konsültasyonu', 'Beyazlatma, estetik dolgular ve gülüş tasarımı için görüşme')
ON CONFLICT (name) DO NOTHING;


CREATE TABLE IF NOT EXISTS stock_categories (
  id SERIAL PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO stock_categories (name, created_at, updated_at) VALUES
('Dolgu Malzemesi', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('Ekipman', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('Koruyucu Malzeme', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('İlaç', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('Ortodonti', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('İmplant', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('Alet', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('Sarf Malzeme', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

CREATE TABLE IF NOT EXISTS finance_categories (
  id SERIAL PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  value VARCHAR(100) NOT NULL UNIQUE,
  type VARCHAR(10) NOT NULL CHECK (type IN ('gelir', 'gider')),
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO finance_categories (name, value, type) VALUES
('Tedavi Ödemesi', 'tedavi', 'gelir'),
('Konsültasyon', 'konsultasyon', 'gelir'),
('Sigorta', 'sigorta', 'gelir'),
('Diğer', 'diger', 'gelir'),
('Sarf Malzeme', 'malzeme', 'gider'),
('Cihaz/Ekipman', 'cihaz', 'gider'),
('Kira', 'kira', 'gider'),
('Fatura', 'fatura', 'gider'),
('Personel Maaşı', 'maas', 'gider'),
('Vergi', 'vergi', 'gider'),
('Diğer', 'diger_gider', 'gider');

CREATE TABLE IF NOT EXISTS payment_methods (
    id SERIAL PRIMARY KEY,
    tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    value VARCHAR(50) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO payment_methods (name, value) VALUES
('Nakit', 'nakit'),
('Kredi Kartı', 'krediKartı'),
('Banka Transferi', 'banka'),
('Çek', 'çek'),
('Senet', 'senet'),
('Sigorta Ödemesi', 'sigorta');

CREATE TABLE IF NOT EXISTS support (
    id SERIAL PRIMARY KEY,
    tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    category VARCHAR(100),
    status VARCHAR(50) DEFAULT 'open',
    priority VARCHAR(50) DEFAULT 'medium',
    assigned_to VARCHAR(100) DEFAULT 'Unassigned',
    created_by VARCHAR(100),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    replies JSONB DEFAULT '[]'
);

-- SSS (FAQ) tablosu
CREATE TABLE IF NOT EXISTS faq (
    id SERIAL PRIMARY KEY,
    tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    category VARCHAR(100),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO faq (id, question, answer, category, created_at) VALUES
(1, 'Hasta kaydı nasıl oluşturulur?', 'Hasta kayıtları için "Yeni Hasta" butonuna tıklayın.', 'Hasta Yönetimi', CURRENT_TIMESTAMP),
(2, 'Randevu nasıl oluşturulur?', 'Randevular sayfasındaki "Yeni Randevu" butonuna tıklayın.', 'Randevu Sistemi', CURRENT_TIMESTAMP),
(3, 'Otomatik SMS hatırlatmaları nasıl ayarlanır?', 'Ayarlar > Bildirim Ayarları sekmesinden yapabilirsiniz.', 'SMS ve Email', CURRENT_TIMESTAMP),
(4, 'Finansal raporlar nasıl oluşturulur?', 'Finans > Raporlar sayfasından rapor oluşturun.', 'Finans', CURRENT_TIMESTAMP),
(5, 'Kullanıcı yetkileri nasıl değiştirilir?', 'Ayarlar > Kullanıcı Yönetimi kısmından düzenleyin.', 'Ayarlar', CURRENT_TIMESTAMP),
(6, 'Yedekleme nasıl yapılır?', 'Ayarlar > Sistem Ayarları > Yedekleme kısmından yapabilirsiniz.', 'Ayarlar', CURRENT_TIMESTAMP);

CREATE TABLE IF NOT EXISTS support_categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO support_categories (name) VALUES
('Teknik Sorun'),
('Kullanım Sorunu'),
('Öneri/İstek'),
('Hata Bildirimi'),
('Diğer');

CREATE TABLE IF NOT EXISTS support_assignees (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(255) NOT NULL,
    role VARCHAR(50),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO support_assignees (full_name, role) VALUES
('Adem Oğuzhan Çağaydın', 'Destek'),
('Süleyman Özdel', 'Developer'),
('Aleyna Kölük', 'Developer');

CREATE TABLE IF NOT EXISTS inventory (
    id SERIAL PRIMARY KEY,
    tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
    product_name VARCHAR(100) NOT NULL,
    quantity INTEGER NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL,
    category VARCHAR(50),
    supplier VARCHAR(100),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    expiry_date DATE,
    min_stock_level INTEGER,
    notes TEXT,
    unit VARCHAR(20),
    stock_code VARCHAR(100),
    location_number VARCHAR(50),
    location VARCHAR(255),
    description VARCHAR(255),
    reorder_quantity INTEGER
);


CREATE TABLE IF NOT EXISTS dropdown_options (
    id SERIAL PRIMARY KEY,
    tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
    category VARCHAR(50) NOT NULL,
    value VARCHAR(50) NOT NULL, 
    label VARCHAR(100) NOT NULL 
);

INSERT INTO dropdown_options (category, value, label) VALUES
-- Kan Grupları
('bloodType', 'A+', 'A Rh+'),
('bloodType', 'A-', 'A Rh-'),
('bloodType', 'B+', 'B Rh+'),
('bloodType', 'B-', 'B Rh-'),
('bloodType', 'AB+', 'AB Rh+'),
('bloodType', 'AB-', 'AB Rh-'),
('bloodType', '0+', '0 Rh+'),
('bloodType', '0-', '0 Rh-'),
('bloodType', 'diger', 'Diğer'),

-- Alerjiler
('allergies', 'penisilin', 'Penisilin'),
('allergies', 'anestezi', 'Anestezik İlaçlar'),
('allergies', 'gida', 'Gıda Alerjisi'),
('allergies', 'lateks', 'Lateks'),
('allergies', 'sut', 'Süt / Laktoz'),
('allergies', 'yumurta', 'Yumurta'),
('allergies', 'polen', 'Polen'),
('allergies', 'toz', 'Toz'),
('allergies', 'hayvan', 'Hayvan Tüyü'),
('allergies', 'diger', 'Diğer'),

-- Kronik Hastalıklar
('chronicDiseases', 'hipertansiyon', 'Hipertansiyon'),
('chronicDiseases', 'diyabet', 'Diyabet'),
('chronicDiseases', 'kalp', 'Kalp Hastalığı'),
('chronicDiseases', 'astim', 'Astım'),
('chronicDiseases', 'ms', 'Multipl Skleroz'),
('chronicDiseases', 'epilepsi', 'Epilepsi'),
('chronicDiseases', 'romatizma', 'Romatizma'),
('chronicDiseases', 'bobrekYetmezligi', 'Böbrek Yetmezliği'),
('chronicDiseases', 'karaciger', 'Karaciğer Hastalıkları'),
('chronicDiseases', 'hepatit', 'Hepatit'),
('chronicDiseases', 'parkinson', 'Parkinson'),
('chronicDiseases', 'obezite', 'Obezite'),
('chronicDiseases', 'kolesterol', 'Yüksek Kolesterol'),
('chronicDiseases', 'kanser', 'Kanser'),
('chronicDiseases', 'tiroid', 'Tiroid Hastalıkları'),
('chronicDiseases', 'diger', 'Diğer'),

-- Kötü Alışkanlıklar
('bad_habits', 'sigara', 'Sigara'),
('bad_habits', 'alkol', 'Alkol'),
('bad_habits', 'madde', 'Madde Kullanımı'),
('bad_habits', 'uykusuzluk', 'Uykusuzluk / Düzensiz Uyku'),
('bad_habits', 'kahve', 'Aşırı Kafein'),
('bad_habits', 'geceAtistirma', 'Gece Atıştırmaları'),
('bad_habits', 'enerjiIcecek', 'Enerji İçecekleri'),
('bad_habits', 'fazlaSeker', 'Aşırı Şeker Tüketimi'),
('bad_habits', 'diger', 'Diğer'),

-- Unvan / Hitap
('title', 'sayin', 'Sayın'),
('title', 'doktor', 'Doktor'),
('title', 'avukat', 'Avukat'),
('title', 'prof', 'Prof.'),
('title', 'opdr', 'Op. Dr.'),
('title', 'yarddoc', 'Yrd. Doç.'),
('title', 'hanim', 'Hanım'),
('title', 'bey', 'Bey'),
('title', 'ogrenci', 'Öğrenci'),
('title', 'muhendis', 'Mühendis'),
('title', 'diger', 'Diğer'),

-- Nasıl Buldunuz?
('how_found', 'internet', 'İnternet'),
('how_found', 'sosyal_medya', 'Sosyal Medya'),
('how_found', 'referans', 'Tanıdık / Referans'),
('how_found', 'reklam', 'Reklam'),
('how_found', 'tv', 'TV Programı / Röportaj'),
('how_found', 'dergi', 'Gazete / Dergi'),
('how_found', 'afis', 'Afiş / Broşür'),
('how_found', 'gecenHasta', 'Mevcut Hasta Önerisi'),
('how_found', 'googlemaps', 'Google Maps'),
('how_found', 'diger', 'Diğer'),

--ilaçlar
('medications', 'majezik', 'Majezik (flurbiprofen)'),
('medications', 'apranax', 'Apranax (naproksen sodyum)'),
('medications', 'cataflam', 'Cataflam (diklofenak potasyum)'),
('medications', 'arveles', 'Arveles (deksketoprofen)'),
('medications', 'dolorex', 'Dolorex (diklofenak sodyum)'),
('medications', 'parol', 'Parol (parasetamol)'),
('medications', 'vermidon', 'Vermidon (parasetamol + kafein)'),
('medications', 'minoset', 'Minoset (parasetamol)'),
('medications', 'augmentin', 'Augmentin (amoksisilin + klavulanik asit)'),
('medications', 'klacid', 'Klacid (klaritromisin)'),
('medications', 'clindamycin', 'Clindamycin (klindamisin – Dalacin vb.)'),
('medications', 'flagyl', 'Flagyl (metronidazol)'),
('medications', 'azitro', 'Azitro (azitromisin)'),
('medications', 'cefamezin', 'Cefamezin (sefazolin)'),
('medications', 'ultracet', 'Ultracet (tramadol + parasetamol)'),
('medications', 'contramal', 'Contramal (tramadol)'),
('medications', 'prednol', 'Prednol (prednizolon)'),
('medications', 'dekort', 'Dekort (deksametazon)'),
('medications', 'ospen', 'Ospen (penisilin V)'),
('medications', 'klorhex', 'Klorhex (klorheksidin gargara)'),
('medications', 'diger', 'Diğer');

-- FATURALAR TABLOSU
CREATE TABLE IF NOT EXISTS invoices (
  id SERIAL PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE RESTRICT,
  invoice_date DATE NOT NULL DEFAULT CURRENT_DATE,
  due_date DATE,
  total_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  discount DECIMAL(10,2) DEFAULT 0,
  tax DECIMAL(10,2) DEFAULT 0,
  paid_amount NUMERIC DEFAULT 0,
  remaining_amount NUMERIC DEFAULT 0,
  notes TEXT,
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'partially_paid', 'paid', 'cancelled')),
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Ödeme tablosu
CREATE TABLE IF NOT EXISTS payments (
  id SERIAL PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  treatment_id INTEGER REFERENCES treatments(id),
  amount DECIMAL(10, 2) NOT NULL,
  payment_method VARCHAR(50) NOT NULL,
  payment_date TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  notes TEXT,
  cashbox_id INTEGER NOT NULL REFERENCES cashboxes(id),
  invoice_id INTEGER REFERENCES invoices(id) ON DELETE CASCADE,
  created_by INTEGER NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- FATURA-TEDAVİ İLİŞKİ TABLOSU
CREATE TABLE IF NOT EXISTS invoice_treatments (
  id SERIAL PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  invoice_id INTEGER NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  treatment_id INTEGER NOT NULL REFERENCES treatments(id) ON DELETE RESTRICT,
  quantity INTEGER DEFAULT 1,
  unit_price DECIMAL(10,2) NOT NULL,
  subtotal DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- STOK HAREKETLERİ TABLOSU (inventory_movements)
CREATE TABLE IF NOT EXISTS inventory_movements (
  id SERIAL PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES inventory(id) ON DELETE CASCADE,
  movement_type VARCHAR(10) NOT NULL CHECK (movement_type IN ('in', 'out')),
  quantity INTEGER NOT NULL,
  unit_price DECIMAL(10,2),
  reference VARCHAR(255),
  notes TEXT,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- BİRİMLER TABLOSU
CREATE TABLE IF NOT EXISTS units (
  id SERIAL PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  name VARCHAR(50) NOT NULL UNIQUE,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO units (name) VALUES
('Adet'),
('Kutu'),
('Paket'),
('Set'),
('ml'),
('gr');

-- Reçete Tablosu
CREATE TABLE IF NOT EXISTS prescriptions (
  id SERIAL PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  patient_name VARCHAR(255) NOT NULL,
  patient_id INTEGER REFERENCES patients(id),
  doctor_name VARCHAR(255) NOT NULL,
  doctor_id INTEGER REFERENCES users(id),
  diagnosis TEXT,
  medications JSONB,
  notes TEXT,
  prescription_date TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  status VARCHAR(50) DEFAULT 'active', -- active, completed, cancelled
  created_by VARCHAR(255),
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Laboratuvar Testleri Tablosu
CREATE TABLE IF NOT EXISTS laboratory_tests (
    id SERIAL PRIMARY KEY,
    tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    price DECIMAL(10,2),
    preparation_instructions TEXT,
    result_time VARCHAR(100),
    category VARCHAR(100) NOT NULL,
    reference_range VARCHAR(200),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);


INSERT INTO laboratory_tests (name, description, price, preparation_instructions, result_time, category, reference_range) VALUES
-- Hemogram Testleri
('Tam Kan Sayımı', 'Kanda bulunan tüm hücrelerin sayısını ve özelliklerini ölçer', 50.00, 'Aç karna gelmek gerekli değil', '2-4 saat', 'Hemogram', NULL),
('Hemoglobin (Hb)', 'Kandaki hemoglobin seviyesini ölçer', 30.00, NULL, '2 saat', 'Hemogram', '12-16 g/dL (Kadın), 14-18 g/dL (Erkek)'),
('Lökosit (WBC)', 'Beyaz kan hücresi sayısı', 30.00, NULL, '2 saat', 'Hemogram', '4.000-11.000/µL'),
('Eritrosit (RBC)', 'Kırmızı kan hücresi sayısı', 30.00, NULL, '2 saat', 'Hemogram', '4.2-5.4 milyon/µL (Kadın), 4.7-6.1 milyon/µL (Erkek)'),
('Trombosit (PLT)', 'Kan pıhtılaşmasında rol alan hücre sayısı', 30.00, NULL, '2 saat', 'Hemogram', '150.000-450.000/µL'),
('Hematokrit (Htc)', 'Kandaki kırmızı kan hücreleri hacmi', 25.00, NULL, '2 saat', 'Hemogram', '36-46% (Kadın), 41-53% (Erkek)'),

-- Biyokimya Testleri
('Açlık Kan Şekeri', 'Aç karnına kan şekeri seviyesi', 25.00, '8-12 saat aç kalınmalı', '1 saat', 'Biyokimya', '70-100 mg/dL'),
('HbA1c', 'Son 3 aylık ortalama kan şekeri', 80.00, 'Aç karna gelmek gerekli değil', '1 gün', 'Biyokimya', '4-6%'),
('Kolesterol (Total)', 'Toplam kolesterol seviyesi', 35.00, '12 saat aç kalınmalı', '2 saat', 'Biyokimya', '<200 mg/dL'),
('HDL Kolesterol', 'İyi kolesterol', 35.00, '12 saat aç kalınmalı', '2 saat', 'Biyokimya', '>40 mg/dL (Erkek), >50 mg/dL (Kadın)'),
('LDL Kolesterol', 'Kötü kolesterol', 35.00, '12 saat aç kalınmalı', '2 saat', 'Biyokimya', '<130 mg/dL'),
('Trigliserit', 'Kan yağı seviyesi', 35.00, '12 saat aç kalınmalı', '2 saat', 'Biyokimya', '<150 mg/dL'),
('Üre', 'Böbrek fonksiyon testi', 25.00, NULL, '2 saat', 'Biyokimya', '10-50 mg/dL'),
('Kreatinin', 'Böbrek fonksiyon testi', 25.00, NULL, '2 saat', 'Biyokimya', '0.6-1.2 mg/dL (Kadın), 0.7-1.3 mg/dL (Erkek)'),
('Ürik Asit', 'Böbrek ve eklem hastalıkları belirteci', 30.00, NULL, '2 saat', 'Biyokimya', '2.4-6.0 mg/dL (Kadın), 3.4-7.0 mg/dL (Erkek)'),
('AST (SGOT)', 'Karaciğer enzimi', 30.00, NULL, '2 saat', 'Biyokimya', '5-40 U/L'),
('ALT (SGPT)', 'Karaciğer enzimi', 30.00, NULL, '2 saat', 'Biyokimya', '7-56 U/L'),
('GGT', 'Karaciğer ve safra yolu enzimi', 35.00, NULL, '2 saat', 'Biyokimya', '9-48 U/L (Kadın), 12-64 U/L (Erkek)'),
('ALP', 'Alkalen fosfataz', 30.00, NULL, '2 saat', 'Biyokimya', '44-147 U/L (Yetişkin)'),
('Total Bilirubin', 'Sarılık belirteci', 30.00, NULL, '2 saat', 'Biyokimya', '0.3-1.2 mg/dL'),
('Direkt Bilirubin', 'Konjuge bilirubin', 30.00, NULL, '2 saat', 'Biyokimya', '0-0.3 mg/dL'),
('Total Protein', 'Toplam protein', 25.00, NULL, '2 saat', 'Biyokimya', '6.0-8.3 g/dL'),
('Albumin', 'Serum albumin', 25.00, NULL, '2 saat', 'Biyokimya', '3.5-5.5 g/dL'),

-- Elektrolitler
('Sodyum (Na)', 'Sodyum seviyesi', 25.00, NULL, '2 saat', 'Elektrolit', '136-145 mmol/L'),
('Potasyum (K)', 'Potasyum seviyesi', 25.00, NULL, '2 saat', 'Elektrolit', '3.5-5.1 mmol/L'),
('Klor (Cl)', 'Klor seviyesi', 25.00, NULL, '2 saat', 'Elektrolit', '98-107 mmol/L'),
('Kalsiyum (Ca)', 'Kalsiyum seviyesi', 30.00, NULL, '2 saat', 'Elektrolit', '8.5-10.5 mg/dL'),
('Magnezyum (Mg)', 'Magnezyum seviyesi', 30.00, NULL, '2 saat', 'Elektrolit', '1.7-2.2 mg/dL'),
('Fosfor (P)', 'Fosfor seviyesi', 30.00, NULL, '2 saat', 'Elektrolit', '2.5-4.5 mg/dL'),

-- Hormon Testleri
('TSH', 'Tiroid uyarıcı hormon', 60.00, NULL, '1 gün', 'Hormon', '0.4-4.0 mIU/L'),
('Serbest T3', 'Tiroid hormonu', 60.00, NULL, '1 gün', 'Hormon', '2.3-4.2 pg/mL'),
('Serbest T4', 'Tiroid hormonu', 60.00, NULL, '1 gün', 'Hormon', '0.8-1.8 ng/dL'),
('Total T3', 'Total triiyodotironin', 55.00, NULL, '1 gün', 'Hormon', '80-200 ng/dL'),
('Total T4', 'Total tiroksin', 55.00, NULL, '1 gün', 'Hormon', '5-12 µg/dL'),
('Anti-TPO', 'Tiroid peroksidaz antikoru', 70.00, NULL, '1-2 gün', 'Hormon', '<34 IU/mL'),
('Vitamin D', 'D vitamini seviyesi', 90.00, NULL, '1-2 gün', 'Vitamin', '30-100 ng/mL'),
('Vitamin B12', 'B12 vitamini seviyesi', 80.00, NULL, '1 gün', 'Vitamin', '200-900 pg/mL'),
('Folik Asit', 'Folik asit seviyesi', 70.00, NULL, '1 gün', 'Vitamin', '3-17 ng/mL'),
('Ferritin', 'Demir depolama proteini', 60.00, NULL, '1 gün', 'Vitamin', '12-150 ng/mL (Kadın), 12-300 ng/mL (Erkek)'),
('Demir (Fe)', 'Serum demir', 35.00, NULL, '2 saat', 'Vitamin', '60-170 µg/dL (Kadın), 80-180 µg/dL (Erkek)'),
('TIBC', 'Total demir bağlama kapasitesi', 40.00, NULL, '2 saat', 'Vitamin', '250-450 µg/dL'),

-- Enfeksiyon Testleri
('CRP (C-Reaktif Protein)', 'Enfeksiyon ve inflamasyon belirteci', 40.00, NULL, '2 saat', 'Enfeksiyon', '<5 mg/L'),
('Sedimentasyon (ESR)', 'Enfeksiyon ve inflamasyon belirteci', 25.00, NULL, '1 saat', 'Enfeksiyon', '0-20 mm/saat (Kadın), 0-15 mm/saat (Erkek)'),
('Prokalsitonin', 'Bakteriyel enfeksiyon belirteci', 120.00, NULL, '2-4 saat', 'Enfeksiyon', '<0.5 ng/mL'),
('D-Dimer', 'Pıhtılaşma belirteci', 80.00, NULL, '2-4 saat', 'Enfeksiyon', '<500 ng/mL'),

-- İdrar Testleri
('İdrar Tahlili (Tam)', 'İdrarda fiziksel, kimyasal ve mikroskobik inceleme', 35.00, 'Sabah ilk idrarı tercih edilir', '2 saat', 'İdrar', NULL),
('İdrar Kültürü', 'İdrarda bakteri üremesi kontrolü', 60.00, 'Sabah ilk idrarı tercih edilir', '2-3 gün', 'İdrar', NULL),
('Mikroalbüminüri', 'İdrarda mikroalbumin', 50.00, '24 saatlik idrar', '1 gün', 'İdrar', '<30 mg/gün'),

-- Gaita Testleri
('Gaita Mikroskopi', 'Gaita mikroskobik inceleme', 30.00, NULL, '1 gün', 'Gaita', NULL),
('Gaitada Gizli Kan', 'Gaita okült kan testi', 40.00, '3 gün öncesinden kırmızı et yenmemeli', '1 gün', 'Gaita', 'Negatif'),
('Gaita Kültürü', 'Gaita bakteri kültürü', 70.00, NULL, '3-5 gün', 'Gaita', NULL),

-- Seroloji
('Anti-HIV', 'HIV virüsü taraması', 45.00, NULL, '1 gün', 'Seroloji', 'Negatif'),
('HBsAg', 'Hepatit B yüzey antijeni', 40.00, NULL, '1 gün', 'Seroloji', 'Negatif'),
('Anti-HBs', 'Hepatit B antikoru', 40.00, NULL, '1 gün', 'Seroloji', '>10 mIU/mL (Koruyucu)'),
('Anti-HCV', 'Hepatit C antikoru', 40.00, NULL, '1 gün', 'Seroloji', 'Negatif'),
('VDRL', 'Sifiliz taraması', 35.00, NULL, '1 gün', 'Seroloji', 'Negatif'),
('Rubella IgG', 'Kızamıkçık bağışıklık', 50.00, NULL, '1 gün', 'Seroloji', '>10 IU/mL (Bağışık)'),
('Rubella IgM', 'Aktif kızamıkçık enfeksiyonu', 50.00, NULL, '1 gün', 'Seroloji', 'Negatif'),
('Toxoplasma IgG', 'Toksoplazmoz bağışıklık', 55.00, NULL, '1 gün', 'Seroloji', NULL),
('Toxoplasma IgM', 'Aktif toksoplazmoz', 55.00, NULL, '1 gün', 'Seroloji', 'Negatif'),
('CMV IgG', 'Sitomegalovirüs bağışıklık', 55.00, NULL, '1 gün', 'Seroloji', NULL),
('CMV IgM', 'Aktif sitomegalovirüs', 55.00, NULL, '1 gün', 'Seroloji', 'Negatif'),

-- Kardiyak Belirteçler
('Troponin I', 'Kalp kası hasarı belirteci', 100.00, NULL, '1 saat', 'Kardiyak', '<0.04 ng/mL'),
('CK-MB', 'Kreatin kinaz miyokard', 60.00, NULL, '2 saat', 'Kardiyak', '<5 ng/mL'),
('BNP', 'B-tip natriüretik peptit', 150.00, NULL, '2-4 saat', 'Kardiyak', '<100 pg/mL'),
('Homosistein', 'Kardiyovasküler risk faktörü', 85.00, NULL, '1 gün', 'Kardiyak', '5-15 µmol/L'),

-- Tümör Belirteçleri
('PSA', 'Prostat spesifik antijen', 85.00, NULL, '1 gün', 'Tümör Belirteçleri', '<4 ng/mL'),
('Serbest PSA', 'Serbest prostat spesifik antijen', 90.00, NULL, '1 gün', 'Tümör Belirteçleri', NULL),
('CEA', 'Karsinoembriyonik antijen', 90.00, NULL, '1 gün', 'Tümör Belirteçleri', '<5 ng/mL'),
('CA 15-3', 'Meme kanseri belirteci', 95.00, NULL, '1 gün', 'Tümör Belirteçleri', '<30 U/mL'),
('CA 19-9', 'Pankreas kanseri belirteci', 95.00, NULL, '1 gün', 'Tümör Belirteçleri', '<37 U/mL'),
('CA 125', 'Over kanseri belirteci', 95.00, NULL, '1 gün', 'Tümör Belirteçleri', '<35 U/mL'),
('AFP', 'Alfa-fetoprotein', 85.00, NULL, '1 gün', 'Tümör Belirteçleri', '<10 ng/mL'),

-- Koagülasyon Testleri
('PT (INR)', 'Protrombin zamanı', 35.00, NULL, '2 saat', 'Koagülasyon', '0.8-1.2 (INR)'),
('aPTT', 'Aktive parsiyel tromboplastin zamanı', 35.00, NULL, '2 saat', 'Koagülasyon', '25-35 saniye'),
('Fibrinojen', 'Pıhtılaşma faktörü', 40.00, NULL, '2 saat', 'Koagülasyon', '200-400 mg/dL'),

-- Özel Testler
('Beta-HCG', 'Gebelik hormonu', 60.00, NULL, '2-4 saat', 'Özel', '<5 mIU/mL (Gebe değil)'),
('Prolaktin', 'Prolaktin hormonu', 65.00, NULL, '1 gün', 'Hormon', '4-23 ng/mL (Kadın), 3-15 ng/mL (Erkek)'),
('Kortizol', 'Stres hormonu', 70.00, NULL, '1 gün', 'Hormon', '5-25 µg/dL (Sabah)'),
('ACTH', 'Adrenokortikotropik hormon', 80.00, NULL, '1 gün', 'Hormon', '10-60 pg/mL'),
('Parathormon (PTH)', 'Paratiroid hormon', 90.00, NULL, '1 gün', 'Hormon', '15-65 pg/mL'),
('İmmünoglobulin A (IgA)', 'Bağışıklık proteini', 70.00, NULL, '1-2 gün', 'İmmünoloji', '70-400 mg/dL'),
('İmmünoglobulin G (IgG)', 'Bağışıklık proteini', 70.00, NULL, '1-2 gün', 'İmmünoloji', '700-1600 mg/dL'),
('İmmünoglobulin M (IgM)', 'Bağışıklık proteini', 70.00, NULL, '1-2 gün', 'İmmünoloji', '40-230 mg/dL'),
('İmmünoglobulin E (IgE)', 'Alerji proteini', 80.00, NULL, '1-2 gün', 'İmmünoloji', '<100 IU/mL');


-- Laboratuvar İstekleri Tablosu
CREATE TABLE IF NOT EXISTS laboratory_requests (
    id SERIAL PRIMARY KEY,
    tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
    patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    doctor_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    request_date TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(50) DEFAULT 'pending',
    notes TEXT,
    created_by INTEGER REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT check_status CHECK (status IN ('pending', 'sample_taken', 'processing', 'completed', 'cancelled'))
);

-- Laboratuvar İstek Detayları Tablosu
CREATE TABLE IF NOT EXISTS laboratory_request_details (
    id SERIAL PRIMARY KEY,
    tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
    request_id INTEGER NOT NULL REFERENCES laboratory_requests(id) ON DELETE CASCADE,
    test_id INTEGER NOT NULL REFERENCES laboratory_tests(id) ON DELETE CASCADE,
    status VARCHAR(50) DEFAULT 'pending',
    result_value TEXT,
    result_unit VARCHAR(50),
    result_date TIMESTAMPTZ,
    is_abnormal BOOLEAN DEFAULT false,
    notes TEXT,
    approved BOOLEAN DEFAULT false,
    approved_by INTEGER REFERENCES users(id),
    approved_at TIMESTAMPTZ,
    updated_by INTEGER REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT check_detail_status CHECK (status IN ('pending', 'processing', 'completed'))
);

-- Laboratuvar Durum Geçmişi Tablosu (Opsiyonel - Loglama için)
CREATE TABLE IF NOT EXISTS laboratory_status_history (
    id SERIAL PRIMARY KEY,
    tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
    request_id INTEGER NOT NULL REFERENCES laboratory_requests(id) ON DELETE CASCADE,
    status VARCHAR(50) NOT NULL,
    changed_by INTEGER REFERENCES users(id),
    changed_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    notes TEXT
);

-- Laboratuvar Birimleri Tablosu
CREATE TABLE IF NOT EXISTS laboratory_units (
  id SERIAL PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  unit_code VARCHAR(50) UNIQUE NOT NULL,
  unit_name VARCHAR(100) NOT NULL,
  unit_type VARCHAR(50) NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO laboratory_units (unit_code, unit_name, unit_type, description, sort_order)
VALUES
('adet', 'Adet', 'count', 'Protetik iş sayısına göre ölçüm (örneğin 1 kron, 1 splint)', 100),
('çene', 'Çene', 'anatomical', 'Üst veya alt çene bazlı işlemler (örnek: total protez)', 101),
('üye', 'Üye', 'anatomical', 'Köprü veya implant üstü protezlerde diş sayısı', 102),
('set', 'Set', 'package', 'Set halinde yapılan işlemler (örneğin mock-up seti, splint seti)', 103),
('gün', 'Gün', 'time', 'İşin tamamlanma süresi (örneğin 7 gün)', 104),
('saat', 'Saat', 'time', 'Kısa süreli işlemlerde ölçüm (örneğin 2 saat)', 105),
('mm', 'Milimetre', 'dimension', 'Laboratuvar ölçümü veya splint kalınlığı değerlendirmelerinde kullanılır', 106);

CREATE TABLE IF NOT EXISTS treatment_material_usage (
  id SERIAL PRIMARY KEY,
  treatment_id INT,
  inventory_id INT,
  quantity_used DECIMAL,
  unit_price DECIMAL,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS dosage_tables (
    id SERIAL PRIMARY KEY,
    medication_name VARCHAR(255) NOT NULL,
    dosage_type VARCHAR(20) NOT NULL CHECK (dosage_type IN ('weight-based', 'age-based', 'fixed')),
    min_dose DECIMAL(10,2),
    max_dose DECIMAL(10,2),
    unit VARCHAR(50) NOT NULL,
    min_age INT,
    max_age INT,
    min_weight DECIMAL(10,2),
    max_weight DECIMAL(10,2),
    frequencies JSONB,
    default_frequency VARCHAR(255) NOT NULL,
    duration VARCHAR(100),
    notes TEXT,
    contraindications TEXT,
    warnings TEXT,
    created_by INTEGER REFERENCES users(id),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS dosage_table_age_ranges (
    id SERIAL PRIMARY KEY,
    dosage_table_id INTEGER NOT NULL REFERENCES dosage_tables(id) ON DELETE CASCADE,
    age_min INT NOT NULL,
    age_max INT,
    dose DECIMAL(10,2) NOT NULL,
    max_daily_dose DECIMAL(10,2),
    frequency VARCHAR(255),
    notes TEXT
);

-- 1. Parol (parasetamol)
INSERT INTO dosage_tables (medication_name, dosage_type, min_dose, max_dose, unit, frequencies, default_frequency, duration, notes, contraindications, warnings) VALUES
('Parol (parasetamol)', 'weight-based', 10, 15, 'mg/doz', '["4-6 saatte bir", "Günde 4 kez"]', '6 saatte bir', '3-5 gün', 'Ateş ve ağrı kesici. Günlük maksimum 60 mg/kg veya 4 gram', 'Ciddi karaciğer yetmezliği', 'Aşırı doz karaciğer hasarına yol açabilir');

-- 2. Minoset (parasetamol)
INSERT INTO dosage_tables (medication_name, dosage_type, min_dose, max_dose, unit, frequencies, default_frequency, duration, notes, contraindications, warnings) VALUES
('Minoset (parasetamol)', 'weight-based', 10, 15, 'mg/doz', '["4-6 saatte bir", "Günde 4 kez"]', '6 saatte bir', '3-5 gün', 'Ateş ve ağrı kesici. Günlük maksimum 60 mg/kg', 'Ciddi karaciğer yetmezliği', 'Uzun süreli kullanımdan kaçının');

-- 3. Vermidon (parasetamol + kafein)
INSERT INTO dosage_tables (medication_name, dosage_type, min_dose, unit, default_frequency, duration, notes, contraindications, warnings, min_age) VALUES
('Vermidon (parasetamol + kafein)', 'age-based', 500, 'mg', 'Günde 3-4 kez', '3-5 gün', 'Ağrı kesici. Kafein içerir', 'Karaciğer yetmezliği', 'Günde maksimum 4 gram', 12);

INSERT INTO dosage_table_age_ranges (dosage_table_id, age_min, age_max, dose, max_daily_dose, frequency) VALUES
(currval('dosage_tables_id_seq'), 12, 17, 500, 2000, 'Günde 3-4 kez'),
(currval('dosage_tables_id_seq'), 18, NULL, 500, 4000, 'Günde 3-4 kez');

-- 4. Apranax (naproksen sodyum)
INSERT INTO dosage_tables (medication_name, dosage_type, min_dose, max_dose, unit, frequencies, default_frequency, duration, notes, contraindications, warnings, min_age) VALUES
('Apranax (naproksen sodyum)', 'weight-based', 10, 20, 'mg/kg/gün', '["Günde 2 kez"]', 'Günde 2 kez', '5-7 gün', 'NSAID. Yemekten sonra alınmalı', 'Mide ülseri, aktif kanama, ciddi böbrek yetmezliği', 'Mide koruyucu ile birlikte kullanın', 12);

-- 5. Majezik (flurbiprofen)
INSERT INTO dosage_tables (medication_name, dosage_type, min_dose, unit, default_frequency, duration, notes, contraindications, warnings, min_age) VALUES
('Majezik (flurbiprofen)', 'age-based', 50, 'mg', 'Günde 2-3 kez', '3-5 gün', 'NSAID. Yemekten sonra alınmalı', 'Mide ülseri, astım', 'Mide rahatsızlığı yapabilir', 12);

INSERT INTO dosage_table_age_ranges (dosage_table_id, age_min, age_max, dose, max_daily_dose, frequency) VALUES
(currval('dosage_tables_id_seq'), 12, 17, 50, 200, 'Günde 2-3 kez'),
(currval('dosage_tables_id_seq'), 18, NULL, 100, 300, 'Günde 2-3 kez');

-- 6. Cataflam (diklofenak potasyum)
INSERT INTO dosage_tables (medication_name, dosage_type, min_dose, unit, default_frequency, duration, notes, contraindications, warnings, min_age) VALUES
('Cataflam (diklofenak potasyum)', 'age-based', 50, 'mg', 'Günde 2-3 kez', '3-5 gün', 'NSAID. Yemekten sonra alınmalı', 'Mide ülseri, ciddi kalp yetmezliği', 'Kardiyovasküler risk artışı', 14);

INSERT INTO dosage_table_age_ranges (dosage_table_id, age_min, age_max, dose, max_daily_dose, frequency) VALUES
(currval('dosage_tables_id_seq'), 14, 17, 50, 100, 'Günde 2-3 kez'),
(currval('dosage_tables_id_seq'), 18, NULL, 50, 150, 'Günde 2-3 kez');

-- 7. Dolorex (diklofenak sodyum)
INSERT INTO dosage_tables (medication_name, dosage_type, min_dose, unit, default_frequency, duration, notes, contraindications, warnings, min_age) VALUES
('Dolorex (diklofenak sodyum)', 'age-based', 50, 'mg', 'Günde 2-3 kez', '3-5 gün', 'NSAID. Yemekten sonra alınmalı', 'Mide ülseri, astım', 'Mide koruyucu kullanın', 14);

INSERT INTO dosage_table_age_ranges (dosage_table_id, age_min, age_max, dose, max_daily_dose, frequency) VALUES
(currval('dosage_tables_id_seq'), 14, 17, 50, 100, 'Günde 2-3 kez'),
(currval('dosage_tables_id_seq'), 18, NULL, 50, 150, 'Günde 2-3 kez');

-- 8. Arveles (deksketoprofen)
INSERT INTO dosage_tables (medication_name, dosage_type, min_dose, unit, frequencies, default_frequency, duration, notes, contraindications, warnings, min_age) VALUES
('Arveles (deksketoprofen)', 'fixed', 25, 'mg', '["Her 8 saatte bir", "Günde 3 kez"]', 'Günde 3 kez', '3-5 gün', 'Kısa süreli ağrı tedavisi. Maksimum günlük 75 mg', 'Mide ülseri, ciddi kalp yetmezliği', 'Yemekten sonra alın', 18);

-- 9. Augmentin (amoksisilin + klavulanik asit)
INSERT INTO dosage_tables (medication_name, dosage_type, min_dose, max_dose, unit, frequencies, default_frequency, duration, notes, contraindications, warnings) VALUES
('Augmentin (amoksisilin + klavulanik asit)', 'weight-based', 25, 45, 'mg/kg/gün', '["Günde 2 kez (12 saatte bir)", "Günde 3 kez (8 saatte bir)"]', 'Günde 2 kez', '7-10 gün', 'Geniş spektrumlu antibiyotik. Yemek ile birlikte alın. Tedaviyi tam tamamlayın', 'Penisilin alerjisi', 'İshal yapabilir. Tedaviyi yarıda kesmeyin');

-- 10. Azitro (azitromisin)
INSERT INTO dosage_tables (medication_name, dosage_type, min_dose, max_dose, unit, frequencies, default_frequency, duration, notes, contraindications, warnings) VALUES
('Azitro (azitromisin)', 'weight-based', 10, 10, 'mg/kg/gün', '["Günde 1 kez"]', 'Günde 1 kez', '3-5 gün', 'Makrolid antibiyotik. Yemekten 1 saat önce veya 2 saat sonra alın', 'Karaciğer yetmezliği', 'Maksimum 500 mg/gün. Kalp ritmi bozukluğu riski');

-- 11. Klacid (klaritromisin)
INSERT INTO dosage_tables (medication_name, dosage_type, min_dose, max_dose, unit, frequencies, default_frequency, duration, notes, contraindications, warnings) VALUES
('Klacid (klaritromisin)', 'weight-based', 15, 15, 'mg/kg/gün', '["Günde 2 kez (12 saatte bir)"]', 'Günde 2 kez', '7-14 gün', 'Makrolid antibiyotik. Yemek ile birlikte alınabilir', 'Ciddi karaciğer yetmezliği', 'İlaç etkileşimleri çok. Diğer ilaçları bildirin');

-- 12. Ospen (penisilin V)
INSERT INTO dosage_tables (medication_name, dosage_type, min_dose, max_dose, unit, frequencies, default_frequency, duration, notes, contraindications, warnings) VALUES
('Ospen (penisilin V)', 'weight-based', 25, 50, 'mg/kg/gün', '["Günde 2 kez", "Günde 3 kez", "Günde 4 kez"]', 'Günde 3 kez', '7-10 gün', 'Penisilin grubu antibiyotik. Aç karnına alın', 'Penisilin alerjisi', 'Tedaviyi tam tamamlayın');

-- 13. Flagyl (metronidazol)
INSERT INTO dosage_tables (medication_name, dosage_type, min_dose, max_dose, unit, frequencies, default_frequency, duration, notes, contraindications, warnings) VALUES
('Flagyl (metronidazol)', 'weight-based', 20, 30, 'mg/kg/gün', '["Günde 2 kez", "Günde 3 kez"]', 'Günde 2-3 kez', '7-10 gün', 'Anaerobik bakteriler ve parazitlere karşı. Yemek ile birlikte alın', 'Gebeliğin ilk trimesteri', 'ALKOL KULLANMAYIN! Disulfiram benzeri reaksiyon');

-- 14. Clindamycin (klindamisin – Dalacin vb.)
INSERT INTO dosage_tables (medication_name, dosage_type, min_dose, max_dose, unit, frequencies, default_frequency, duration, notes, contraindications, warnings) VALUES
('Clindamycin (klindamisin – Dalacin vb.)', 'weight-based', 20, 40, 'mg/kg/gün', '["Günde 3 kez", "Günde 4 kez"]', 'Günde 3-4 kez', '7-10 gün', 'Anaerobik enfeksiyonlar için. Yemek ile birlikte alın', 'Ciddi kolitis öyküsü', 'Psödomembranöz kolit riski. İshal olursa hemen başvurun');

-- 15. Cefamezin (sefazolin)
INSERT INTO dosage_tables (medication_name, dosage_type, min_dose, max_dose, unit, frequencies, default_frequency, duration, notes, contraindications, warnings) VALUES
('Cefamezin (sefazolin)', 'weight-based', 25, 50, 'mg/kg/gün', '["Günde 2-3 kez"]', 'Günde 2-3 kez', '7-10 gün', 'Sefalosporin grubu antibiyotik (genellikle enjeksiyon)', 'Sefalosporin alerjisi', 'Penisilin alerjisi varsa dikkatli kullanın');

-- 16. Contramal (tramadol)
INSERT INTO dosage_tables (medication_name, dosage_type, min_dose, unit, default_frequency, duration, notes, contraindications, warnings, min_age) VALUES
('Contramal (tramadol)', 'age-based', 50, 'mg', 'Günde 4 kez', '3-5 gün', 'Orta-şiddetli ağrı kesici. Bağımlılık riski var', 'Ağır solunum yetmezliği, bağımlılık öyküsü', 'Uzun süreli kullanmayın. Bağımlılık yapabilir', 12);

INSERT INTO dosage_table_age_ranges (dosage_table_id, age_min, age_max, dose, max_daily_dose, frequency) VALUES
(currval('dosage_tables_id_seq'), 12, 17, 50, 200, 'Günde 4 kez'),
(currval('dosage_tables_id_seq'), 18, NULL, 50, 400, 'Günde 4 kez');

-- 17. Ultracet (tramadol + parasetamol)
INSERT INTO dosage_tables (medication_name, dosage_type, min_dose, unit, default_frequency, duration, notes, contraindications, warnings, min_age) VALUES
('Ultracet (tramadol + parasetamol)', 'age-based', 1, 'tablet', 'Günde 3-4 kez', '3-5 gün', 'Tramadol 37.5mg + Parasetamol 325mg kombinasyonu', 'Ağır karaciğer/böbrek yetmezliği', 'Maksimum günde 8 tablet', 18);

INSERT INTO dosage_table_age_ranges (dosage_table_id, age_min, age_max, dose, max_daily_dose, frequency) VALUES
(currval('dosage_tables_id_seq'), 18, NULL, 1, 8, 'Günde 3-4 kez (tablet)');

-- 18. Dekort (deksametazon)
INSERT INTO dosage_tables (medication_name, dosage_type, min_dose, max_dose, unit, frequencies, default_frequency, duration, notes, contraindications, warnings) VALUES
('Dekort (deksametazon)', 'weight-based', 0.1, 0.3, 'mg/kg/gün', '["Günde 1 kez (sabah)", "Günde 2 kez"]', 'Günde 1 kez (sabah)', '3-5 gün', 'Güçlü kortikosteroid. Sabahları yemek ile alın. ANİ KESMEYİN', 'Aktif enfeksiyon, kontrolsüz diyabet', 'Uzun süreli kullanımda yan etkiler artar. Kademeli azaltılarak kesilmeli');

-- 19. Prednol (prednizolon)
INSERT INTO dosage_tables (medication_name, dosage_type, min_dose, max_dose, unit, frequencies, default_frequency, duration, notes, contraindications, warnings) VALUES
('Prednol (prednizolon)', 'weight-based', 0.5, 2, 'mg/kg/gün', '["Günde 1 kez (sabah)"]', 'Günde 1 kez (sabah)', '5-7 gün', 'Kortikosteroid. Sabahları yemek ile alın. Kademeli azaltılarak kesilmeli', 'Aktif enfeksiyon, kontrolsüz diyabet', 'Ani kesmeyin. İmmün sistemi baskılar');

-- 20. Klorhex (klorheksidin gargara)
INSERT INTO dosage_tables (medication_name, dosage_type, min_dose, unit, frequencies, default_frequency, duration, notes, contraindications) VALUES
('Klorhex (klorheksidin gargara)', 'fixed', 15, 'ml', '["Günde 2-3 kez"]', 'Günde 2-3 kez', '7-10 gün', 'Antiseptik gargara. 30 saniye gargara yapın, yutmayın', 'Klorheksidin alerjisi');

-- 21. Antidepresan
INSERT INTO dosage_tables (medication_name, dosage_type, min_dose, unit, default_frequency, duration, notes, contraindications, warnings, min_age) VALUES
('Antidepresan', 'fixed', 0, 'Özel', 'Özel', 'Uzun süreli', 'Psikiyatrist tarafından özel dozlama yapılmalıdır. Standart doz tablosu yoktur', 'MAO inhibitörleri ile birlikte', 'Ani kesmeyin. İntihar düşüncesi izleyin', 18);

-- 22. Doğum Kontrol Hapı
INSERT INTO dosage_tables (medication_name, dosage_type, min_dose, unit, frequencies, default_frequency, duration, notes, contraindications, warnings) VALUES
('Doğum Kontrol Hapı', 'fixed', 1, 'tablet', '["Günde 1 kez (aynı saatte)"]', 'Günde 1 kez', '21-28 gün döngüsel', 'Her gün aynı saatte alınmalı. Jinekoloğun tavsiyesine göre kullanın', 'Tromboz riski, hormon bağımlı kanserler', 'Sigara içiyorsanız risk artar');

-- 23. Kan Sulandırıcı
INSERT INTO dosage_tables (medication_name, dosage_type, min_dose, unit, default_frequency, duration, notes, contraindications, warnings) VALUES
('Kan Sulandırıcı', 'fixed', 0, 'Özel', 'Özel', 'Uzun süreli', 'Kardiyolog/Hematoloğun kontrolünde INR takibi ile kullanılmalıdır. Standart doz yoktur', 'Aktif kanama, ciddi karaciğer yetmezliği', 'Düzenli INR takibi yapın. Yeşil yapraklı sebzelerden kaçının');

-- 24. Tansiyon İlacı
INSERT INTO dosage_tables (medication_name, dosage_type, min_dose, unit, default_frequency, duration, notes, contraindications, warnings) VALUES
('Tansiyon İlacı', 'fixed', 0, 'Özel', 'Özel', 'Uzun süreli', 'Kardiyoloğun kontrolünde kişiye özel dozlama yapılmalıdır. Birçok farklı ilaç türü var', 'İlaca göre değişir', 'Ani kesmeyin. Tansiyon düzenli ölçün');

-- Tedavi planları tablosunu oluştur
CREATE TABLE IF NOT EXISTS treatment_plans (
  id SERIAL PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  patient_id INT NOT NULL,
  treatment_type_id INT NOT NULL,
  treatment_date DATE NOT NULL,
  tooth_number VARCHAR(400),
  status VARCHAR(20) DEFAULT 'planned' CHECK (status IN ('planned','in_progress','completed','cancelled')),
  original_price DECIMAL(10, 2) NOT NULL,
  discount_percentage DECIMAL(5, 2) DEFAULT 0,
  final_price DECIMAL(10, 2) NOT NULL,
  payment_method_id INT,
  notes TEXT,
  created_by INT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS consultation_requests (
    id SERIAL PRIMARY KEY,
    tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
    patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    from_doctor_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    to_doctor_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    consultation_type VARCHAR(50) NOT NULL CHECK (consultation_type IN ('internal', 'external')),
    template_id VARCHAR(100) NOT NULL,
    template_name VARCHAR(255) NOT NULL,
    from_specialty VARCHAR(100),
    to_specialty VARCHAR(100),
    content TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'responded', 'cancelled', 'completed')),
    response TEXT,
    response_date TIMESTAMPTZ,
    priority VARCHAR(20) DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Dış Konsültasyon Doktorları Tablosu (Tıp Hekimleri)
CREATE TABLE IF NOT EXISTS external_doctors (
    id SERIAL PRIMARY KEY,
    tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
    title VARCHAR(50), -- Prof. Dr., Dr., Uzm. Dr.
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    specialty VARCHAR(100) NOT NULL, -- Kardiyoloji, Endokrinoloji, Hematoloji, vs.
    hospital VARCHAR(255),
    department VARCHAR(255),
    phone VARCHAR(20),
    email VARCHAR(255),
    is_active BOOLEAN DEFAULT true,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
-- Pending başvurular için view
CREATE VIEW pending_clinic_applications AS
SELECT * FROM tenants WHERE status = 'pending';


---------------İZLENMESİ GEREKEN YOL------------------------
-- INSERT INTO tenants (clinic_name, contact_email, status) 
-- VALUES ('İlk Klinik', 'info@ilkklinik.com', 'active')
-- RETURNING id;

-- UPDATE users 
-- SET tenant_id = 'Yukarıdaki IDyi buraya yazın'
-- WHERE tenant_id IS NULL;

-- UPDATE patients 
-- SET tenant_id = 'Yukarıdaki IDyi buraya yazın'
-- WHERE tenant_id IS NULL;

-- ALTER TABLE users 
-- ALTER COLUMN tenant_id SET NOT NULL;

-- ALTER TABLE patients 
-- ALTER COLUMN tenant_id SET NOT NULL;
-------------------------------------------------------

-- Ayrı bir Log Database'de veya schema'da olmalı
CREATE SCHEMA IF NOT EXISTS logs;

-- Log konfigürasyonu
CREATE TABLE logs.config (
  id SERIAL PRIMARY KEY,
  tenant_id UUID UNIQUE REFERENCES tenants(id) ON DELETE CASCADE,
  login_logout_logging_enabled BOOLEAN DEFAULT TRUE,
  patient_access_logging_enabled BOOLEAN DEFAULT TRUE,
  appointment_action_logging_enabled BOOLEAN DEFAULT TRUE,
  treatment_action_logging_enabled BOOLEAN DEFAULT TRUE,
  transaction_action_logging_enabled BOOLEAN DEFAULT TRUE,
  invoice_action_logging_enabled BOOLEAN DEFAULT TRUE,
  user_action_logging_enabled BOOLEAN DEFAULT TRUE,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Tek satır insert et
INSERT INTO logs.config DEFAULT VALUES;

-- Ana log tablosu
CREATE TABLE logs.activity_logs (
  id BIGSERIAL PRIMARY KEY,
  tenant_id UUID NULL,
  user_id INTEGER,
  action_type VARCHAR(50) NOT NULL, -- login, logout, view_patient, create_appointment, etc.
  action_details JSONB, -- Ek bilgiler için
  target_id INTEGER, -- Hangi hasta/randevu vs.
  target_type VARCHAR(50), -- patient, appointment, etc.
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);


CREATE TABLE IF NOT EXISTS transaction_logs (
    transaction_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    user_id INTEGER NOT NULL,
    operation_type VARCHAR(50) NOT NULL, -- 'exam_send', 'document_send'
    request_payload JSONB NOT NULL,
    response_payload JSONB,
    status VARCHAR(50) NOT NULL DEFAULT 'pending', -- 'pending', 'success', 'failed', 'manual_review_required'
    retry_count INTEGER DEFAULT 0,
    auth_token TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Patient Documents Tablosu
CREATE TABLE IF NOT EXISTS patient_documents (
    id SERIAL PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(20) NOT NULL CHECK (type IN ('image', 'document')),
    file_path TEXT NOT NULL,
    file_type VARCHAR(100) NOT NULL,
    file_size BIGINT NOT NULL,
    description TEXT,
    uploaded_by INTEGER NOT NULL REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS scheduled_notifications (
  id SERIAL PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  template_id INTEGER NOT NULL REFERENCES notification_templates(id) ON DELETE CASCADE,
  patient_ids INTEGER[] NOT NULL,
  scheduled_time TIMESTAMPTZ NOT NULL,
  status VARCHAR(20) DEFAULT 'pending', -- pending, processing, sent, cancelled, failed
  sent_count INTEGER DEFAULT 0,
  failed_count INTEGER DEFAULT 0,
  result JSONB,
  sent_at TIMESTAMPTZ,
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  executed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS user_notification_preferences (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  email_notifications BOOLEAN DEFAULT true,
  sms_notifications BOOLEAN DEFAULT true,
  appointment_reminders BOOLEAN DEFAULT true,
  app_updates BOOLEAN DEFAULT false,
  marketing_emails BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id)
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id SERIAL PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  patient_id INTEGER REFERENCES patients(id) ON DELETE CASCADE,
  conversation_id UUID NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('system', 'user', 'assistant')),
  content TEXT NOT NULL,
  created_at  TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (patient_id) REFERENCES patients(id)
);

CREATE TABLE IF NOT EXISTS patient_anamnesis (
  id SERIAL PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  -- Kişisel bilgiler
  name VARCHAR(255) NOT NULL,
  age INTEGER NOT NULL,
  gender VARCHAR(50) NOT NULL,
  general_complaint TEXT,
  -- Anamnez soruları (15 soru)
  q1_pain BOOLEAN DEFAULT FALSE,
  q2_sensitivity BOOLEAN DEFAULT FALSE,
  q3_jaw_pain BOOLEAN DEFAULT FALSE,
  q4_inflammation BOOLEAN DEFAULT FALSE,
  q5_prosthesis_problem BOOLEAN DEFAULT FALSE,
  q5_prosthesis_details TEXT,
  q6_medication BOOLEAN DEFAULT FALSE,
  q6_medication_details TEXT,
  q7_chronic_disease BOOLEAN DEFAULT FALSE,
  q7_disease_details TEXT,
  q8_allergies BOOLEAN DEFAULT FALSE,
  q8_allergy_details TEXT,
  q9_gastrointestinal BOOLEAN DEFAULT FALSE,
  q9_gastrointestinal_details TEXT,
  q10_smoking BOOLEAN DEFAULT FALSE,
  q10_smoking_amount VARCHAR(100),
  q11_alcohol BOOLEAN DEFAULT FALSE,
  q11_alcohol_details TEXT,
  q12_pregnancy_menopause BOOLEAN DEFAULT FALSE,
  q12_pregnancy_details TEXT,
  q13_family_autoimmune BOOLEAN DEFAULT FALSE,
  q13_autoimmune_details TEXT,
  q14_cardiovascular BOOLEAN DEFAULT FALSE,
  q14_cardiovascular_details TEXT,
  q15_immune_system BOOLEAN DEFAULT FALSE,
  q15_immune_details TEXT,
  -- AI Analiz sonuçları
  ai_analysis JSONB,
  ai_summary TEXT,
  ai_risk_level VARCHAR(50) DEFAULT 'low', -- low, medium, high
  ai_important_notes TEXT,  
  status VARCHAR(50) DEFAULT 'pending', -- pending, approved, rejected
  reviewed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  doctor_notes TEXT,  
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  
  -- İndeksler
  CONSTRAINT fk_anamnesis_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id),
  CONSTRAINT fk_anamnesis_patient FOREIGN KEY (patient_id) REFERENCES patients(id),
  CONSTRAINT fk_anamnesis_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(id)
);

-- Destek belgelerini saklamak için tablo oluşturma
CREATE TABLE IF NOT EXISTS support_documents (
  id SERIAL PRIMARY KEY,
  support_id INTEGER NOT NULL REFERENCES support(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  file_name VARCHAR(255) NOT NULL,
  file_path VARCHAR(500) NOT NULL,
  file_type VARCHAR(100) NOT NULL,
  file_size INTEGER NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO tenants (
  id,
  clinic_name,
  contact_email,
  contact_phone,
  address,
  status,
  subdomain,
  created_at,
  approved_at,
  approved_by,
  is_active
) VALUES (
  '468bb1f4-2419-4b4b-9351-a18f6f61c104',
  'HistorAI Klinik',
  'historai@gmail.com',
  '12312312312',
  NULL,
  'active',
  NULL,
  '2025-12-30 19:15:00.776115+03',
  NULL,
  NULL,
  TRUE
);

INSERT INTO users (
  tenant_id,
  email,
  password,
  first_name,
  last_name,
  phone_number,
  role,
  created_at,
  updated_at,
  email_verified,
  verification_token,
  verification_token_expires_at,
  is_active,
  birth_date
) VALUES
(
  '468bb1f4-2419-4b4b-9351-a18f6f61c104',
  'arda@gmail.com',
  '$2b$10$SDiAP.3/So6wdFlDmQ3ezO2CO3We/3PitlX3a2Fk1LNvAur/V//.O',
  'Arda',
  'Yalçın',
  NULL,
  'clinic_admin',
  '2025-12-30 19:45:27.303457+03',
  '2025-12-30 19:46:16.532393+03',
  TRUE,
  '02eb22a12334052da3d884b0c6426af26f433dabbedd295cb05fa1f907daab00',
  '2025-12-31 19:45:27.303+03',
  TRUE,
  NULL
),
(
  '468bb1f4-2419-4b4b-9351-a18f6f61c104',
  'mert@gmail.com',
  '$2b$10$eEeAXBeGVV/VFcFtSG3uCufaOdLCKwQ9zKOCzyho.GMpmUwCPqqtu',
  'Mert',
  'Aksoy',
  '5316179800',
  'doctor',
  '2025-12-30 19:14:28.101157+03',
  '2026-01-07 21:50:32.694589+03',
  TRUE,
  NULL,
  NULL,
  TRUE,
  '2002-07-30'
),
(
  '468bb1f4-2419-4b4b-9351-a18f6f61c104',
  'ece@gmail.com',
  '$2b$10$7bHF0NHooS7uF3uAt0gfy.JubZ060BGgBXTKPXR4yi0BMGYgy4Idi',
  'Ece',
  'Yıldırım',
  NULL,
  'assistant',
  '2026-01-08 02:26:28.355526+03',
  '2026-01-08 02:26:35.01764+03',
  TRUE,
  'eff7550bfc5cd1ec6d30272345ac117843b0cbfb32fe427cddc74e1a9d06cb7c',
  '2026-01-09 02:26:28.355+03',
  TRUE,
  NULL
);

INSERT INTO patients (
  tenant_id,
  first_name,
  last_name,
  phone_number,
  identity_number,
  birth_date,
  birth_place,
  sms_permission,
  nationality,
  protocol_number,
  doctor_id,
  patient_group,
  important_note,
  profession,
  reference,
  gender,
  blood_type,
  face_shape,
  patient_type,
  health_type,
  email,
  discount_percentage,
  insurance_provider,
  insurance_number,
  title,
  how_found,
  referred_by_patient_id,
  height,
  weight,
  created_at,
  updated_at
) VALUES (
  '468bb1f4-2419-4b4b-9351-a18f6f61c104',
  'Elif',
  'Demir',
  '5324567890',
  '12345678901',
  '1996-04-12',
  'İzmir',
  TRUE,
  'Türkiye',
  'PR-2026-00041',
  NULL,
  'bireysel',
  'Ortodonti danışmanlığı talep ediyor',
  'Mimar',
  'Instagram',
  'female',
  'A+',
  'oval',
  'ayakta',
  'özel',
  'elif.demir@gmail.com',
  10,
  'Anadolu Sigorta',
  'AS-456789123',
  'hanim',
  'sosyal_medya',
  NULL,
  165,
  54,
  '2026-01-08 02:34:35.535026+03',
  '2026-01-08 02:38:40.498209+03'
);

INSERT INTO treatment_types
(tenant_id, name, description, price, model_key, created_at, updated_at)
VALUES
(
  '468bb1f4-2419-4b4b-9351-a18f6f61c104',
  'Ortodonti',
  'Dişlerin ve çenenin ideal konuma getirilmesi için uygulanan tel tedavisi.',
  16000.00,
  'BracerBase',
  '2026-01-05 03:59:46.004582+03',
  '2026-01-05 03:59:46.004582+03'
),
(
  '468bb1f4-2419-4b4b-9351-a18f6f61c104',
  'İmplant',
  'Eksik dişlerin yerine çene kemiğine yerleştirilen titanyum vida uygulaması.',
  18000.04,
  'ImplantTop',
  '2026-01-05 03:44:15.490805+03',
  '2026-01-07 00:42:18.469909+03'
),
(
  '468bb1f4-2419-4b4b-9351-a18f6f61c104',
  'Genel Muayene',
  'Ağız ve diş sağlığının genel olarak değerlendirildiği rutin kontrol muayenesi.',
  500.00,
  'Base',
  '2026-01-05 03:44:15.490805+03',
  '2026-01-05 03:44:15.490805+03'
),
(
  '468bb1f4-2419-4b4b-9351-a18f6f61c104',
  'Dolgu',
  'Çürük veya madde kaybı olan dişin dolgu materyali ile restore edilmesi.',
  2500.00,
  'Filling',
  '2026-01-05 03:44:15.490805+03',
  '2026-01-05 03:44:15.490805+03'
),
(
  '468bb1f4-2419-4b4b-9351-a18f6f61c104',
  'Kanal Tedavisi',
  'Diş sinirlerinin temizlenip kök kanallarının doldurulması işlemi.',
  6000.00,
  'RootCanal',
  '2026-01-05 03:44:15.490805+03',
  '2026-01-05 03:44:15.490805+03'
),
(
  '468bb1f4-2419-4b4b-9351-a18f6f61c104',
  'Kaplama',
  'Hasarlı dişin estetik ve fonksiyonel olarak kaplama ile güçlendirilmesi.',
  7000.00,
  'CrownBase',
  '2026-01-05 03:44:15.490805+03',
  '2026-01-05 03:44:15.490805+03'
),
(
  '468bb1f4-2419-4b4b-9351-a18f6f61c104',
  'Veneer',
  'Ön dişlerde estetik amaçlı uygulanan ince porselen kaplama.',
  8000.00,
  'Veneer',
  '2026-01-05 03:44:15.490805+03',
  '2026-01-05 03:44:15.490805+03'
),
(
  '468bb1f4-2419-4b4b-9351-a18f6f61c104',
  'Diş Çekimi',
  'Kurtarılamayan dişin cerrahi veya basit yöntemlerle ağızdan uzaklaştırılması.',
  1500.00,
  NULL,
  '2026-01-05 03:44:15.490805+03',
  '2026-01-05 03:44:15.490805+03'
);
