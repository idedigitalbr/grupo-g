import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSession } from '@/api/session';
import { prepareImage } from './prepareImage';

const PNG_BYTES = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const SMALL_DATA_URL = 'data:image/webp;base64,UklGRg==';

let calls: Array<{ url: string; init?: RequestInit }>;

beforeEach(() => {
  calls = [];
  /* jsdom não desenha: simula o que o navegador faz para reduzir a imagem */
  vi.stubGlobal('createImageBitmap', vi.fn(async () => ({ width: 2000, height: 1000, close: () => undefined })));
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ fillRect: () => undefined, drawImage: () => undefined, fillStyle: '' } as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(SMALL_DATA_URL);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  useSession.setState({ status: 'demo', user: null });
});

const file = () => new File([PNG_BYTES], 'logo.png', { type: 'image/png' });

describe('prepareImage', () => {
  it('sem API (demonstração) devolve a própria imagem, sem rede', async () => {
    vi.stubEnv('VITE_API_URL', '');
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    expect(await prepareImage(file(), 'logo')).toBe(SMALL_DATA_URL);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('com API e pessoa logada envia ao servidor e devolve o endereço público', async () => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:3105');
    useSession.setState({ status: 'authenticated', user: { id: 'u1' } as never });
    vi.stubGlobal('fetch', vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, init });
      if (url.startsWith('data:')) return new Response(new Blob([PNG_BYTES], { type: 'image/webp' }));
      return new Response(JSON.stringify({ id: 'abc', url: 'http://localhost:3105/api/v1/files/abc' }), { status: 201, headers: { 'Content-Type': 'application/json' } });
    }));
    expect(await prepareImage(file(), 'logo')).toBe('http://localhost:3105/api/v1/files/abc');
    const upload = calls.find((call) => call.url.endsWith('/api/v1/files'));
    expect(upload?.init?.method).toBe('POST');
    expect(upload?.init?.credentials).toBe('include');
  });

  it('se o servidor recusar, mostra a mensagem em vez de gravar a imagem no navegador', async () => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:3105');
    useSession.setState({ status: 'authenticated', user: { id: 'u1' } as never });
    vi.stubGlobal('fetch', vi.fn(async (input: string | URL | Request) => {
      if (String(input).startsWith('data:')) return new Response(new Blob([PNG_BYTES], { type: 'image/webp' }));
      return new Response(JSON.stringify({ error: { code: 'imagem_grande', message: 'A imagem é grande demais.' } }), { status: 413, headers: { 'Content-Type': 'application/json' } });
    }));
    await expect(prepareImage(file(), 'logo')).rejects.toThrow('A imagem é grande demais.');
  });

  it('se a API estiver fora do ar, avisa para tentar de novo', async () => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:3105');
    useSession.setState({ status: 'authenticated', user: { id: 'u1' } as never });
    vi.stubGlobal('fetch', vi.fn(async (input: string | URL | Request) => {
      if (String(input).startsWith('data:')) return new Response(new Blob([PNG_BYTES], { type: 'image/webp' }));
      throw new TypeError('rede caiu');
    }));
    await expect(prepareImage(file(), 'logo')).rejects.toThrow(/tente de novo/i);
  });
});
