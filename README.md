# User Management Service

A RESTful API service for user management built with Node.js, Express, and MongoDB.

## 🚀 Features

- 🔐 **User Registration & Authentication** - Secure signup and login
- 🔑 **JWT-based Authorization** - Stateless token authentication
- 👤 **User Profile Management** - View and update user profiles
- 🛡️ **Role-based Access Control** - User and Admin roles
- ✅ **Input Validation** - Joi schema validation
- 🔒 **Password Hashing** - Bcrypt with configurable salt rounds
- 📝 **Comprehensive Logging** - Winston logger with file and console output
- 🐳 **Docker Support** - Containerized deployment with MongoDB
- 🧪 **Unit & Integration Tests** - Jest and Supertest

## 🛠️ Tech Stack

| Category         | Technology                |
| ---------------- | ------------------------- |
| Runtime          | Node.js                   |
| Framework        | Express.js                |
| Database         | MongoDB with Mongoose ODM |
| Authentication   | JWT (JSON Web Tokens)     |
| Password Hashing | bcryptjs                  |
| Validation       | Joi                       |
| Logging          | Winston                   |
| Security         | Helmet, CORS              |
| Testing          | Jest, Supertest           |
| Containerization | Docker, Docker Compose    |

## 📁 Project Structure

```
user-management-service/
├── src/
│   ├── app.js                    # Application entry point
│   ├── config/
│   │   ├── db.js                 # Database connection
│   │   ├── env.js                # Environment configuration
│   │   └── server.js             # Express app setup
│   ├── controllers/
│   │   └── userController.js     # User request handlers
│   ├── middleware/
│   │   ├── authMiddleware.js     # JWT authentication
│   │   ├── errorMiddleware.js    # Global error handling
│   │   └── validateMiddleware.js # Joi validation
│   ├── models/
│   │   └── userModel.js          # Mongoose user schema
│   ├── routes/
│   │   └── userRoutes.js         # API route definitions
│   ├── services/
│   │   ├── userService.js        # User business logic
│   │   └── notificationService.js# Email notifications (placeholder)
│   ├── utils/
│   │   ├── logger.js             # Winston logging
│   │   └── responseHandler.js    # Standardized responses
│   └── tests/
│       ├── userController.test.js
│       └── userService.test.js
├── .env                          # Environment variables
├── .env.docker                   # Docker environment template
├── .dockerignore                 # Docker build exclusions
├── .gitignore                    # Git exclusions
├── Dockerfile                    # Container build instructions
├── docker-compose.yml            # Multi-container orchestration
├── package.json                  # Dependencies and scripts
└── README.md                     # Documentation
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- MongoDB 6+ (local or Docker)
- npm or yarn

### Local Development

1. **Clone the repository:**

```bash
git clone https://github.com/am-goku/user-management-service.git
cd user-management-service
```

2. **Install dependencies:**

```bash
npm install
```

3. **Configure environment:**

```bash
# Edit .env with your settings
PORT=3000
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/user-management
JWT_SECRET=your-super-secret-key
JWT_EXPIRES_IN=7d
BCRYPT_SALT_ROUNDS=10
```

4. **Start MongoDB** (if running locally):

```bash
mongod
```

5. **Run the server:**

```bash
npm run dev     # Development with hot reload
npm start       # Production mode
```

### 🐳 Docker Deployment

1. **Build and start all services:**

```bash
docker-compose up -d --build
```

2. **View logs:**

```bash
docker-compose logs -f
```

3. **Stop services:**

```bash
docker-compose down
```

4. **Reset database:**

```bash
docker-compose down -v
```

## 📡 API Endpoints

### Public Routes

| Method | Endpoint              | Description             |
| ------ | --------------------- | ----------------------- |
| `POST` | `/api/users/register` | Register a new user     |
| `POST` | `/api/users/login`    | Login and get JWT token |
| `GET`  | `/health`             | Health check endpoint   |

### Protected Routes (Require JWT Token)

| Method | Endpoint                     | Description                 |
| ------ | ---------------------------- | --------------------------- |
| `GET`  | `/api/users/profile`         | Get current user profile    |
| `PUT`  | `/api/users/profile`         | Update current user profile |
| `PUT`  | `/api/users/change-password` | Change password             |

### Admin Routes (Require Admin Role)

| Method   | Endpoint         | Description               |
| -------- | ---------------- | ------------------------- |
| `GET`    | `/api/users`     | Get all users (paginated) |
| `GET`    | `/api/users/:id` | Get user by ID            |
| `PUT`    | `/api/users/:id` | Update user by ID         |
| `DELETE` | `/api/users/:id` | Delete user by ID         |

## 📋 Request/Response Examples

### Register User

```bash
POST /api/users/register
Content-Type: application/json

{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john@example.com",
  "password": "password123",
  "confirmPassword": "password123"
}
```

### Login

```bash
POST /api/users/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "password123"
}
```

### Response Format

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "65a1b2c3d4e5f6789abcdef0",
      "firstName": "John",
      "lastName": "Doe",
      "email": "john@example.com",
      "role": "user"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### Using JWT Token

```bash
GET /api/users/profile
Authorization: Bearer <your-jwt-token>
```

## ⚙️ Environment Variables

| Variable             | Description               | Default                                     |
| -------------------- | ------------------------- | ------------------------------------------- |
| `PORT`               | Server port               | `3000`                                      |
| `NODE_ENV`           | Environment mode          | `development`                               |
| `MONGO_URI`          | MongoDB connection string | `mongodb://localhost:27017/user-management` |
| `JWT_SECRET`         | JWT signing secret        | -                                           |
| `JWT_EXPIRES_IN`     | Token expiration time     | `7d`                                        |
| `BCRYPT_SALT_ROUNDS` | Password hashing rounds   | `10`                                        |

## 🧪 Running Tests

```bash
npm test              # Run all tests with coverage
npm run test:watch    # Watch mode for development
```

## 📜 Available Scripts

| Script               | Description                     |
| -------------------- | ------------------------------- |
| `npm start`          | Start production server         |
| `npm run dev`        | Start with nodemon (hot reload) |
| `npm test`           | Run tests with coverage         |
| `npm run test:watch` | Run tests in watch mode         |

## 🔐 Security Features

- **Helmet** - Sets security-related HTTP headers
- **CORS** - Configurable cross-origin resource sharing
- **Bcrypt** - Industry-standard password hashing
- **JWT** - Stateless authentication tokens
- **Input Validation** - Joi schema validation
- **Rate Limiting** - (Recommended for production)

## 📝 License

ISC

## 👤 Author

[am-goku](https://github.com/am-goku)
