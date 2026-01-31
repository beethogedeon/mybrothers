import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { Profile, UserStatus } from '../types/database';
import { useAuth } from './useAuth';

export function usePendingMembers(placeId: string | null) {
  return useQuery({
    queryKey: ['pending-members', placeId],
    queryFn: async () => {
      if (!placeId) return [];

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('gathering_place_id', placeId)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as Profile[];
    },
    enabled: !!placeId,
  });
}

export function usePlaceMembers(placeId: string | null, status?: UserStatus) {
  return useQuery({
    queryKey: ['place-members', placeId, status],
    queryFn: async () => {
      if (!placeId) return [];

      let query = supabase
        .from('profiles')
        .select('*')
        .eq('gathering_place_id', placeId)
        .order('last_name')
        .order('first_name');

      if (status) {
        query = query.eq('status', status);
      }

      const { data, error } = await query;

      if (error) throw error;
      return data as Profile[];
    },
    enabled: !!placeId,
  });
}

export function useUpdateMemberStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      memberId,
      status,
    }: {
      memberId: string;
      status: UserStatus;
    }) => {
      const { error } = await supabase
        .from('profiles')
        .update({ status })
        .eq('id', memberId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pending-members'] });
      queryClient.invalidateQueries({ queryKey: ['place-members'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useIsReferent() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['is-referent', user?.id],
    queryFn: async () => {
      if (!user) return { isReferent: false, places: [] };

      const { data, error } = await supabase
        .from('place_referents')
        .select(`
          gathering_place_id,
          gathering_places (
            id,
            name,
            country
          )
        `)
        .eq('profile_id', user.id);

      if (error) throw error;

      return {
        isReferent: data && data.length > 0,
        places: data?.map((d: any) => d.gathering_places) || [],
      };
    },
    enabled: !!user,
  });
}

export function useAllMembers(searchQuery?: string) {
  const { profile } = useAuth();

  return useQuery({
    queryKey: ['all-members', searchQuery],
    queryFn: async () => {
      let query = supabase
        .from('profiles')
        .select(`
          *,
          gathering_places (
            id,
            name,
            country
          )
        `)
        .eq('status', 'active')
        .order('last_name')
        .order('first_name');

      if (searchQuery && searchQuery.length > 0) {
        query = query.or(
          `first_name.ilike.%${searchQuery}%,last_name.ilike.%${searchQuery}%,profession.ilike.%${searchQuery}%`
        );
      }

      const { data, error } = await query;

      if (error) throw error;
      return data as (Profile & { gathering_places: any })[];
    },
    enabled: profile?.status === 'active',
  });
}
