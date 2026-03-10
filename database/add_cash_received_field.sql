-- Add cash_received field to sales table
ALTER TABLE sales ADD COLUMN cash_received DECIMAL(10,2) DEFAULT NULL AFTER payment_method;
