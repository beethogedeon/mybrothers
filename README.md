# ARC - Annuaire & Rassemblement Chrétien

Application mobile React Native / Expo pour l'annuaire des chrétiens et la géolocalisation des lieux de rassemblement.

## Stack Technique

- **Frontend:** React Native + Expo SDK 54 + Expo Router
- **UI:** React Native Paper (Material Design 3)
- **Backend:** Supabase (PostgreSQL + Auth + PostGIS + Storage)
- **Maps:** react-native-maps + expo-location
- **Forms:** react-hook-form + zod
- **State:** TanStack Query (React Query)

## Prérequis

- Node.js >= 20.x
- npm ou yarn
- Expo CLI (`npm install -g expo-cli`)
- Compte Supabase avec extension PostGIS activée

## Installation

1. **Cloner le projet et installer les dépendances:**

```bash
cd arc-app
npm install
```

2. **Configurer les variables d'environnement:**

Copier `.env.local` et renseigner vos clés Supabase:

```bash
EXPO_PUBLIC_SUPABASE_URL=https://votre-projet.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=votre_anon_key
```

3. **Configurer la base de données Supabase:**

Exécuter les scripts SQL dans l'ordre dans l'éditeur SQL de Supabase:

```bash
supabase/migrations/001_initial_schema.sql     # Tables de base
supabase/migrations/002_sprint2_notifications_storage.sql  # Notifications
```

4. **Créer le bucket Storage pour les avatars:**

Dans Supabase Dashboard > Storage > New Bucket:
- Nom: `avatars`
- Public: **Oui**

5. **Configurer Google Maps (optionnel pour Android/iOS):**

Dans `app.json`, remplacer `YOUR_GOOGLE_MAPS_API_KEY` par votre clé API.

## Lancement

```bash
# Démarrer le serveur de développement
npx expo start

# Options
npx expo start --android  # Android
npx expo start --ios      # iOS (macOS uniquement)
```

## Structure du Projet

```
arc-app/
├── app/                      # Routes Expo Router
│   ├── (auth)/               # Écrans non-authentifiés
│   │   ├── login.tsx
│   │   ├── register.tsx
│   │   └── _layout.tsx
│   ├── (app)/                # Écrans authentifiés
│   │   ├── (tabs)/
│   │   │   ├── index.tsx     # Carte des lieux
│   │   │   ├── directory.tsx # Annuaire des membres
│   │   │   ├── notifications.tsx # Notifications
│   │   │   ├── manage.tsx    # Gestion membres (référents)
│   │   │   ├── profile.tsx   # Mon profil
│   │   │   └── _layout.tsx
│   │   ├── place/[id].tsx    # Détail lieu
│   │   ├── member/[id].tsx   # Détail membre
│   │   └── _layout.tsx
│   ├── _layout.tsx           # Root layout
│   └── index.tsx             # Redirection
├── src/
│   ├── components/           # Composants réutilisables
│   ├── lib/
│   │   └── supabase.ts       # Client Supabase
│   ├── hooks/
│   │   ├── useAuth.ts        # Hook authentification
│   │   ├── useGatheringPlaces.ts  # Hook lieux + géoloc
│   │   ├── useNotifications.ts    # Hook notifications
│   │   ├── useMembers.ts     # Hook membres + validation
│   │   └── useAvatar.ts      # Hook upload avatar
│   ├── types/
│   │   └── database.ts       # Types TypeScript
│   └── constants/
│       └── theme.ts          # Thème Material Design
└── supabase/
    └── migrations/           # Scripts SQL
```

## Fonctionnalités

### Sprint 1 - Base
- [x] Authentification (connexion/inscription)
- [x] Création automatique du profil utilisateur
- [x] Carte des lieux de rassemblement avec markers
- [x] Géolocalisation et recherche de lieux à proximité
- [x] Affichage détaillé d'un lieu avec horaires
- [x] Profil utilisateur avec statut de validation
- [x] Système de rôles (admin, référent, user)
- [x] RLS (Row Level Security) Supabase

### Sprint 2 - Notifications & Gestion
- [x] Système de notifications en temps réel
- [x] Notifications pour référents (nouveaux membres)
- [x] Notifications pour membres (validation/rejet)
- [x] Écran de gestion des membres pour référents
- [x] Validation/suspension des membres
- [x] Upload et gestion d'avatar
- [x] Modification du profil (téléphone, profession)

### Sprint 3 - Annuaire
- [x] Annuaire complet des membres actifs
- [x] Recherche par nom, profession
- [x] Tri par nom, lieu, profession
- [x] Fiche détaillée d'un membre
- [x] Actions rapides (appeler, envoyer email)

## Base de données

### Tables

- `profiles` - Profils utilisateurs
- `gathering_places` - Lieux de rassemblement
- `schedules` - Horaires des réunions
- `place_referents` - Liaison référents/lieux
- `notifications` - Notifications utilisateurs

### Fonctions

- `get_nearby_places(lat, lng, radius)` - Lieux dans un rayon
- `get_my_role()` - Rôle de l'utilisateur courant
- `get_my_status()` - Statut de l'utilisateur courant
- `is_referent_of_place(place_id)` - Vérifier si référent

### Storage Buckets

- `avatars` - Photos de profil (public)

## Rôles Utilisateurs

| Rôle | Permissions |
|------|------------|
| `user` | Voir les membres actifs, modifier son profil |
| `referent` | + Valider/suspendre les membres de son lieu |
| `admin` | Accès complet à toutes les données |

## Statuts Utilisateurs

| Statut | Description |
|--------|------------|
| `pending` | En attente de validation |
| `active` | Compte actif, accès complet |
| `suspended` | Compte suspendu |

## Licence

Privé - Tous droits réservés
