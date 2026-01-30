const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const swaggerUi = require('swagger-ui-express');
const swaggerJsdoc = require('swagger-jsdoc');
require('dotenv').config();

// Routes
const schedulerService = require('./services/schedulerService');
const path = require('path');
const emailService = require('./services/emailService');
const { apiLimiter, speedLimiter } = require('./middleware/rateLimitMiddleware');
const { handleMulterError } = require('./middleware/upload');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const signupRoutes = require('./routes/signup');
const logsRoutes = require('./routes/logs');
const masterAdminRoutes = require('./routes/masterAdmin');
const patientRoutes = require('./routes/patients');
const appointmentRoutes = require('./routes/appointments');
const treatmentRoutes = require('./routes/treatments');
const consultationRoutes = require('./routes/consultations');
const consultationRequestRoutes = require('./routes/consultationRoutes');
const inventoryRoutes = require('./routes/inventory');
const financeRoutes = require('./routes/finance');
const notificationRoutes = require('./routes/notifications');
const supportRoutes = require('./routes/support');
const supportDocumentRoutes = require('./routes/supportDocuments');
const prescriptionRoutes = require('./routes/prescription');
const laboratoryRoutes = require('./routes/laboratory'); 
const dosageTableRoutes = require('./routes/dosageTable');
const treatmentPlanRoutes = require('./routes/treatmentPlan');
const enabizRoutes = require('./routes/enabiz');
const mockEnabizRoutes = require('./routes/mockEnabiz');
const RetryWorker = require('./services/retryWorker');
const documentRoutes = require('./routes/documents');
const chatRoutes = require('./routes/aiChat');
const anamnesisRoutes = require('./routes/anamnesis');

// Swagger options
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Diş Hekimliği Randevu Sistemi API',
      version: '1.0.0',
      description: 'Diş Hekimliği Randevu Sistemi için API Dokümantasyonu',
    },
    servers: [
      {
        url: `http://localhost:${process.env.PORT || 5000}`,
        description: 'Development Server',
      },
    ],
  },
  apis: ['./src/routes/*.js'], // Swagger dokümantasyonu için kontrol edilecek dosyalar
};

const swaggerDocs = swaggerJsdoc(swaggerOptions);

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(helmet());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Swagger dokümantasyonu
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocs));

app.use('/api/', apiLimiter); // 100 istek / 15 dakika
app.use('/api/', speedLimiter); // Yavaşlatma mekanizması

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/signup', signupRoutes);
app.use('/api/logs', logsRoutes);
app.use('/api/master-admin', masterAdminRoutes);
app.use('/api/patients', patientRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/treatments', treatmentRoutes);
app.use('/api/consultations', consultationRoutes);
app.use('/api/consultation-requests', consultationRequestRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/finance', financeRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/supports', supportRoutes);
app.use('/api/support-documents', supportDocumentRoutes)
app.use('/api/prescriptions', prescriptionRoutes);
app.use('/api/laboratory', laboratoryRoutes);
app.use('/api/dosage-tables', dosageTableRoutes);
app.use('/api/treatment-plans', treatmentPlanRoutes);
app.use('/api/enabiz', enabizRoutes);
app.use('/mock-enabiz', mockEnabizRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/anamnesis', anamnesisRoutes);

// Multer hata yakalama (route'lardan sonra)
app.use(handleMulterError);

// Statik dosyalar için (uploads klasörü)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Root endpoint
app.get('/', (req, res) => {
  res.json({ message: 'Diş Hekimliği Randevu Sistemi API' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    message: 'Bir hata oluştu',
    error: process.env.NODE_ENV === 'development' ? err.message : 'Internal Server Error',
  });
});

// 404 middleware
app.use((req, res) => {
  res.status(404).json({
    message: 'Sayfa bulunamadı',
  });
});

app.listen(PORT, () => {
  console.log(`Server ${PORT} portunda çalışıyor`);
    RetryWorker.startRetryWorker(5); // 5 dakikada bir çalışır
    
    console.log('✅ Periyodik Retry Worker başlatıldı (5 dakikada bir)');

    emailService.verifyConnection().then(status => {
      if(status) console.log('🚀 HistorAI E-posta Sistemi Gönderime Hazır');
    });

    schedulerService.startScheduler();
});

module.exports = app; 