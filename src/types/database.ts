export type UserRole = 'admin' | 'referent' | 'user';
export type UserStatus = 'pending' | 'active' | 'suspended';
export type ActivityType = 'culte' | 'etude_biblique' | 'priere';

export interface GatheringPlace {
  id: string;
  name: string;
  country: string;
  country_code: string | null;
  region: string | null;
  region_code: string | null;
  city: string | null;
  address: string | null;
  // Location can be in different formats depending on how it's fetched
  location?: {
    type?: 'Point';
    coordinates: [number, number]; // [longitude, latitude]
  } | string | null;
  // These are returned by RPC functions that parse the geography
  latitude: number | null;
  longitude: number | null;
  contact_numbers: string[];
  created_at: string;
  updated_at: string;
  // Optional: returned by get_nearby_places
  distance_meters?: number;
}

export interface Profile {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  profession: string | null;
  avatar_url: string | null;
  gathering_place_id: string | null;
  role: UserRole;
  status: UserStatus;
  created_at: string;
  updated_at: string;
}

export interface Schedule {
  id: string;
  gathering_place_id: string;
  day_of_week: number; // 0 = Sunday, 6 = Saturday
  start_time: string;
  end_time: string | null;
  activity_type: ActivityType;
  created_at: string;
}

export interface PlaceReferent {
  id: string;
  profile_id: string;
  gathering_place_id: string;
  created_at: string;
}

export type NotificationType = 'new_member' | 'member_validated' | 'member_rejected' | 'general';

export interface Notification {
  id: string;
  recipient_id: string;
  type: NotificationType;
  title: string;
  message: string;
  data: Record<string, any>;
  read: boolean;
  created_at: string;
}

export interface Database {
  public: {
    Tables: {
      gathering_places: {
        Row: GatheringPlace;
        Insert: Omit<GatheringPlace, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<GatheringPlace, 'id' | 'created_at' | 'updated_at'>>;
      };
      profiles: {
        Row: Profile;
        Insert: Omit<Profile, 'created_at' | 'updated_at'>;
        Update: Partial<Omit<Profile, 'id' | 'created_at' | 'updated_at'>>;
      };
      schedules: {
        Row: Schedule;
        Insert: Omit<Schedule, 'id' | 'created_at'>;
        Update: Partial<Omit<Schedule, 'id' | 'created_at'>>;
      };
      place_referents: {
        Row: PlaceReferent;
        Insert: Omit<PlaceReferent, 'id' | 'created_at'>;
        Update: Partial<Omit<PlaceReferent, 'id' | 'created_at'>>;
      };
    };
    Functions: {
      get_nearby_places: {
        Args: {
          user_lat: number;
          user_lng: number;
          radius_meters?: number;
        };
        Returns: GatheringPlace[];
      };
    };
  };
}
