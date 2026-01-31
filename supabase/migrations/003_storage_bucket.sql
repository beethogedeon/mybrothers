-- =====================================================
-- ARC - Storage Bucket pour les Avatars
-- À exécuter dans le SQL Editor de Supabase
-- =====================================================

-- Note: La création du bucket doit être faite via le dashboard Supabase
-- Storage > New Bucket > Nom: "avatars" > Public: OUI

-- Policies pour le bucket avatars (à créer via Dashboard > Storage > Policies)
-- Ou exécuter ces commandes après avoir créé le bucket manuellement:

-- Policy: Permettre la lecture publique
INSERT INTO storage.policies (name, bucket_id, operation, definition)
VALUES (
  'Public read access',
  'avatars',
  'SELECT',
  'true'
) ON CONFLICT DO NOTHING;

-- Policy: Utilisateurs authentifiés peuvent upload
INSERT INTO storage.policies (name, bucket_id, operation, definition)
VALUES (
  'Authenticated users can upload',
  'avatars',
  'INSERT',
  'auth.role() = ''authenticated'''
) ON CONFLICT DO NOTHING;

-- Policy: Utilisateurs peuvent modifier/supprimer leurs propres fichiers
INSERT INTO storage.policies (name, bucket_id, operation, definition)
VALUES (
  'Users can update own files',
  'avatars',
  'UPDATE',
  'auth.uid()::text = (storage.foldername(name))[1]'
) ON CONFLICT DO NOTHING;

INSERT INTO storage.policies (name, bucket_id, operation, definition)
VALUES (
  'Users can delete own files',
  'avatars',
  'DELETE',
  'auth.uid()::text = (storage.foldername(name))[1]'
) ON CONFLICT DO NOTHING;
