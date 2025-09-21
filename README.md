# Virtual Event Management Platform - Backend API

A comprehensive backend system for managing virtual events with user authentication, event management, and participant registration features.

## 🚀 Features

- **User Authentication**: Secure registration and login with bcrypt password hashing and JWT tokens
- **Role-based Access Control**: Support for organizers and attendees with different permissions
- **Event Management**: Create, read, update, and delete events with proper authorization
- **Participant Management**: Event registration, unregistration, and participant tracking
- **Email Notifications**: Automated email confirmations for event registrations
- **In-memory Data Storage**: Fast, lightweight data management without database dependencies
- **RESTful API**: Well-structured API endpoints following REST conventions

## 📋 Requirements

- Node.js (v14 or higher)
- npm or yarn package manager

## 🛠️ Installation

1. **Clone the repository** (or navigate to the project directory)
   ```bash
   cd virtualmanagement
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   
   Update the `.env` file with your configuration:
   ```env
   # Server Configuration
   PORT=3000

   # JWT Configuration
   JWT_SECRET=your_super_secret_jwt_key_here_change_in_production
   JWT_EXPIRES_IN=7d

   # Email Configuration (Gmail example)
   EMAIL_HOST=smtp.gmail.com
   EMAIL_PORT=587
   EMAIL_USER=your_email@gmail.com
   EMAIL_PASS=your_app_password
   EMAIL_FROM=Virtual Event Platform <your_email@gmail.com>

   # Environment
   NODE_ENV=development
   ```

   **Note**: For Gmail, you'll need to use an App Password instead of your regular password. Enable 2FA and generate an App Password in your Google Account settings.

## 🏃‍♂️ Running the Application

### Development Mode
```bash
npm run dev
```

### Production Mode
```bash
npm start
```

The server will start on `http://localhost:3000` (or the port specified in your `.env` file).

## 📖 API Documentation

### Base URL
```
http://localhost:3000
```

### Authentication Endpoints

#### Register User
```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "SecurePass123",
  "role": "attendee" // or "organizer"
}
```

#### Login User
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "SecurePass123"
}
```

#### Get User Profile
```http
GET /api/auth/profile
Authorization: Bearer <your_jwt_token>
```

#### Update User Profile
```http
PUT /api/auth/profile
Authorization: Bearer <your_jwt_token>
Content-Type: application/json

{
  "name": "John Updated",
  "email": "john.updated@example.com"
}
```

### Event Endpoints

#### Get All Events
```http
GET /api/events?page=1&limit=10&search=conference
```

#### Get Specific Event
```http
GET /api/events/:id
```

#### Create Event (Organizer Only)
```http
POST /api/events
Authorization: Bearer <organizer_token>
Content-Type: application/json

{
  "title": "Tech Conference 2024",
  "description": "Annual technology conference",
  "date": "2024-12-15",
  "time": "09:00",
  "location": "Virtual Auditorium",
  "maxParticipants": 100
}
```

#### Update Event (Organizer Only)
```http
PUT /api/events/:id
Authorization: Bearer <organizer_token>
Content-Type: application/json

{
  "title": "Updated Tech Conference 2024",
  "maxParticipants": 150
}
```

#### Delete Event (Organizer Only)
```http
DELETE /api/events/:id
Authorization: Bearer <organizer_token>
```

#### Get Organizer's Events
```http
GET /api/events/organizer/my-events
Authorization: Bearer <organizer_token>
```

#### Get Event Participants (Organizer Only)
```http
GET /api/events/:id/participants
Authorization: Bearer <organizer_token>
```

### Registration Endpoints

#### Register for Event
```http
POST /api/events/:id/register
Authorization: Bearer <user_token>
```

#### Unregister from Event
```http
DELETE /api/events/:id/register
Authorization: Bearer <user_token>
```

#### Get User's Registered Events
```http
GET /api/registrations/my-events
Authorization: Bearer <user_token>
```

## 🔐 Authentication

This API uses JWT (JSON Web Tokens) for authentication. After successful login or registration, you'll receive a token that must be included in the Authorization header for protected endpoints:

```
Authorization: Bearer <your_jwt_token>
```

## 👥 User Roles

- **Attendee**: Can register for events, view events, and manage their registrations
- **Organizer**: Can create and manage events, view participant lists, plus all attendee capabilities

## 📧 Email Configuration

The system sends email notifications for:
- Event registration confirmations
- Welcome emails for new users
- Event cancellation notifications

To enable email functionality:
1. Set up email credentials in the `.env` file
2. For Gmail, use App Passwords instead of regular passwords
3. Ensure less secure app access is enabled (if not using App Passwords)

## 🗄️ Data Storage

This application uses in-memory data structures for storage, which means:
- **Fast Performance**: No database overhead
- **Easy Setup**: No database installation required
- **Data Persistence**: Data is lost when the server restarts
- **Ideal for**: Development, testing, demos, and small-scale applications

For production use, consider migrating to a persistent database solution.

## 🛡️ Security Features

- **Password Hashing**: bcrypt with salt rounds for secure password storage
- **JWT Authentication**: Stateless token-based authentication
- **Input Validation**: Comprehensive validation for all inputs
- **Role-based Authorization**: Different permissions for different user types
- **Email Validation**: Proper email format validation
- **Password Strength**: Enforced password complexity requirements

## 📊 API Response Format

All API responses follow a consistent format:

### Success Response
```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": {
    // Response data here
  }
}
```

### Error Response
```json
{
  "success": false,
  "message": "Error description",
  "error": "Detailed error message (in development mode)",
  "errors": ["Array of validation errors (if applicable)"]
}
```

## 🧪 Testing the API

You can test the API using:

1. **curl commands**
2. **Postman** or **Insomnia**
3. **VS Code REST Client** extension
4. Any HTTP client library

### Example: Complete Workflow

1. **Register as organizer**:
   ```bash
   curl -X POST http://localhost:3000/api/auth/register \
     -H "Content-Type: application/json" \
     -d '{"name":"Event Organizer","email":"organizer@example.com","password":"SecurePass123","role":"organizer"}'
   ```

2. **Login and get token**:
   ```bash
   curl -X POST http://localhost:3000/api/auth/login \
     -H "Content-Type: application/json" \
     -d '{"email":"organizer@example.com","password":"SecurePass123"}'
   ```

3. **Create an event** (use token from step 2):
   ```bash
   curl -X POST http://localhost:3000/api/events \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer YOUR_TOKEN_HERE" \
     -d '{"title":"Sample Event","description":"Test event","date":"2024-12-15","time":"14:00","location":"Online"}'
   ```

4. **Register attendee for event**:
   ```bash
   # First register an attendee user, then use their token
   curl -X POST http://localhost:3000/api/events/1/register \
     -H "Authorization: Bearer ATTENDEE_TOKEN_HERE"
   ```

## 🚨 Error Handling

The API includes comprehensive error handling for:
- Invalid input data
- Authentication failures
- Authorization issues
- Resource not found errors
- Server errors

## 📈 Monitoring

- Health check endpoint: `GET /health`
- Request logging for all API calls
- Detailed error logging in development mode

## 🔧 Development

### Project Structure
```
src/
├── models/
│   └── dataStore.js          # In-memory data models
├── routes/
│   ├── auth.js               # Authentication routes
│   ├── events.js             # Event management routes
│   └── registrations.js      # Registration routes
├── middleware/
│   └── auth.js               # Authentication middleware
├── utils/
│   ├── auth.js               # Authentication utilities
│   └── email.js              # Email utilities
└── server.js                 # Main server file
```

### Adding New Features

1. Create new route files in `src/routes/`
2. Add middleware as needed in `src/middleware/`
3. Update data models in `src/models/dataStore.js`
4. Register routes in `src/server.js`

## 📝 License

This project is licensed under the ISC License.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📞 Support

For questions or issues, please check the API documentation at `http://localhost:3000/` when the server is running.