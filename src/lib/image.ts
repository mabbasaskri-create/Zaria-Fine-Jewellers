function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('We could not read that image. Please try another file.'));
    image.src = src;
  });
}

export interface CompressedImage {
  blob: Blob;
  dataUrl: string;
  fileName: string;
}

export async function compressImage(
  file: File,
  maxDimension = 1200,
  quality = 0.84,
): Promise<CompressedImage> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a JPG, PNG or WebP image.');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('That image is larger than 15 MB. Please choose a smaller file.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await loadImage(objectUrl);
    const scale = Math.min(1, maxDimension / Math.max(image.width, image.height));
    const width = Math.max(1, Math.round(image.width * scale));
    const height = Math.max(1, Math.round(image.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Your browser could not process this image.');

    ctx.fillStyle = '#f6f1e7';
    ctx.fillRect(0, 0, width, height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, 0, 0, width, height);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => (result ? resolve(result) : reject(new Error('Image compression failed.'))),
        'image/jpeg',
        quality,
      );
    });
    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    const baseName = file.name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9-_]+/g, '-').slice(0, 50) || 'product';
    return { blob, dataUrl, fileName: `${baseName}.jpg` };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
