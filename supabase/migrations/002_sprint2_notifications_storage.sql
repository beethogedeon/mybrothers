-- =====================================================
-- ARC - Sprint 2 : Notifications & Storage
-- =====================================================

-- Table des notifications
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('new_member', 'member_validated', 'member_rejected', 'general')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  data JSONB DEFAULT '{}',
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index pour les performances
CREATE INDEX idx_notifications_recipient ON notifications(recipient_id);
CREATE INDEX idx_notifications_read ON notifications(recipient_id, read);
CREATE INDEX idx_notifications_created ON notifications(created_at DESC);

-- Activer RLS
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Policies pour notifications
CREATE POLICY "Users can view own notifications"
ON notifications FOR SELECT
USING (recipient_id = auth.uid());

CREATE POLICY "Users can update own notifications"
ON notifications FOR UPDATE
USING (recipient_id = auth.uid());

CREATE POLICY "System can insert notifications"
ON notifications FOR INSERT
WITH CHECK (true);

CREATE POLICY "Users can delete own notifications"
ON notifications FOR DELETE
USING (recipient_id = auth.uid());

-- Fonction pour notifier les référents d'un nouveau membre
CREATE OR REPLACE FUNCTION notify_referents_new_member()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  referent RECORD;
  place_name TEXT;
BEGIN
  -- Seulement si le nouveau membre a un lieu de rassemblement
  IF NEW.gathering_place_id IS NOT NULL THEN
    -- Récupérer le nom du lieu
    SELECT name INTO place_name
    FROM gathering_places
    WHERE id = NEW.gathering_place_id;

    -- Notifier tous les référents de ce lieu
    FOR referent IN
      SELECT pr.profile_id
      FROM place_referents pr
      WHERE pr.gathering_place_id = NEW.gathering_place_id
    LOOP
      INSERT INTO notifications (recipient_id, type, title, message, data)
      VALUES (
        referent.profile_id,
        'new_member',
        'Nouveau membre en attente',
        NEW.first_name || ' ' || NEW.last_name || ' souhaite rejoindre ' || place_name,
        jsonb_build_object(
          'member_id', NEW.id,
          'member_name', NEW.first_name || ' ' || NEW.last_name,
          'place_id', NEW.gathering_place_id,
          'place_name', place_name
        )
      );
    END LOOP;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger pour notifier après création de profil
CREATE TRIGGER on_new_member_notify_referents
  AFTER INSERT ON profiles
  FOR EACH ROW
  WHEN (NEW.status = 'pending' AND NEW.gathering_place_id IS NOT NULL)
  EXECUTE FUNCTION notify_referents_new_member();

-- Fonction pour notifier le membre de sa validation
CREATE OR REPLACE FUNCTION notify_member_status_change()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Si le status change de 'pending' à 'active'
  IF OLD.status = 'pending' AND NEW.status = 'active' THEN
    INSERT INTO notifications (recipient_id, type, title, message)
    VALUES (
      NEW.id,
      'member_validated',
      'Compte validé',
      'Votre compte a été validé. Bienvenue dans la communauté !'
    );
  -- Si le status change à 'suspended'
  ELSIF NEW.status = 'suspended' AND OLD.status != 'suspended' THEN
    INSERT INTO notifications (recipient_id, type, title, message)
    VALUES (
      NEW.id,
      'member_rejected',
      'Compte suspendu',
      'Votre compte a été suspendu. Contactez un référent pour plus d''informations.'
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger pour notifier le membre
CREATE TRIGGER on_member_status_change
  AFTER UPDATE OF status ON profiles
  FOR EACH ROW
  WHEN (OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION notify_member_status_change();

-- Fonction pour compter les notifications non lues
CREATE OR REPLACE FUNCTION get_unread_notifications_count(user_id UUID)
RETURNS INTEGER
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COUNT(*)::INTEGER FROM notifications
  WHERE recipient_id = user_id AND read = FALSE
$$;

-- Fonction pour marquer toutes les notifications comme lues
CREATE OR REPLACE FUNCTION mark_all_notifications_read(user_id UUID)
RETURNS VOID
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE notifications SET read = TRUE
  WHERE recipient_id = user_id AND read = FALSE
$$;
