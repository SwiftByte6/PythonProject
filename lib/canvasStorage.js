import { supabase } from '@/lib/supabaseClient';

const BUCKET_NAME = 'canvas-assets';
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

export async function initializeCanvasBucket() {
  try {
    const { data: buckets } = await supabase.storage.listBuckets();
    const bucketExists = buckets?.some(b => b.name === BUCKET_NAME);
    
    if (!bucketExists) {
      await supabase.storage.createBucket(BUCKET_NAME, {
        public: true,
        fileSizeLimit: MAX_FILE_SIZE,
        allowedMimeTypes: ALLOWED_IMAGE_TYPES,
      });
    }
  } catch (error) {
    console.error('Error initializing bucket:', error);
  }
}

export async function uploadCanvasImage(file, userId) {
  if (!userId) throw new Error('User ID required');
  if (!file) throw new Error('File required');
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error('Invalid file type. Allowed: JPEG, PNG, WebP, GIF');
  }
  if (file.size > MAX_FILE_SIZE) {
    throw new Error(`File size exceeds ${MAX_FILE_SIZE / (1024 * 1024)}MB limit`);
  }

  const fileExtension = file.name.split('.').pop().toLowerCase();
  const sanitizedFileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExtension}`;
  const filePath = `${userId}/${sanitizedFileName}`;

  try {
    const { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
      });

    if (error) throw error;

    const { data: publicUrlData } = supabase.storage
      .from(BUCKET_NAME)
      .getPublicUrl(data.path);

    return {
      url: publicUrlData.publicUrl,
      path: data.path,
      size: file.size,
    };
  } catch (error) {
    console.error('Error uploading image:', error);
    throw new Error(`Upload failed: ${error.message}`);
  }
}

export async function deleteCanvasImage(imagePath) {
  if (!imagePath) return;
  try {
    const { error } = await supabase.storage
      .from(BUCKET_NAME)
      .remove([imagePath]);

    if (error) throw error;
  } catch (error) {
    console.error('Error deleting image:', error);
    throw new Error(`Delete failed: ${error.message}`);
  }
}

export async function deleteCanvasImageByUrl(publicUrl) {
  try {
    const path = getCanvasImagePath(publicUrl);
    if (path) {
      await deleteCanvasImage(path);
    }
  } catch (error) {
    console.error('Error deleting image by URL:', error);
  }
}

export function getCanvasImagePath(publicUrl) {
  if (!publicUrl) return null;
  try {
    const urlParts = publicUrl.split(`${BUCKET_NAME}/`);
    return urlParts[1] || null;
  } catch {
    return null;
  }
}

export async function validateCanvasImage(file) {
  const errors = [];

  if (!file) {
    errors.push('No file selected');
  }

  if (file && !ALLOWED_IMAGE_TYPES.includes(file.type)) {
    errors.push(`Invalid type: ${file.type}. Allowed: JPEG, PNG, WebP, GIF`);
  }

  if (file && file.size > MAX_FILE_SIZE) {
    errors.push(`File too large: ${(file.size / (1024 * 1024)).toFixed(2)}MB. Max: ${MAX_FILE_SIZE / (1024 * 1024)}MB`);
  }

  if (file && file.size === 0) {
    errors.push('File is empty');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

export async function compressImage(file, maxWidth = 1920, maxHeight = 1080) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width *= ratio;
          height *= ratio;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            const compressedFile = new File([blob], file.name, { type: 'image/webp' });
            resolve(compressedFile);
          },
          'image/webp',
          0.8
        );
      };
      img.onerror = () => reject(new Error('Failed to load image'));
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
  });
}

