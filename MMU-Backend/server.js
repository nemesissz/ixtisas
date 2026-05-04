const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const swaggerUi = require('swagger-ui-express');
const swaggerSpecs = require('./config/swagger');
const os = require('os');
require('dotenv').config();
const { initDatabase } = require('./lib/dbInit');

const app = express();
const PORT = process.env.PORT || 5000;

// Local IP address tapma funksiyası
const getLocalIpAddress = () => {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const interface of interfaces[name]) {
      // IPv4, daxili olmayan, aktiv bağlantıları tap
      if (interface.family === 'IPv4' && !interface.internal) {
        return interface.address;
      }
    }
  }
  return 'localhost';
};

// Middleware
app.use(helmet());
const corsOptions = {
  origin: (origin, callback) => {
    const prod = process.env.NODE_ENV === 'production';
    const allowList = ['https://ixtisas-secimi.nexa.az'];
    const isLocal = !origin || /^http:\/\/localhost(?::\d+)?$/.test(origin) || /^http:\/\/127\.0\.0\.1(?::\d+)?$/.test(origin);
    if (!prod && isLocal) return callback(null, true);
    if (prod && origin && allowList.includes(origin)) return callback(null, true);
    return callback(null, false);
  },
  credentials: true
};
app.use(cors(corsOptions));
// Handle browser preflight (OPTIONS) globally to prevent 404 on CORS
app.options('*', cors(corsOptions));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Swagger Documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpecs, {
  explorer: true,
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: 'MM-Form API Dokumentasiyası'
}));

// Routes
app.use('/api/forms', require('./routes/formRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));

app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'MM-Form Backend Server is running',
    timestamp: new Date().toISOString()
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    success: false,
    message: 'Server xətası baş verdi',
    error: process.env.NODE_ENV === 'development' ? err.message : 'Daxili server xətası'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint tapılmadı'
  });
});

// Initialize DB then start server
initDatabase()
  .then(() => {
    const localIp = getLocalIpAddress();
    app.listen(PORT, () => {
      console.log(`🚀 Server ${PORT} portunda işləyir`);
      console.log(`📊 Local health check: http://localhost:${PORT}/api/health`);
      if (localIp !== 'localhost') {
        console.log(`🌐 Network health check: http://${localIp}:${PORT}/api/health`);
        console.log(`⚙️  Frontend konfiqurasiyası üçün: http://${localIp}:${PORT}`);
      }
    });
  })
  .catch((err) => {
    console.error('Database init failed:', err);
    const localIp = getLocalIpAddress();
    // Still start server to allow health checks/admin to investigate
    app.listen(PORT, () => {
      console.log(`🚀 Server ${PORT} portunda işləyir (DB init failed)`);
      console.log(`📊 Local health check: http://localhost:${PORT}/api/health`);
      if (localIp !== 'localhost') {
        console.log(`🌐 Network health check: http://${localIp}:${PORT}/api/health`);
        console.log(`⚙️  Frontend konfiqurasiyası üçün: http://${localIp}:${PORT}`);
      }
    });
  });
