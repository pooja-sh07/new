-- PIPMS Database Schema (PostgreSQL)

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Users / Pharmacists (RBAC)
CREATE TABLE IF NOT EXISTS users (
    user_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    username VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL CHECK (role IN ('ADMIN', 'PHARMACIST', 'CLERK')),
    status VARCHAR(20) DEFAULT 'ACTIVE',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Drugs (Master Data)
CREATE TABLE IF NOT EXISTS drugs (
    drug_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sku VARCHAR(100) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    generic_name VARCHAR(255),
    form VARCHAR(100), -- e.g., Tablet, Syrup, Injection
    strength VARCHAR(100), -- e.g., 500mg
    reorder_level INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Optimize lookups for low-stock evaluations
CREATE INDEX idx_drugs_reorder_level ON drugs(reorder_level);

-- 3. Inventory Batches
CREATE TABLE IF NOT EXISTS inventory_batches (
    batch_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    drug_id UUID NOT NULL REFERENCES drugs(drug_id) ON DELETE CASCADE,
    batch_number VARCHAR(100) NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity >= 0),
    expiry_date DATE NOT NULL,
    purchase_price DECIMAL(10, 2) NOT NULL,
    selling_price DECIMAL(10, 2) NOT NULL,
    received_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_batch_drug UNIQUE (drug_id, batch_number)
);

-- Optimize for FEFO (First-Expired, First-Out) and Expiry evaluation engine
CREATE INDEX idx_inventory_expiry ON inventory_batches(expiry_date);
CREATE INDEX idx_inventory_drug_expiry ON inventory_batches(drug_id, expiry_date);

-- 4. Doctors
CREATE TABLE IF NOT EXISTS doctors (
    doctor_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    license_number VARCHAR(100) UNIQUE NOT NULL,
    npi VARCHAR(100) UNIQUE,
    status VARCHAR(50) DEFAULT 'VERIFIED',
    restrictive_flags BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. Prescriptions
CREATE TABLE IF NOT EXISTS prescriptions (
    prescription_uuid UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    doctor_id UUID NOT NULL REFERENCES doctors(doctor_id),
    patient_name VARCHAR(255) NOT NULL,
    patient_dob DATE NOT NULL,
    issue_date DATE NOT NULL,
    status VARCHAR(50) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'FILLED', 'CANCELLED')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 6. Prescription Items (Junction)
CREATE TABLE IF NOT EXISTS prescription_items (
    prescription_item_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    prescription_uuid UUID NOT NULL REFERENCES prescriptions(prescription_uuid) ON DELETE CASCADE,
    drug_id UUID NOT NULL REFERENCES drugs(drug_id),
    prescribed_quantity INTEGER NOT NULL,
    dosage_instructions TEXT NOT NULL,
    dispensed_quantity INTEGER DEFAULT 0
);

-- 7. Sales Receipts
CREATE TABLE IF NOT EXISTS sales_receipts (
    receipt_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(user_id),
    prescription_uuid UUID REFERENCES prescriptions(prescription_uuid), -- Nullable for OTC sales
    total_amount DECIMAL(10, 2) NOT NULL,
    tax_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    copay_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    payment_method VARCHAR(50) NOT NULL,
    transaction_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 8. Sales Items
CREATE TABLE IF NOT EXISTS sales_items (
    sale_item_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    receipt_id UUID NOT NULL REFERENCES sales_receipts(receipt_id) ON DELETE CASCADE,
    drug_id UUID NOT NULL REFERENCES drugs(drug_id),
    batch_id UUID NOT NULL REFERENCES inventory_batches(batch_id),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price DECIMAL(10, 2) NOT NULL,
    subtotal DECIMAL(10, 2) NOT NULL
);

-- Index for analytics and sales lookups
CREATE INDEX idx_sales_date ON sales_receipts(transaction_date);

-- 9. Projects
CREATE TABLE IF NOT EXISTS projects (
    project_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    owner_id UUID REFERENCES users(user_id) ON DELETE SET NULL,
    status VARCHAR(50) DEFAULT 'PLANNING' CHECK (status IN ('PLANNING', 'ACTIVE', 'COMPLETED', 'ON_HOLD', 'CANCELLED')),
    start_date DATE,
    end_date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Optimize project lookups by owner and status
CREATE INDEX idx_projects_owner ON projects(owner_id);
CREATE INDEX idx_projects_status ON projects(status);
