import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { GatheringPlace, Schedule } from '../types/database';

export function useGatheringPlaces() {
  return useQuery({
    queryKey: ['gathering-places'],
    queryFn: async () => {
      // Use RPC to get places with parsed coordinates
      const { data, error } = await supabase.rpc('get_places_with_coordinates');

      if (error) {
        // Fallback to regular select if RPC doesn't exist
        console.warn('RPC not available, using fallback:', error.message);
        const { data: fallbackData, error: fallbackError } = await supabase
          .from('gathering_places')
          .select('*')
          .order('name');

        if (fallbackError) throw fallbackError;
        return fallbackData as GatheringPlace[];
      }

      return data as GatheringPlace[];
    },
  });
}

export function useGatheringPlace(id: string) {
  return useQuery({
    queryKey: ['gathering-place', id],
    queryFn: async () => {
      // Use RPC to get place with parsed coordinates
      const { data, error } = await supabase.rpc('get_place_by_id', { place_id: id });

      if (error) {
        // Fallback to regular select if RPC doesn't exist
        console.warn('RPC not available, using fallback:', error.message);
        const { data: fallbackData, error: fallbackError } = await supabase
          .from('gathering_places')
          .select('*')
          .eq('id', id)
          .single();

        if (fallbackError) throw fallbackError;
        return fallbackData as GatheringPlace;
      }

      // RPC returns an array, get first element
      return (Array.isArray(data) ? data[0] : data) as GatheringPlace;
    },
    enabled: !!id,
  });
}

export function usePlaceSchedules(placeId: string) {
  return useQuery({
    queryKey: ['schedules', placeId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('schedules')
        .select('*')
        .eq('gathering_place_id', placeId)
        .order('day_of_week')
        .order('start_time');

      if (error) throw error;
      return data as Schedule[];
    },
    enabled: !!placeId,
  });
}

export function useNearbyPlaces(
  latitude: number | null,
  longitude: number | null,
  radiusMeters: number = 10000
) {
  return useQuery({
    queryKey: ['nearby-places', latitude, longitude, radiusMeters],
    queryFn: async () => {
      if (!latitude || !longitude) return [];

      const { data, error } = await supabase.rpc('get_nearby_places', {
        user_lat: latitude,
        user_lng: longitude,
        radius_meters: radiusMeters,
      });

      if (error) throw error;
      return data as GatheringPlace[];
    },
    enabled: latitude !== null && longitude !== null,
  });
}

export function getActivityLabel(type: string): string {
  const labels: Record<string, string> = {
    culte: 'Culte',
    etude_biblique: 'Étude biblique',
    priere: 'Prière',
  };
  return labels[type] || type;
}

export function getDayLabel(day: number): string {
  const days = [
    'Dimanche',
    'Lundi',
    'Mardi',
    'Mercredi',
    'Jeudi',
    'Vendredi',
    'Samedi',
  ];
  return days[day] || '';
}

export function formatTime(time: string): string {
  return time.substring(0, 5);
}
