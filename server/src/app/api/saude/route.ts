export const dynamic = 'force-dynamic';

export function GET() {
  return Response.json({ ok: true, servico: 'grupo-g-server', hora: new Date().toISOString() });
}
