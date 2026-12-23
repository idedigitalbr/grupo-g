/*
 * Prepara a foto escolhida para ir ao servidor: reduz o tamanho e devolve um endereço de imagem (data URL).
 * É o ÚNICO lugar que decide como a imagem sai do navegador. Quando o envio de arquivos para o servidor existir,
 * basta trocar o corpo de `prepareImage` por um upload que devolva o endereço público da imagem; quem chama não muda.
 */
export type ImageKind = 'logo' | 'photo';

const LIMITS: Record<ImageKind, { side: number; bytes: number }> = {
  logo: { side: 480, bytes: 110_000 },
  photo: { side: 1400, bytes: 140_000 },
};
const ACCEPTED = /^image\/(png|jpe?g|webp)$/;
export const IMAGE_ACCEPT = 'image/png,image/jpeg,image/webp';
const MAX_FILE_BYTES = 15 * 1024 * 1024;

export class ImageError extends Error {}

async function load(file: File): Promise<{ source: CanvasImageSource; width: number; height: number; release: () => void }> {
  if (typeof createImageBitmap === 'function') {
    const bitmap = await createImageBitmap(file);
    return { source: bitmap, width: bitmap.width, height: bitmap.height, release: () => bitmap.close() };
  }
  const url = URL.createObjectURL(file);
  const img = new Image();
  await new Promise<void>((resolve, reject) => { img.onload = () => resolve(); img.onerror = () => reject(new ImageError('Não foi possível abrir a imagem.')); img.src = url; });
  return { source: img, width: img.naturalWidth, height: img.naturalHeight, release: () => URL.revokeObjectURL(url) };
}

function encode(canvas: HTMLCanvasElement, quality: number): string {
  const webp = canvas.toDataURL('image/webp', quality);
  return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', quality);
}

export async function prepareImage(file: File, kind: ImageKind): Promise<string> {
  if (!ACCEPTED.test(file.type)) throw new ImageError('Use uma imagem PNG, JPG ou WebP.');
  if (file.size > MAX_FILE_BYTES) throw new ImageError('A imagem é grande demais (máximo 15 MB).');
  const { side, bytes } = LIMITS[kind];
  const image = await load(file);
  try {
    let scale = Math.min(1, side / Math.max(image.width, image.height));
    for (let attempt = 0; attempt < 6; attempt += 1) {
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const context = canvas.getContext('2d');
      if (!context) throw new ImageError('Seu navegador não conseguiu preparar a imagem.');
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image.source, 0, 0, canvas.width, canvas.height);
      const out = encode(canvas, attempt < 2 ? 0.86 : 0.72);
      if (out.length <= bytes) return out;
      scale *= 0.8;
    }
    throw new ImageError('Não foi possível reduzir a imagem. Escolha uma menor.');
  } finally {
    image.release();
  }
}
