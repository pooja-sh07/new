# Pharmacy Inventory & Prescription Management System (PIPMS) Implementation Plan

This document outlines the systematic plan to build the production-ready PIPMS.

## 1. Database Layer (PostgreSQL)
`db/schema.sql`
- DDL scripts for `users`, `drugs`, `inventory_batches`, `doctors`, `prescriptions`, `prescription_items`, `sales_receipts`, and `sales_items`.
- Indexes optimized for `expiry_date` and `reorder_level` lookups.
- Foreign key constraints for relational integrity.

## 2. Backend Layer (Node.js/Express)
`backend/controllers/orderController.js`
- Contains transaction-safe order processing logic.
- Implements FEFO (First-Expired, First-Out) stock decrementing.
- Ensures atomic `BEGIN`, `COMMIT`, and `ROLLBACK` for financial and inventory safety.

`backend/controllers/analyticsController.js`
- Expiry and reorder evaluation logic.
- Aggregation endpoints using PostgreSQL `DATE_TRUNC` for 12-month consumption volume and revenue tracking.

`backend/routes/api.js`
- Express router setup to bind the controllers to RESTful API endpoints.

## 3. Frontend Layer - Hooks (React)
`frontend/hooks/useBarcodeScanner.js`
- Custom global listener hook for HID Barcode Scanners.
- Implements buffer array and debounce timer (~30-50ms) to capture rapid keystrokes.
- Triggers `onScanSuccess` callback upon valid read.

## 4. Frontend Layer - Views (React)
`frontend/components/Checkout.jsx`
- Dynamic Order Form using `React Hook Form` (`useForm`, `useFieldArray`).
- Uncontrolled inputs for performance.
- Real-time subtotal, tax, and co-pay calculations.
- Schema validation for quantities, dates, and references.

`frontend/components/Dashboard.jsx`
- Recharts visualizations:
  - `<AreaChart>` for monthly consumption trends.
  - `<BarChart>` for stock vs reorder thresholds.
  - Stacked KPI/Bar charts for 30/60/90 day expiry risk matrix.
