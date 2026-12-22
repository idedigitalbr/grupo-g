import { buildOpenApi, permissionMatrix } from '@/lib/openapi';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Documentação da API · Grupo G+' };

const ROLES = ['CLIENTE', 'ARQUITETO', 'LOJISTA', 'PARCEIRO', 'COLABORADOR', 'ADMIN'] as const;
const cell = { padding: '4px 8px', borderBottom: '1px solid #d8c7a6', fontSize: 13, verticalAlign: 'top' } as const;

export default function Docs() {
  const spec = buildOpenApi();
  const matrix = permissionMatrix();
  const endpoints = Object.entries(spec.paths).flatMap(([path, item]) =>
    Object.entries(item as Record<string, { summary?: string }>)
      .filter(([m]) => ['get', 'post', 'put', 'patch', 'delete'].includes(m))
      .map(([method, op]) => ({ method: method.toUpperCase(), path, summary: op.summary ?? '' })),
  );
  return (
    <>
      <h1>API do Grupo G+</h1>
      <p>{spec.info.description}</p>
      <p>
        Especificação OpenAPI 3.1: <a href="/api/v1/openapi.json">/api/v1/openapi.json</a>. Chave de acesso: <code>Authorization: Bearer gplus_...</code>. Guia para ChatGPT, Codex e Claude: <code>docs/IA-E-API.md</code>.
      </p>
      <h2>Endpoints</h2>
      <table style={{ borderCollapse: 'collapse', width: '100%' }}>
        <tbody>
          {endpoints.map((e) => (
            <tr key={e.method + e.path}>
              <td style={{ ...cell, fontWeight: 700, whiteSpace: 'nowrap' }}>{e.method}</td>
              <td style={cell}><code>{e.path}</code></td>
              <td style={cell}>{e.summary}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2>Quem pode o quê, por coleção</h2>
      <p>Leitura (L), criação (C), edição (E) e exclusão (X). A administração pode tudo. “próprios” = registros do próprio usuário; “loja” = da loja do lojista.</p>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ borderCollapse: 'collapse', minWidth: 720 }}>
          <thead>
            <tr>
              <th style={{ ...cell, textAlign: 'left' }}>Coleção</th>
              {ROLES.filter((r) => r !== 'ADMIN').map((r) => <th key={r} style={{ ...cell, textAlign: 'left' }}>{r}</th>)}
            </tr>
          </thead>
          <tbody>
            {matrix.map((c) => (
              <tr key={c.name}>
                <td style={cell}><code>{c.name}</code><br />{c.label}{c.public ? ' (leitura pública)' : ''}</td>
                {ROLES.filter((r) => r !== 'ADMIN').map((r) => (
                  <td key={r} style={cell}>
                    {([['L', c.read], ['C', c.create], ['E', c.update], ['X', c.delete]] as const)
                      .filter(([, m]) => m[r])
                      .map(([k, m]) => `${k}: ${m[r].replace('só os próprios', 'próprios').replace('só da própria loja', 'loja').replace('próprios ou da loja', 'próprios/loja')}`)
                      .join(' · ') || '—'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
