-- =====================================================
-- ARC - Annuaire & Rassemblement Chrétien
-- Script SQL Initial - Sprint 1
-- =====================================================

-- 2.1 Extensions
CREATE EXTENSION IF NOT EXISTS postgis;

-- 2.2 Enums
CREATE TYPE user_role AS ENUM ('admin', 'referent', 'user');
CREATE TYPE user_status AS ENUM ('pending', 'active', 'suspended');
CREATE TYPE activity_type AS ENUM ('culte', 'etude_biblique', 'priere');

-- 2.3 Table gathering_places
CREATE TABLE gathering_places (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  country TEXT NOT NULL,
  address TEXT,
  location GEOGRAPHY(POINT, 4326),
  contact_numbers TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2.4 Table profiles
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  profession TEXT,
  avatar_url TEXT,
  gathering_place_id UUID REFERENCES gathering_places(id),
  role user_role DEFAULT 'user',
  status user_status DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2.5 Table schedules
CREATE TABLE schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gathering_place_id UUID NOT NULL REFERENCES gathering_places(id) ON DELETE CASCADE,
  day_of_week INT CHECK (day_of_week BETWEEN 0 AND 6),
  start_time TIME NOT NULL,
  end_time TIME,
  activity_type activity_type NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2.6 Table de liaison Référents
CREATE TABLE place_referents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  gathering_place_id UUID NOT NULL REFERENCES gathering_places(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(profile_id, gathering_place_id)
);

-- Index pour les performances
CREATE INDEX idx_profiles_gathering_place ON profiles(gathering_place_id);
CREATE INDEX idx_profiles_status ON profiles(status);
CREATE INDEX idx_schedules_gathering_place ON schedules(gathering_place_id);
CREATE INDEX idx_place_referents_profile ON place_referents(profile_id);
CREATE INDEX idx_place_referents_place ON place_referents(gathering_place_id);
CREATE INDEX idx_gathering_places_location ON gathering_places USING GIST(location);

-- 2.7 Fonction PostGIS - Lieux à proximité
CREATE OR REPLACE FUNCTION get_nearby_places(
  user_lat DOUBLE PRECISION,
  user_lng DOUBLE PRECISION,
  radius_meters INT DEFAULT 10000
)
RETURNS SETOF gathering_places AS $$
  SELECT *
  FROM gathering_places
  WHERE ST_DWithin(
    location,
    ST_SetSRID(ST_MakePoint(user_lng, user_lat), 4326)::geography,
    radius_meters
  )
  ORDER BY location <-> ST_SetSRID(ST_MakePoint(user_lng, user_lat), 4326)::geography;
$$ LANGUAGE sql STABLE;

-- 2.8 Trigger création profil auto
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, email, first_name, last_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'first_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'last_name', '')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Trigger pour updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER gathering_places_updated_at
  BEFORE UPDATE ON gathering_places
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =====================================================
-- 2.9 RLS Policies
-- =====================================================

-- Activer RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE gathering_places ENABLE ROW LEVEL SECURITY;
ALTER TABLE schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE place_referents ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- PROFILES Policies
-- =====================================================

-- Lecture: profils actifs visibles par tous les utilisateurs actifs
CREATE POLICY "Active profiles visible to active users"
ON profiles FOR SELECT
USING (
  status = 'active'
  OR id = auth.uid()
  OR EXISTS (
    SELECT 1 FROM profiles p
    WHERE p.id = auth.uid() AND p.role = 'admin'
  )
  OR EXISTS (
    SELECT 1 FROM place_referents pr
    JOIN profiles p ON p.id = auth.uid()
    WHERE pr.profile_id = p.id
    AND pr.gathering_place_id = profiles.gathering_place_id
  )
);

-- Modification: seulement son propre profil
CREATE POLICY "Users can update own profile"
ON profiles FOR UPDATE
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

-- Référent peut valider (status) les membres de son lieu
CREATE POLICY "Referents can validate members"
ON profiles FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM place_referents pr
    WHERE pr.profile_id = auth.uid()
    AND pr.gathering_place_id = profiles.gathering_place_id
  )
);

-- Admin tous droits sur profiles
CREATE POLICY "Admin full access profiles"
ON profiles FOR ALL
USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- =====================================================
-- GATHERING PLACES Policies
-- =====================================================

CREATE POLICY "Everyone can view places"
ON gathering_places FOR SELECT
USING (true);

CREATE POLICY "Admin can manage places"
ON gathering_places FOR ALL
USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- =====================================================
-- SCHEDULES Policies
-- =====================================================

CREATE POLICY "Everyone can view schedules"
ON schedules FOR SELECT
USING (true);

CREATE POLICY "Referents can manage schedules of their place"
ON schedules FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM place_referents pr
    WHERE pr.profile_id = auth.uid()
    AND pr.gathering_place_id = schedules.gathering_place_id
  )
);

CREATE POLICY "Admin can manage all schedules"
ON schedules FOR ALL
USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- =====================================================
-- PLACE_REFERENTS Policies
-- =====================================================

CREATE POLICY "Everyone can view referents"
ON place_referents FOR SELECT
USING (true);

CREATE POLICY "Admin can manage referents"
ON place_referents FOR ALL
USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- =====================================================
-- Données de test (optionnel)
-- =====================================================

-- Insérer quelques lieux de rassemblement pour les tests
INSERT INTO gathering_places (name, country, address, location, contact_numbers)
VALUES
  ('Assemblée de Paris 15', 'France', '123 Rue de la Convention, 75015 Paris',
   ST_SetSRID(ST_MakePoint(2.2885, 48.8405), 4326)::geography,
   ARRAY['+33 1 23 45 67 89']),
  ('Assemblée de Lyon', 'France', '45 Avenue Jean Jaurès, 69007 Lyon',
   ST_SetSRID(ST_MakePoint(4.8400, 48.8566), 4326)::geography,
   ARRAY['+33 4 56 78 90 12']),
  ('Assemblée de Montréal', 'Canada', '1234 Rue Sainte-Catherine, Montréal, QC',
   ST_SetSRID(ST_MakePoint(-73.5673, 45.5017), 4326)::geography,
   ARRAY['+1 514 123 4567']);

-- Insérer des horaires de test
INSERT INTO schedules (gathering_place_id, day_of_week, start_time, end_time, activity_type)
SELECT id, 0, '10:00'::TIME, '12:00'::TIME, 'culte'::activity_type FROM gathering_places WHERE name = 'Assemblée de Paris 15'
UNION ALL
SELECT id, 3, '19:30'::TIME, '21:00'::TIME, 'etude_biblique'::activity_type FROM gathering_places WHERE name = 'Assemblée de Paris 15'
UNION ALL
SELECT id, 5, '19:00'::TIME, '20:30'::TIME, 'priere'::activity_type FROM gathering_places WHERE name = 'Assemblée de Paris 15';
