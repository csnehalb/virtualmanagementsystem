require('dotenv').config();
const express = require('express');
const cors = require('cors');

// Import middleware
const { errorHandler, requestLogger } = require('./middleware/auth');

// Import routes
const authRoutes = require('./routes/auth');
const eventRoutes = require('./routes/events');
const registrationRoutes = require('./routes/registrations');

// Create Express app
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors({
  origin: process.env.NODE_ENV === 'production' ? process.env.FRONTEND_URL : true,
  credentials: true
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use(requestLogger);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Virtual Event Management API is running',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);

// Registration routes are handled within event routes and as separate endpoints
app.use('/api/registrations', registrationRoutes);

// Additional event registration endpoints
app.use('/api/events', registrationRoutes);

// Root endpoint with API documentation
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Welcome to Virtual Event Management Platform API',
    version: '1.0.0',
    endpoints: {
      authentication: {
        'POST /api/auth/register': 'Register a new user',
        'POST /api/auth/login': 'Login user',
        'GET /api/auth/profile': 'Get user profile (auth required)',
        'PUT /api/auth/profile': 'Update user profile (auth required)'
      },
      events: {
        'GET /api/events': 'Get all events (public)',
        'GET /api/events/:id': 'Get specific event (public)',
        'POST /api/events': 'Create event (organizer only)',
        'PUT /api/events/:id': 'Update event (organizer only)',
        'DELETE /api/events/:id': 'Delete event (organizer only)',
        'GET /api/events/organizer/my-events': 'Get organizer\'s events (organizer only)',
        'GET /api/events/:id/participants': 'Get event participants (organizer only)'
      },
      registrations: {
        'POST /api/events/:id/register': 'Register for event (auth required)',
        'DELETE /api/events/:id/register': 'Unregister from event (auth required)',
        'GET /api/registrations/my-events': 'Get user\'s registered events (auth required)'
      },
      utility: {
        'GET /health': 'Health check endpoint',
        'GET /': 'This documentation'
      }
    },
    authentication: {
      type: 'Bearer Token',
      header: 'Authorization: Bearer <token>',
      note: 'Include JWT token in Authorization header for protected endpoints'
    },
    userRoles: {
      attendee: 'Can register for events and manage their registrations',
      organizer: 'Can create, manage events and view participant lists'
    }
  });
});

// Handle 404 - Route not found
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'API endpoint not found',
    path: req.originalUrl,
    method: req.method,
    availableEndpoints: '/api endpoints available at /'
  });
});

// Error handling middleware (must be last)
app.use(errorHandler);

// Start server
const server = app.listen(PORT, () => {
  console.log(`
🚀 Virtual Event Management Platform API
📡 Server running on port ${PORT}
🌟 Environment: ${process.env.NODE_ENV || 'development'}
📅 Started: ${new Date().toISOString()}
📖 API Documentation: http://localhost:${PORT}/
🏥 Health Check: http://localhost:${PORT}/health

Available endpoints:
• Authentication: http://localhost:${PORT}/api/auth
• Events: http://localhost:${PORT}/api/events  
• Registrations: http://localhost:${PORT}/api/registrations
  `);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
  });
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err, promise) => {
  console.log('Unhandled Promise Rejection:', err);
  // Close server & exit process
  server.close(() => {
    process.exit(1);
  });
});

module.exports = app;