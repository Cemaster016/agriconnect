# AgriConnect - Smart Farm Management & Marketplace Platform

![AgriConnect Logo](https://img.shields.io/badge/AgriConnect-v1.0.0-success)
![License](https://img.shields.io/badge/license-MIT-blue)
![Node.js](https://img.shields.io/badge/Node.js-v18+-green)
![MySQL](https://img.shields.io/badge/MySQL-8.0+-blue)

## 🌾 Project Overview

AgriConnect is a comprehensive web-based platform that bridges the gap between smallholder farmers and modern agricultural markets. Built as a full-stack application, it addresses critical challenges in agriculture including market access, farm management, and financial tracking.

### Problem Statement

In 2025, despite technological advancements, smallholder farmers who produce 70% of the world's food face:
- Limited market access and dependency on middlemen (40-60% price loss)
- Lack of digital farm management tools
- Poor financial tracking and credit access
- High post-harvest losses (30-40%)
- Limited access to agricultural information and best practices

### Solution

AgriConnect provides:
- **Direct Marketplace**: Connect farmers directly with consumers and businesses
- **Farm Management**: Digital tools for tracking crops, expenses, and yields
- **Order Management**: Complete order lifecycle from placement to delivery
- **Financial Tracking**: Comprehensive income and expense monitoring
- **User Roles**: Separate interfaces for farmers and buyers

## 🎯 Features

### For Farmers
- ✅ Farm registration and management
- ✅ Crop tracking (planting, growing, harvesting)
- ✅ Product listing on marketplace
- ✅ Order management and fulfillment
- ✅ Financial tracking (income/expenses)
- ✅ Sales analytics and reporting

### For Buyers
- ✅ Browse products by category
- ✅ Advanced search and filtering
- ✅ Direct ordering from farmers
- ✅ Order tracking and history
- ✅ Farmer ratings and reviews
- ✅ Secure transactions

### General Features
- ✅ User authentication (JWT-based)
- ✅ Role-based access control
- ✅ Responsive design (mobile-friendly)
- ✅ Real-time updates
- ✅ Secure API endpoints

## 🛠 Technology Stack

### Backend
- **Runtime**: Node.js v18+
- **Framework**: Express.js
- **Database**: MySQL 8.0+
- **Authentication**: JWT (JSON Web Tokens)
- **Security**: Bcrypt for password hashing
- **Validation**: Express-validator

### Frontend
- **HTML5**: Semantic markup
- **CSS3**: Custom styling with Bootstrap 5
- **JavaScript**: Vanilla ES6+ (no frameworks)
- **UI Framework**: Bootstrap 5.3.2
- **Icons**: Bootstrap Icons

### Development Tools
- **Postman**: API testing
- **Git**: Version control
- **Nodemon**: Development server
- **dotenv**: Environment variables

## 📁 Project Structure

```
agriconnect/
│
├── backend/
│   ├── config/
│   │   └── database.js          # Database connection
│   ├── middleware/
│   │   └── auth.js              # Authentication middleware
│   ├── routes/
│   │   ├── auth.js              # Authentication routes
│   │   ├── farms.js             # Farm management routes
│   │   ├── crops.js             # Crop management routes
│   │   ├── products.js          # Product/marketplace routes
│   │   └── orders.js            # Order management routes
│   ├── .env.example             # Environment variables template
│   ├── package.json             # Backend dependencies
│   └── server.js                # Main server file
│
├── frontend/
│   ├── css/
│   │   └── style.css            # Custom styles
│   ├── js/
│   │   ├── auth.js              # Authentication logic
│   │   ├── dashboard.js         # Dashboard functionality
│   │   ├── marketplace.js       # Marketplace functionality
│   │   └── utils.js             # Utility functions
│   ├── index.html               # Landing page
│   ├── register.html            # User registration
│   ├── login.html               # User login
│   ├── dashboard.html           # User dashboard
│   └── marketplace.html         # Product marketplace
│
├── database/
│   └── schema.sql               # Database schema
│
└── README.md                    # This file
```

## 🚀 Installation & Setup

### Prerequisites
- Node.js (v18 or higher)
- MySQL (v8.0 or higher)
- Git

### Step 1: Clone the Repository
```bash
git clone https://github.com/yourusername/agriconnect.git
cd agriconnect
```

### Step 2: Database Setup
```bash
# Login to MySQL
mysql -u root -p

# Run the schema file
mysql -u root -p < database/schema.sql
```

### Step 3: Backend Setup
```bash
cd backend

# Install dependencies
npm install

# Create .env file
cp .env.example .env

# Edit .env with your configuration
# Update DB_PASSWORD and JWT_SECRET
nano .env
```

### Step 4: Configure Environment Variables
Edit `backend/.env`:
```env
PORT=5000
NODE_ENV=development

DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=agriconnect
DB_PORT=3306

JWT_SECRET=your_super_secret_jwt_key_change_this_in_production_2025
JWT_EXPIRES_IN=7d

CORS_ORIGIN=http://localhost:3000
```

### Step 5: Start the Backend Server
```bash
# Development mode (with auto-restart)
npm run dev

# Production mode
npm start
```

The server will start on `http://localhost:5000`

### Step 6: Frontend Setup
```bash
# Open another terminal
cd ../frontend

# Serve the frontend (using any static server)
# Option 1: Using Python
python3 -m http.server 3000

# Option 2: Using Node's http-server
npx http-server -p 3000

# Option 3: Using VS Code Live Server extension
# Just open index.html and click "Go Live"
```

The frontend will be available at `http://localhost:3000`

## 🔑 Default Test Accounts

After running the schema.sql file, you can use these test accounts:

### Farmer Account
- Email: `amara.okafor@email.com`
- Password: `password123`

### Buyer Account
- Email: `david.chen@email.com`
- Password: `password123`

**Note**: Change these passwords in production!

## 📡 API Endpoints

### Authentication
```
POST   /api/auth/register     # Register new user
POST   /api/auth/login        # Login user
GET    /api/auth/profile      # Get user profile (Protected)
PUT    /api/auth/profile      # Update user profile (Protected)
```

### Farms (Farmers Only)
```
POST   /api/farms             # Create new farm
GET    /api/farms             # Get all user's farms
GET    /api/farms/:id         # Get single farm
PUT    /api/farms/:id         # Update farm
DELETE /api/farms/:id         # Delete farm
```

### Crops (Farmers Only)
```
POST   /api/crops             # Create crop record
GET    /api/crops             # Get all user's crops
GET    /api/crops/:id         # Get single crop
PUT    /api/crops/:id         # Update crop
DELETE /api/crops/:id         # Delete crop
GET    /api/crops/stats/summary  # Get crop statistics
```

### Products
```
POST   /api/products          # Create product listing (Farmers)
GET    /api/products          # Get all products (Public)
GET    /api/products/my-products  # Get farmer's products (Farmers)
GET    /api/products/:id      # Get single product (Public)
PUT    /api/products/:id      # Update product (Farmers)
DELETE /api/products/:id      # Delete product (Farmers)
```

### Orders
```
POST   /api/orders            # Create new order (Protected)
GET    /api/orders            # Get user's orders (Protected)
GET    /api/orders/:id        # Get single order (Protected)
PUT    /api/orders/:id/status # Update order status (Farmers)
PUT    /api/orders/:id/payment  # Update payment status (Protected)
POST   /api/orders/:id/cancel # Cancel order (Protected)
GET    /api/orders/stats/summary  # Get order statistics (Protected)
```

## 🧪 Testing with Postman

1. Import the API endpoints into Postman
2. Register a new user or use test accounts
3. Copy the JWT token from the response
4. Add Authorization header: `Bearer <your-token>`
5. Test protected endpoints

### Example Requests

**Register User:**
```json
POST http://localhost:5000/api/auth/register
Content-Type: application/json

{
  "full_name": "John Doe",
  "email": "john@example.com",
  "phone": "+2348012345678",
  "password": "password123",
  "user_role": "farmer",
  "location": "Lagos, Nigeria"
}
```

**Create Farm:**
```json
POST http://localhost:5000/api/farms
Authorization: Bearer <your-token>
Content-Type: application/json

{
  "farm_name": "Green Valley Farm",
  "farm_size": 10.5,
  "location": "Ibadan, Oyo State",
  "farming_type": "organic",
  "description": "Organic vegetable farm"
}
```

## 🎨 UI/UX Features

- **Responsive Design**: Works on desktop, tablet, and mobile
- **Intuitive Navigation**: Easy-to-use interface for all user types
- **Real-time Feedback**: Alerts and notifications for user actions
- **Loading States**: Spinners and skeletons for better UX
- **Error Handling**: Clear error messages and recovery options
- **Accessibility**: Semantic HTML and ARIA labels

## 🔒 Security Features

- JWT-based authentication
- Bcrypt password hashing (10 rounds)
- Input validation and sanitization
- SQL injection prevention (parameterized queries)
- CORS configuration
- Role-based access control
- Protected API endpoints
- XSS prevention

## 📊 Database Schema Highlights

### Key Tables
- **users**: User accounts (farmers, buyers, admins)
- **farms**: Farm information
- **crops**: Crop planting and harvest records
- **products**: Marketplace product listings
- **orders**: Transaction records
- **expenses**: Farm expense tracking
- **reviews**: Product and farmer ratings

### Relationships
- Users → Farms (One-to-Many)
- Farms → Crops (One-to-Many)
- Users → Products (One-to-Many)
- Products → Orders (One-to-Many)
- Orders → Reviews (One-to-One)

## 🌟 Future Enhancements

- [ ] Weather API integration
- [ ] AI crop disease detection
- [ ] Mobile app (React Native)
- [ ] Payment gateway integration
- [ ] Real-time chat between farmers and buyers
- [ ] Analytics dashboard with charts
- [ ] SMS notifications
- [ ] Multi-language support
- [ ] Export reports (PDF/Excel)
- [ ] Social media integration

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 👥 Authors

- **Your Name** - *Full Stack Developer* - [GitHub Profile](https://github.com/yourusername)

## 🙏 Acknowledgments

- Bootstrap team for the amazing UI framework
- Node.js and Express.js communities
- All farmers who inspired this project

## 📞 Support

For support, email support@agriconnect.com or join our Slack channel.

## 🌐 Demo

Live Demo: [https://agriconnect-demo.herokuapp.com](https://agriconnect-demo.herokuapp.com)

---

**Built with ❤️ for farmers worldwide** 🌾
