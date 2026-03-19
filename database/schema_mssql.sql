-- ============================================================
-- POS System - Database Schema
-- Microsoft SQL Server 2019+
-- ============================================================

-- Create database
IF DB_ID('pos_system') IS NOT NULL
BEGIN
    ALTER DATABASE pos_system SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
    DROP DATABASE pos_system;
END
GO

CREATE DATABASE pos_system COLLATE Latin1_General_100_CI_AS_SC_UTF8;
GO

USE pos_system;
GO

-- ============================================================
-- 1. ROLES
-- ============================================================
CREATE TABLE roles (
    id          INT IDENTITY(1,1) PRIMARY KEY,
    name        NVARCHAR(50)  NOT NULL UNIQUE,
    created_at  DATETIME2     NOT NULL DEFAULT GETDATE()
);
GO

-- ============================================================
-- 2. USERS
-- ============================================================
CREATE TABLE users (
    id          INT IDENTITY(1,1) PRIMARY KEY,
    username    NVARCHAR(50)  NOT NULL UNIQUE,
    password    NVARCHAR(255) NOT NULL,
    full_name   NVARCHAR(100) NOT NULL,
    email       NVARCHAR(100) UNIQUE,
    role_id     INT           NOT NULL,
    status      BIT           NOT NULL DEFAULT 1,
    created_at  DATETIME2     NOT NULL DEFAULT GETDATE(),
    updated_at  DATETIME2     NOT NULL DEFAULT GETDATE(),
    CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles (id)
        ON UPDATE CASCADE ON DELETE NO ACTION
);
GO

-- Trigger to update updated_at on users
CREATE TRIGGER trg_users_updated_at
ON users AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE users
    SET updated_at = GETDATE()
    FROM users u
    INNER JOIN inserted i ON u.id = i.id;
END
GO

-- ============================================================
-- 3. CATEGORIES
-- ============================================================
CREATE TABLE categories (
    id          INT IDENTITY(1,1) PRIMARY KEY,
    name        NVARCHAR(100) NOT NULL UNIQUE,
    description NVARCHAR(MAX),
    status      BIT           NOT NULL DEFAULT 1,
    created_at  DATETIME2     NOT NULL DEFAULT GETDATE()
);
GO

-- ============================================================
-- 4. SUPPLIERS
-- ============================================================
CREATE TABLE suppliers (
    id           INT IDENTITY(1,1) PRIMARY KEY,
    name         NVARCHAR(100) NOT NULL,
    contact_name NVARCHAR(100),
    phone        NVARCHAR(20),
    email        NVARCHAR(100),
    address      NVARCHAR(MAX),
    created_at   DATETIME2     NOT NULL DEFAULT GETDATE(),
    updated_at   DATETIME2     NOT NULL DEFAULT GETDATE()
);
GO

CREATE TRIGGER trg_suppliers_updated_at
ON suppliers AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE suppliers
    SET updated_at = GETDATE()
    FROM suppliers s
    INNER JOIN inserted i ON s.id = i.id;
END
GO

-- ============================================================
-- 5. PRODUCTS
-- ============================================================
CREATE TABLE products (
    id              INT IDENTITY(1,1) PRIMARY KEY,
    name            NVARCHAR(150) NOT NULL,
    description     NVARCHAR(MAX),
    category_id     INT,
    purchase_price  DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    sale_price      DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    tax_rate        DECIMAL(5,2)  NOT NULL DEFAULT 0.00,
    stock           INT           NOT NULL DEFAULT 0,
    stock_min       INT           NOT NULL DEFAULT 0,
    barcode         NVARCHAR(100) UNIQUE,
    supplier_id     INT,
    status          BIT           NOT NULL DEFAULT 1,
    created_at      DATETIME2     NOT NULL DEFAULT GETDATE(),
    updated_at      DATETIME2     NOT NULL DEFAULT GETDATE(),
    CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories (id)
        ON UPDATE CASCADE ON DELETE SET NULL,
    CONSTRAINT fk_products_supplier FOREIGN KEY (supplier_id) REFERENCES suppliers (id)
        ON UPDATE NO ACTION ON DELETE SET NULL
);
GO

CREATE TRIGGER trg_products_updated_at
ON products AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE products
    SET updated_at = GETDATE()
    FROM products p
    INNER JOIN inserted i ON p.id = i.id;
END
GO

-- ============================================================
-- 6. PRODUCT IMAGES
-- ============================================================
CREATE TABLE product_images (
    id          INT IDENTITY(1,1) PRIMARY KEY,
    product_id  INT           NOT NULL,
    image_url   NVARCHAR(500) NOT NULL,
    is_primary  BIT           NOT NULL DEFAULT 0,
    created_at  DATETIME2     NOT NULL DEFAULT GETDATE(),
    CONSTRAINT fk_product_images_product FOREIGN KEY (product_id) REFERENCES products (id)
        ON UPDATE CASCADE ON DELETE CASCADE
);
GO

-- ============================================================
-- 7. CUSTOMERS
-- ============================================================
CREATE TABLE customers (
    id              INT IDENTITY(1,1) PRIMARY KEY,
    name            NVARCHAR(100) NOT NULL,
    document_number NVARCHAR(20)  UNIQUE,
    phone           NVARCHAR(20),
    email           NVARCHAR(100),
    address         NVARCHAR(MAX),
    created_at      DATETIME2     NOT NULL DEFAULT GETDATE(),
    updated_at      DATETIME2     NOT NULL DEFAULT GETDATE()
);
GO

CREATE TRIGGER trg_customers_updated_at
ON customers AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE customers
    SET updated_at = GETDATE()
    FROM customers c
    INNER JOIN inserted i ON c.id = i.id;
END
GO

-- ============================================================
-- 8. PURCHASES
-- ============================================================
CREATE TABLE purchases (
    id          INT IDENTITY(1,1) PRIMARY KEY,
    supplier_id INT,
    user_id     INT           NOT NULL,
    total       DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    notes       NVARCHAR(MAX),
    created_at  DATETIME2     NOT NULL DEFAULT GETDATE(),
    CONSTRAINT fk_purchases_supplier FOREIGN KEY (supplier_id) REFERENCES suppliers (id)
        ON UPDATE NO ACTION ON DELETE SET NULL,
    CONSTRAINT fk_purchases_user FOREIGN KEY (user_id) REFERENCES users (id)
        ON UPDATE NO ACTION ON DELETE NO ACTION
);
GO

-- ============================================================
-- 9. PURCHASE DETAILS
-- ============================================================
CREATE TABLE purchase_details (
    id          INT IDENTITY(1,1) PRIMARY KEY,
    purchase_id INT           NOT NULL,
    product_id  INT           NOT NULL,
    quantity    INT           NOT NULL,
    unit_price  DECIMAL(10,2) NOT NULL,
    subtotal    DECIMAL(10,2) NOT NULL,
    CONSTRAINT fk_purchase_details_purchase FOREIGN KEY (purchase_id) REFERENCES purchases (id)
        ON UPDATE NO ACTION ON DELETE CASCADE,
    CONSTRAINT fk_purchase_details_product FOREIGN KEY (product_id) REFERENCES products (id)
        ON UPDATE NO ACTION ON DELETE NO ACTION
);
GO

-- ============================================================
-- 10. SALES
-- ============================================================
CREATE TABLE sales (
    id              INT IDENTITY(1,1) PRIMARY KEY,
    invoice_number  NVARCHAR(20),
    customer_id     INT,
    user_id         INT           NOT NULL,
    total           DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    tax             DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    discount        DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    payment_method  NVARCHAR(20)  NOT NULL DEFAULT 'cash',
    cash_received   DECIMAL(10,2) DEFAULT NULL,
    status          NVARCHAR(20)  NOT NULL DEFAULT 'completed',
    notes           NVARCHAR(MAX),
    created_at      DATETIME2     NOT NULL DEFAULT GETDATE(),
    CONSTRAINT fk_sales_customer FOREIGN KEY (customer_id) REFERENCES customers (id)
        ON UPDATE NO ACTION ON DELETE SET NULL,
    CONSTRAINT fk_sales_user FOREIGN KEY (user_id) REFERENCES users (id)
        ON UPDATE NO ACTION ON DELETE NO ACTION,
    CONSTRAINT chk_sales_payment_method CHECK (payment_method IN ('cash','card','transfer')),
    CONSTRAINT chk_sales_status CHECK (status IN ('completed','cancelled'))
);
GO

-- ============================================================
-- 11. SALE DETAILS
-- ============================================================
CREATE TABLE sale_details (
    id          INT IDENTITY(1,1) PRIMARY KEY,
    sale_id     INT           NOT NULL,
    product_id  INT           NOT NULL,
    quantity    INT           NOT NULL,
    unit_price  DECIMAL(10,2) NOT NULL,
    subtotal    DECIMAL(10,2) NOT NULL,
    CONSTRAINT fk_sale_details_sale FOREIGN KEY (sale_id) REFERENCES sales (id)
        ON UPDATE NO ACTION ON DELETE CASCADE,
    CONSTRAINT fk_sale_details_product FOREIGN KEY (product_id) REFERENCES products (id)
        ON UPDATE NO ACTION ON DELETE NO ACTION
);
GO

-- ============================================================
-- 12. INVENTORY MOVEMENTS
-- ============================================================
CREATE TABLE inventory_movements (
    id              INT IDENTITY(1,1) PRIMARY KEY,
    product_id      INT          NOT NULL,
    type            NVARCHAR(20) NOT NULL,
    quantity        INT          NOT NULL,
    reference_type  NVARCHAR(50),
    reference_id    INT,
    notes           NVARCHAR(MAX),
    created_at      DATETIME2    NOT NULL DEFAULT GETDATE(),
    CONSTRAINT fk_inventory_movements_product FOREIGN KEY (product_id) REFERENCES products (id)
        ON UPDATE CASCADE ON DELETE NO ACTION,
    CONSTRAINT chk_inventory_type CHECK (type IN ('entry','exit','adjustment'))
);
GO

-- ============================================================
-- 13. CASH REGISTERS
-- ============================================================
CREATE TABLE cash_registers (
    id              INT IDENTITY(1,1) PRIMARY KEY,
    user_id         INT           NOT NULL,
    opening_amount  DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    closing_amount  DECIMAL(10,2) DEFAULT NULL,
    status          NVARCHAR(10)  NOT NULL DEFAULT 'open',
    opened_at       DATETIME2     NOT NULL DEFAULT GETDATE(),
    closed_at       DATETIME2     NULL DEFAULT NULL,
    CONSTRAINT fk_cash_registers_user FOREIGN KEY (user_id) REFERENCES users (id)
        ON UPDATE CASCADE ON DELETE NO ACTION,
    CONSTRAINT chk_cash_register_status CHECK (status IN ('open','closed'))
);
GO

-- ============================================================
-- 14. CASH MOVEMENTS
-- ============================================================
CREATE TABLE cash_movements (
    id               INT IDENTITY(1,1) PRIMARY KEY,
    cash_register_id INT           NOT NULL,
    type             NVARCHAR(20)  NOT NULL,
    amount           DECIMAL(10,2) NOT NULL,
    description      NVARCHAR(MAX),
    reference_type   NVARCHAR(50),
    reference_id     INT,
    created_at       DATETIME2     NOT NULL DEFAULT GETDATE(),
    CONSTRAINT fk_cash_movements_register FOREIGN KEY (cash_register_id) REFERENCES cash_registers (id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT chk_cash_movement_type CHECK (type IN ('income','expense','sale'))
);
GO

-- ============================================================
-- SEED DATA
-- ============================================================

-- Default roles
INSERT INTO roles (name) VALUES
    ('administrador'),
    ('cajero'),
    ('vendedor');
GO

-- Default admin user
-- Password: admin123  (bcrypt hash)
INSERT INTO users (username, password, full_name, email, role_id, status) VALUES
    ('admin', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Administrador', 'admin@pos-system.com', 1, 1);
GO
