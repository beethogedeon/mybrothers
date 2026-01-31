-- Functions to get places with parsed coordinates
-- This converts the PostGIS geography type to latitude/longitude

-- Get all places with coordinates
CREATE OR REPLACE FUNCTION get_places_with_coordinates()
RETURNS TABLE (
  id UUID,
  name TEXT,
  country TEXT,
  country_code TEXT,
  region TEXT,
  region_code TEXT,
  city TEXT,
  address TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  contact_numbers TEXT[],
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    gp.id,
    gp.name,
    gp.country,
    gp.country_code,
    gp.region,
    gp.region_code,
    gp.city,
    gp.address,
    ST_Y(gp.location::geometry) as latitude,
    ST_X(gp.location::geometry) as longitude,
    gp.contact_numbers,
    gp.created_at,
    gp.updated_at
  FROM gathering_places gp
  ORDER BY gp.name;
END;
$$ LANGUAGE plpgsql STABLE;

-- Also update get_nearby_places to return coordinates properly
CREATE OR REPLACE FUNCTION get_nearby_places(
  user_lat DOUBLE PRECISION,
  user_lng DOUBLE PRECISION,
  radius_meters INT DEFAULT 10000
)
RETURNS TABLE (
  id UUID,
  name TEXT,
  country TEXT,
  country_code TEXT,
  region TEXT,
  region_code TEXT,
  city TEXT,
  address TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  contact_numbers TEXT[],
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  distance_meters DOUBLE PRECISION
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    gp.id,
    gp.name,
    gp.country,
    gp.country_code,
    gp.region,
    gp.region_code,
    gp.city,
    gp.address,
    ST_Y(gp.location::geometry) as latitude,
    ST_X(gp.location::geometry) as longitude,
    gp.contact_numbers,
    gp.created_at,
    gp.updated_at,
    ST_Distance(
      gp.location,
      ST_SetSRID(ST_MakePoint(user_lng, user_lat), 4326)::geography
    ) as distance_meters
  FROM gathering_places gp
  WHERE gp.location IS NOT NULL
    AND ST_DWithin(
      gp.location,
      ST_SetSRID(ST_MakePoint(user_lng, user_lat), 4326)::geography,
      radius_meters
    )
  ORDER BY distance_meters;
END;
$$ LANGUAGE plpgsql STABLE;

-- Get a single place by ID with coordinates
CREATE OR REPLACE FUNCTION get_place_by_id(place_id UUID)
RETURNS TABLE (
  id UUID,
  name TEXT,
  country TEXT,
  country_code TEXT,
  region TEXT,
  region_code TEXT,
  city TEXT,
  address TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  contact_numbers TEXT[],
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    gp.id,
    gp.name,
    gp.country,
    gp.country_code,
    gp.region,
    gp.region_code,
    gp.city,
    gp.address,
    ST_Y(gp.location::geometry) as latitude,
    ST_X(gp.location::geometry) as longitude,
    gp.contact_numbers,
    gp.created_at,
    gp.updated_at
  FROM gathering_places gp
  WHERE gp.id = place_id;
END;
$$ LANGUAGE plpgsql STABLE;
