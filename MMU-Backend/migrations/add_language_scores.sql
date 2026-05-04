-- Add English and Azerbaijani language scores to users table
ALTER TABLE users 
ADD COLUMN englishScore DECIMAL(5,2) NULL AFTER mathScore,
ADD COLUMN azerbaijaniScore DECIMAL(5,2) NULL AFTER englishScore;

-- Update existing users with default scores if needed (optional)
-- UPDATE users SET englishScore = 0.00, azerbaijaniScore = 0.00 WHERE englishScore IS NULL;