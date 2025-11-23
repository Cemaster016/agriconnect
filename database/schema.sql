-- AgriConnect Database Schema
-- Created: 2025
-- Purpose: Smart Farm Management & Marketplace Platform

-- Drop existing database if exists and create new one
DROP DATABASE IF EXISTS agriconnect;
CREATE DATABASE agriconnect;
USE agriconnect;

-- Users Table: Stores all platform users (farmers and buyers)
CREATE TABLE users (
    user_id INT PRIMARY KEY AUTO_INCREMENT,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    phone VARCHAR(20) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    user_role ENUM('farmer', 'buyer', 'admin') NOT NULL DEFAULT 'buyer',
    location VARCHAR(100),
    profile_image VARCHAR(255) DEFAULT 'default-avatar.png',
    is_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_email (email),
    INDEX idx_user_role (user_role)
);

-- Farms Table: Farm information for farmers
CREATE TABLE farms (
    farm_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    farm_name VARCHAR(100) NOT NULL,
    farm_size DECIMAL(10, 2) NOT NULL COMMENT 'Farm size in hectares',
    location VARCHAR(150) NOT NULL,
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    description TEXT,
    farming_type ENUM('organic', 'conventional', 'mixed') DEFAULT 'conventional',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    INDEX idx_user_farms (user_id)
);

-- Crops Table: Crop planting and harvesting records
CREATE TABLE crops (
    crop_id INT PRIMARY KEY AUTO_INCREMENT,
    farm_id INT NOT NULL,
    crop_name VARCHAR(100) NOT NULL,
    crop_variety VARCHAR(100),
    planting_date DATE NOT NULL,
    expected_harvest_date DATE,
    actual_harvest_date DATE,
    area_planted DECIMAL(10, 2) NOT NULL COMMENT 'Area in hectares',
    quantity_planted DECIMAL(10, 2) COMMENT 'Seeds/seedlings quantity',
    quantity_harvested DECIMAL(10, 2) COMMENT 'Harvest quantity in kg',
    status ENUM('planted', 'growing', 'harvested', 'failed') DEFAULT 'planted',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (farm_id) REFERENCES farms(farm_id) ON DELETE CASCADE,
    INDEX idx_farm_crops (farm_id),
    INDEX idx_crop_status (status)
);

-- Products Table: Marketplace product listings
CREATE TABLE products (
    product_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    farm_id INT,
    product_name VARCHAR(150) NOT NULL,
    category ENUM('vegetables', 'fruits', 'grains', 'dairy', 'poultry', 'livestock', 'other') NOT NULL,
    description TEXT,
    price_per_unit DECIMAL(10, 2) NOT NULL,
    unit_type ENUM('kg', 'ton', 'piece', 'bunch', 'crate', 'bag') NOT NULL DEFAULT 'kg',
    available_quantity DECIMAL(10, 2) NOT NULL,
    minimum_order DECIMAL(10, 2) DEFAULT 1.00,
    product_image VARCHAR(255) DEFAULT 'default-product.png',
    is_organic BOOLEAN DEFAULT FALSE,
    is_available BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (farm_id) REFERENCES farms(farm_id) ON DELETE SET NULL,
    INDEX idx_product_category (category),
    INDEX idx_product_availability (is_available),
    INDEX idx_farmer_products (user_id)
);

-- Orders Table: Purchase transactions
CREATE TABLE orders (
    order_id INT PRIMARY KEY AUTO_INCREMENT,
    buyer_id INT NOT NULL,
    farmer_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity DECIMAL(10, 2) NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL,
    total_amount DECIMAL(12, 2) NOT NULL,
    delivery_address TEXT NOT NULL,
    delivery_phone VARCHAR(20) NOT NULL,
    order_status ENUM('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled') DEFAULT 'pending',
    payment_status ENUM('pending', 'paid', 'failed', 'refunded') DEFAULT 'pending',
    order_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    delivery_date DATE,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (buyer_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (farmer_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE,
    INDEX idx_buyer_orders (buyer_id),
    INDEX idx_farmer_orders (farmer_id),
    INDEX idx_order_status (order_status)
);

-- Expenses Table: Farm expense tracking
CREATE TABLE expenses (
    expense_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    farm_id INT,
    expense_category ENUM('seeds', 'fertilizer', 'pesticides', 'labor', 'equipment', 'transportation', 'utilities', 'other') NOT NULL,
    description VARCHAR(255) NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    expense_date DATE NOT NULL,
    payment_method ENUM('cash', 'bank_transfer', 'mobile_money', 'credit') DEFAULT 'cash',
    receipt_image VARCHAR(255),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (farm_id) REFERENCES farms(farm_id) ON DELETE SET NULL,
    INDEX idx_user_expenses (user_id),
    INDEX idx_expense_date (expense_date)
);

-- Reviews Table: Product and farmer ratings
CREATE TABLE reviews (
    review_id INT PRIMARY KEY AUTO_INCREMENT,
    order_id INT NOT NULL,
    reviewer_id INT NOT NULL,
    reviewed_user_id INT NOT NULL,
    product_id INT NOT NULL,
    rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    review_text TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE,
    FOREIGN KEY (reviewer_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (reviewed_user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE,
    INDEX idx_reviewed_user (reviewed_user_id),
    INDEX idx_product_reviews (product_id)
);

-- Insert Sample Data for Testing

-- Sample Users (passwords are 'password123' hashed with bcrypt)
INSERT INTO users (full_name, email, phone, password_hash, user_role, location) VALUES
('Amara Okafor', 'amara.okafor@email.com', '+2348012345601', '$2b$10$XqJZZ5qZqZqZqZqZqZqZqO3KN3vXW4QhPZ8yH3gFsGfXPDxQ2Nz3a', 'farmer', 'Enugu, Nigeria'),
('David Chen', 'david.chen@email.com', '+2348012345602', '$2b$10$XqJZZ5qZqZqZqZqZqZqZqO3KN3vXW4QhPZ8yH3gFsGfXPDxQ2Nz3a', 'buyer', 'Lagos, Nigeria'),
('Fatima Ibrahim', 'fatima.ibrahim@email.com', '+2348012345603', '$2b$10$XqJZZ5qZqZqZqZqZqZqZqO3KN3vXW4QhPZ8yH3gFsGfXPDxQ2Nz3a', 'farmer', 'Kano, Nigeria'),
('James Mensah', 'james.mensah@email.com', '+2348012345604', '$2b$10$XqJZZ5qZqZqZqZqZqZqZqO3KN3vXW4QhPZ8yH3gFsGfXPDxQ2Nz3a', 'buyer', 'Abuja, Nigeria');

-- Sample Farms
INSERT INTO farms (user_id, farm_name, farm_size, location, farming_type, description) VALUES
(1, 'Okafor Green Farms', 5.5, 'Nsukka, Enugu State', 'organic', 'Certified organic farm specializing in vegetables and root crops'),
(3, 'Ibrahim Agro Enterprise', 12.0, 'Funtua, Katsina State', 'conventional', 'Large-scale grain and vegetable production');

-- Sample Crops
INSERT INTO crops (farm_id, crop_name, crop_variety, planting_date, expected_harvest_date, area_planted, quantity_planted, status) VALUES
(1, 'Cassava', 'TME 419', '2025-03-15', '2025-12-15', 2.5, 5000, 'growing'),
(1, 'Tomatoes', 'Roma VF', '2025-09-01', '2025-11-30', 1.0, 200, 'growing'),
(2, 'Maize', 'White Hybrid', '2025-05-20', '2025-09-20', 8.0, 120, 'harvested');

-- Sample Products
INSERT INTO products (user_id, farm_id, product_name, category, description, price_per_unit, unit_type, available_quantity, is_organic) VALUES
(1, 1, 'Fresh Organic Tomatoes', 'vegetables', 'Juicy, vine-ripened organic tomatoes perfect for salads and cooking', 1200.00, 'kg', 500.00, TRUE),
(1, 1, 'Cassava Tubers', 'vegetables', 'Fresh cassava roots, great for fufu, garri, or frying', 800.00, 'kg', 2000.00, TRUE),
(3, 2, 'White Maize', 'grains', 'Premium quality white maize, freshly harvested and dried', 450.00, 'kg', 5000.00, FALSE),
(3, 2, 'Fresh Spinach', 'vegetables', 'Farm-fresh spinach bunches, harvested daily', 300.00, 'bunch', 150.00, FALSE);

-- Sample Orders
INSERT INTO orders (buyer_id, farmer_id, product_id, quantity, unit_price, total_amount, delivery_address, delivery_phone, order_status, payment_status) VALUES
(2, 1, 1, 50.00, 1200.00, 60000.00, '23 Admiralty Way, Lekki, Lagos', '+2348012345602', 'delivered', 'paid'),
(4, 3, 3, 200.00, 450.00, 90000.00, '45 Gimbiya Street, Abuja', '+2348012345604', 'processing', 'paid');

-- Sample Expenses
INSERT INTO expenses (user_id, farm_id, expense_category, description, amount, expense_date, payment_method) VALUES
(1, 1, 'seeds', 'Tomato seedlings purchase', 25000.00, '2025-08-25', 'mobile_money'),
(1, 1, 'fertilizer', 'Organic compost - 500kg', 35000.00, '2025-09-10', 'cash'),
(3, 2, 'labor', 'Harvesting labor - 10 workers for 3 days', 45000.00, '2025-09-15', 'bank_transfer');

-- Sample Reviews
INSERT INTO reviews (order_id, reviewer_id, reviewed_user_id, product_id, rating, review_text) VALUES
(1, 2, 1, 1, 5, 'Excellent quality tomatoes! Very fresh and organic as advertised. Will definitely order again.');

-- Create Views for Common Queries

-- View: Farmer Dashboard Summary
CREATE VIEW farmer_dashboard AS
SELECT 
    u.user_id,
    u.full_name,
    COUNT(DISTINCT f.farm_id) as total_farms,
    COUNT(DISTINCT p.product_id) as active_products,
    COUNT(DISTINCT o.order_id) as total_orders,
    COALESCE(SUM(CASE WHEN o.payment_status = 'paid' THEN o.total_amount ELSE 0 END), 0) as total_revenue,
    COALESCE(SUM(e.amount), 0) as total_expenses
FROM users u
LEFT JOIN farms f ON u.user_id = f.user_id
LEFT JOIN products p ON u.user_id = p.user_id AND p.is_available = TRUE
LEFT JOIN orders o ON u.user_id = o.farmer_id
LEFT JOIN expenses e ON u.user_id = e.user_id
WHERE u.user_role = 'farmer'
GROUP BY u.user_id, u.full_name;

-- View: Product Listings with Farmer Info
CREATE VIEW marketplace_products AS
SELECT 
    p.product_id,
    p.product_name,
    p.category,
    p.description,
    p.price_per_unit,
    p.unit_type,
    p.available_quantity,
    p.is_organic,
    p.product_image,
    u.user_id as farmer_id,
    u.full_name as farmer_name,
    u.location as farmer_location,
    f.farm_name,
    COALESCE(AVG(r.rating), 0) as avg_rating,
    COUNT(r.review_id) as review_count
FROM products p
JOIN users u ON p.user_id = u.user_id
LEFT JOIN farms f ON p.farm_id = f.farm_id
LEFT JOIN reviews r ON p.product_id = r.product_id
WHERE p.is_available = TRUE
GROUP BY p.product_id, p.product_name, p.category, p.description, p.price_per_unit, 
         p.unit_type, p.available_quantity, p.is_organic, p.product_image, 
         u.user_id, u.full_name, u.location, f.farm_name;

-- Stored Procedure: Update Product Quantity After Order
DELIMITER //
CREATE PROCEDURE update_product_quantity(
    IN p_product_id INT,
    IN p_quantity DECIMAL(10,2)
)
BEGIN
    UPDATE products 
    SET available_quantity = available_quantity - p_quantity,
        is_available = CASE 
            WHEN (available_quantity - p_quantity) <= 0 THEN FALSE 
            ELSE TRUE 
        END
    WHERE product_id = p_product_id;
END //
DELIMITER ;

-- Trigger: Auto-calculate order total
DELIMITER //
CREATE TRIGGER calculate_order_total
BEFORE INSERT ON orders
FOR EACH ROW
BEGIN
    SET NEW.total_amount = NEW.quantity * NEW.unit_price;
END //
DELIMITER ;

-- Indexes for Performance Optimization
CREATE INDEX idx_orders_dates ON orders(order_date, delivery_date);
CREATE INDEX idx_products_price ON products(price_per_unit);
CREATE INDEX idx_reviews_rating ON reviews(rating);

SELECT 'Database schema created successfully!' as status;
