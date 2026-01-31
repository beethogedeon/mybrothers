-- Add new location-related columns to gathering_places
-- This allows for better organization by country, region, and city

-- Add country_code column (ISO 3166-1 alpha-2)
ALTER TABLE gathering_places
ADD COLUMN IF NOT EXISTS country_code TEXT;

-- Add region column (state/department/province name)
ALTER TABLE gathering_places
ADD COLUMN IF NOT EXISTS region TEXT;

-- Add region_code column (ISO 3166-2 subdivision code)
ALTER TABLE gathering_places
ADD COLUMN IF NOT EXISTS region_code TEXT;

-- Add city column
ALTER TABLE gathering_places
ADD COLUMN IF NOT EXISTS city TEXT;

-- Create index on country_code for faster queries
CREATE INDEX IF NOT EXISTS idx_gathering_places_country_code
ON gathering_places(country_code);

-- Create index on region for faster queries
CREATE INDEX IF NOT EXISTS idx_gathering_places_region
ON gathering_places(region);

-- Create composite index for country + region filtering
CREATE INDEX IF NOT EXISTS idx_gathering_places_country_region
ON gathering_places(country_code, region_code);

-- Comment on new columns
COMMENT ON COLUMN gathering_places.country_code IS 'ISO 3166-1 alpha-2 country code (e.g., FR, US, CM)';
COMMENT ON COLUMN gathering_places.region IS 'State, department, or province name';
COMMENT ON COLUMN gathering_places.region_code IS 'ISO 3166-2 subdivision code';
COMMENT ON COLUMN gathering_places.city IS 'City or town name';
