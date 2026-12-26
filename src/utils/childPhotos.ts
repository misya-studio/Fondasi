const PHOTO_STORAGE_PREFIX = 'hitungceria_child_photo_v1_';

function storageKey(childKey: string): string {
  return `${PHOTO_STORAGE_PREFIX}${childKey || 'guest'}`;
}

export function getChildPhoto(childKey: string): string | null {
  try {
    return localStorage.getItem(storageKey(childKey));
  } catch {
    return null;
  }
}

export function removeChildPhoto(childKey: string): void {
  try {
    localStorage.removeItem(storageKey(childKey));
  } catch {
    // ignore storage errors
  }
}

/**
 * Center-crops and compresses a user-selected image into a compact 320x320 JPEG data URL
 * stored strictly on the user's own device (localStorage) for privacy and fast PNG export.
 */
export async function saveChildPhotoFromFile(childKey: string, file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Pilih file gambar (JPG, PNG, atau WebP).');
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('Ukuran file terlalu besar. Pilih foto di bawah 12 MB.');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Gagal membaca file foto.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('File foto tidak dapat diproses.'));
    el.src = rawDataUrl;
  });

  const size = 320;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Browser tidak mendukung pemrosesan foto.');

  const srcSize = Math.min(img.width, img.height);
  const sx = (img.width - srcSize) / 2;
  const sy = (img.height - srcSize) / 2;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(img, sx, sy, srcSize, srcSize, 0, 0, size, size);

  const compressed = canvas.toDataURL('image/jpeg', 0.84);
  try {
    localStorage.setItem(storageKey(childKey), compressed);
  } catch {
    throw new Error('Penyimpanan perangkat penuh. Hapus sebagian data browser lalu coba lagi.');
  }
  return compressed;
}
