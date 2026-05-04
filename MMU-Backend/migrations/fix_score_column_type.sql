-- Fix score column type to support decimal values
-- Change from DECIMAL(10,0) to DECIMAL(5,2) to match other score columns

ALTER TABLE users MODIFY COLUMN score DECIMAL(5,2) NULL;