import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '../lib/supabase';
import { useAuth } from './useAuth';

export function useAvatarUpload() {
  const { user, refreshProfile } = useAuth();
  const queryClient = useQueryClient();
  const [uploading, setUploading] = useState(false);

  const pickImage = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permissionResult.granted) {
      throw new Error('Permission d\'accès à la galerie refusée');
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (result.canceled) {
      return null;
    }

    return result.assets[0];
  };

  const uploadAvatar = async (imageUri: string): Promise<string> => {
    if (!user) throw new Error('Non authentifié');

    setUploading(true);

    try {
      const response = await fetch(imageUri);
      const blob = await response.blob();

      const fileExt = imageUri.split('.').pop()?.toLowerCase() || 'jpg';
      const fileName = `${user.id}-${Date.now()}.${fileExt}`;
      const filePath = `avatars/${fileName}`;

      // Upload to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, blob, {
          contentType: `image/${fileExt}`,
          upsert: true,
        });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      const avatarUrl = urlData.publicUrl;

      // Update profile with new avatar URL
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: avatarUrl })
        .eq('id', user.id);

      if (updateError) throw updateError;

      // Refresh profile data
      await refreshProfile();
      queryClient.invalidateQueries({ queryKey: ['all-members'] });

      return avatarUrl;
    } finally {
      setUploading(false);
    }
  };

  const removeAvatar = async () => {
    if (!user) throw new Error('Non authentifié');

    setUploading(true);

    try {
      // Update profile to remove avatar URL
      const { error } = await supabase
        .from('profiles')
        .update({ avatar_url: null })
        .eq('id', user.id);

      if (error) throw error;

      await refreshProfile();
      queryClient.invalidateQueries({ queryKey: ['all-members'] });
    } finally {
      setUploading(false);
    }
  };

  return {
    pickImage,
    uploadAvatar,
    removeAvatar,
    uploading,
  };
}
