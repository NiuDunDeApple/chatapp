import { supabase } from '@/app/database/supabase';

const BUCKET_NAME = 'generated-images';

export interface UploadImageResult {
  success: boolean;
  url?: string;
  error?: string;
}

export class StorageService {
  async uploadImage(
    buffer: Buffer,
    fileName: string,
    mimeType: string = 'image/png'
  ): Promise<UploadImageResult> {
    try {
      const timestampedPath = `${Date.now()}-${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(timestampedPath, buffer, {
          contentType: mimeType,
          upsert: false,
        });

      if (uploadError) {
        console.error('[StorageService] Upload failed:', uploadError);
        return {
          success: false,
          error: `Upload failed: ${uploadError.message}`,
        };
      }

      const { data: urlData } = supabase.storage
        .from(BUCKET_NAME)
        .getPublicUrl(timestampedPath);

      return {
        success: true,
        url: urlData.publicUrl,
      };
    } catch (error) {
      console.error('[StorageService] Unexpected error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }
}

export const storageService = new StorageService();
