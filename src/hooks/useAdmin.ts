import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { GatheringPlace, Profile, Schedule, PlaceReferent, UserRole, UserStatus } from '../types/database';
import { useAuth } from './useAuth';

// ==================== PLACES ====================

export function useAdminPlaces() {
  return useQuery({
    queryKey: ['admin-places'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('gathering_places')
        .select('*')
        .order('name');

      if (error) throw error;
      return data as GatheringPlace[];
    },
  });
}

export function useCreatePlace() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (place: {
      name: string;
      country: string;
      country_code?: string;
      region?: string;
      region_code?: string;
      city?: string;
      address?: string;
      latitude?: number;
      longitude?: number;
      contact_numbers?: string[];
    }) => {
      const insertData: any = {
        name: place.name,
        country: place.country,
        country_code: place.country_code || null,
        region: place.region || null,
        region_code: place.region_code || null,
        city: place.city || null,
        address: place.address || null,
        contact_numbers: place.contact_numbers || [],
      };

      // Add location if coordinates provided
      if (place.latitude && place.longitude) {
        insertData.location = `POINT(${place.longitude} ${place.latitude})`;
      }

      const { data, error } = await supabase
        .from('gathering_places')
        .insert(insertData)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-places'] });
      queryClient.invalidateQueries({ queryKey: ['gathering-places'] });
    },
  });
}

export function useUpdatePlace() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      ...place
    }: {
      id: string;
      name?: string;
      country?: string;
      country_code?: string;
      region?: string;
      region_code?: string;
      city?: string;
      address?: string;
      latitude?: number;
      longitude?: number;
      contact_numbers?: string[];
    }) => {
      const updateData: any = {};

      if (place.name !== undefined) updateData.name = place.name;
      if (place.country !== undefined) updateData.country = place.country;
      if (place.country_code !== undefined) updateData.country_code = place.country_code;
      if (place.region !== undefined) updateData.region = place.region;
      if (place.region_code !== undefined) updateData.region_code = place.region_code;
      if (place.city !== undefined) updateData.city = place.city;
      if (place.address !== undefined) updateData.address = place.address;
      if (place.contact_numbers !== undefined) updateData.contact_numbers = place.contact_numbers;

      if (place.latitude !== undefined && place.longitude !== undefined) {
        updateData.location = `POINT(${place.longitude} ${place.latitude})`;
      }

      const { data, error } = await supabase
        .from('gathering_places')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-places'] });
      queryClient.invalidateQueries({ queryKey: ['gathering-places'] });
      queryClient.invalidateQueries({ queryKey: ['gathering-place'] });
    },
  });
}

export function useDeletePlace() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (placeId: string) => {
      const { error } = await supabase
        .from('gathering_places')
        .delete()
        .eq('id', placeId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-places'] });
      queryClient.invalidateQueries({ queryKey: ['gathering-places'] });
    },
  });
}

// ==================== SCHEDULES ====================

export function useAdminSchedules(placeId: string) {
  return useQuery({
    queryKey: ['admin-schedules', placeId],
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

export function useCreateSchedule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (schedule: {
      gathering_place_id: string;
      day_of_week: number;
      start_time: string;
      end_time?: string;
      activity_type: 'culte' | 'etude_biblique' | 'priere';
    }) => {
      const { data, error } = await supabase
        .from('schedules')
        .insert(schedule)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin-schedules', variables.gathering_place_id] });
      queryClient.invalidateQueries({ queryKey: ['schedules'] });
    },
  });
}

export function useUpdateSchedule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      gathering_place_id,
      ...schedule
    }: {
      id: string;
      gathering_place_id: string;
      day_of_week?: number;
      start_time?: string;
      end_time?: string;
      activity_type?: 'culte' | 'etude_biblique' | 'priere';
    }) => {
      const { data, error } = await supabase
        .from('schedules')
        .update(schedule)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return { data, gathering_place_id };
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['admin-schedules', result.gathering_place_id] });
      queryClient.invalidateQueries({ queryKey: ['schedules'] });
    },
  });
}

export function useDeleteSchedule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, gathering_place_id }: { id: string; gathering_place_id: string }) => {
      const { error } = await supabase
        .from('schedules')
        .delete()
        .eq('id', id);

      if (error) throw error;
      return { gathering_place_id };
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['admin-schedules', result.gathering_place_id] });
      queryClient.invalidateQueries({ queryKey: ['schedules'] });
    },
  });
}

// ==================== REFERENTS ====================

export function usePlaceReferents(placeId: string) {
  return useQuery({
    queryKey: ['place-referents', placeId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('place_referents')
        .select(`
          *,
          profiles (
            id,
            first_name,
            last_name,
            email,
            avatar_url
          )
        `)
        .eq('gathering_place_id', placeId);

      if (error) throw error;
      return data as (PlaceReferent & { profiles: Profile })[];
    },
    enabled: !!placeId,
  });
}

export function useAddReferent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      profile_id,
      gathering_place_id,
    }: {
      profile_id: string;
      gathering_place_id: string;
    }) => {
      // First, update the user's role to referent
      const { error: roleError } = await supabase
        .from('profiles')
        .update({ role: 'referent' })
        .eq('id', profile_id);

      if (roleError) throw roleError;

      // Then add to place_referents
      const { data, error } = await supabase
        .from('place_referents')
        .insert({ profile_id, gathering_place_id })
        .select()
        .single();

      if (error) throw error;
      return { data, gathering_place_id };
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['place-referents', result.gathering_place_id] });
      queryClient.invalidateQueries({ queryKey: ['all-users'] });
    },
  });
}

export function useRemoveReferent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      referent_id,
      profile_id,
      gathering_place_id,
    }: {
      referent_id: string;
      profile_id: string;
      gathering_place_id: string;
    }) => {
      // Remove from place_referents
      const { error } = await supabase
        .from('place_referents')
        .delete()
        .eq('id', referent_id);

      if (error) throw error;

      // Check if user is still referent of other places
      const { data: otherPlaces } = await supabase
        .from('place_referents')
        .select('id')
        .eq('profile_id', profile_id);

      // If no other places, demote to user
      if (!otherPlaces || otherPlaces.length === 0) {
        await supabase
          .from('profiles')
          .update({ role: 'user' })
          .eq('id', profile_id);
      }

      return { gathering_place_id };
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['place-referents', result.gathering_place_id] });
      queryClient.invalidateQueries({ queryKey: ['all-users'] });
    },
  });
}

// ==================== USERS ====================

export function useAllUsers(searchQuery?: string) {
  return useQuery({
    queryKey: ['all-users', searchQuery],
    queryFn: async () => {
      let query = supabase
        .from('profiles')
        .select(`
          *,
          gathering_places (
            id,
            name
          )
        `)
        .order('created_at', { ascending: false });

      if (searchQuery && searchQuery.length > 0) {
        query = query.or(
          `first_name.ilike.%${searchQuery}%,last_name.ilike.%${searchQuery}%,email.ilike.%${searchQuery}%`
        );
      }

      const { data, error } = await query;

      if (error) throw error;
      return data as (Profile & { gathering_places: { id: string; name: string } | null })[];
    },
  });
}

export function useUpdateUserRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      role,
    }: {
      userId: string;
      role: UserRole;
    }) => {
      const { error } = await supabase
        .from('profiles')
        .update({ role })
        .eq('id', userId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-users'] });
    },
  });
}

export function useUpdateUserStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      status,
    }: {
      userId: string;
      status: UserStatus;
    }) => {
      const { error } = await supabase
        .from('profiles')
        .update({ status })
        .eq('id', userId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-users'] });
      queryClient.invalidateQueries({ queryKey: ['pending-members'] });
    },
  });
}

// ==================== STATS ====================

export function useAdminStats() {
  return useQuery({
    queryKey: ['admin-stats'],
    queryFn: async () => {
      const [
        { count: totalUsers },
        { count: pendingUsers },
        { count: activeUsers },
        { count: totalPlaces },
        { count: totalReferents },
      ] = await Promise.all([
        supabase.from('profiles').select('*', { count: 'exact', head: true }),
        supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
        supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('status', 'active'),
        supabase.from('gathering_places').select('*', { count: 'exact', head: true }),
        supabase.from('place_referents').select('*', { count: 'exact', head: true }),
      ]);

      return {
        totalUsers: totalUsers || 0,
        pendingUsers: pendingUsers || 0,
        activeUsers: activeUsers || 0,
        totalPlaces: totalPlaces || 0,
        totalReferents: totalReferents || 0,
      };
    },
  });
}
