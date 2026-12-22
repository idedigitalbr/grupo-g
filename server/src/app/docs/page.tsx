import { buildOpenApi } from '@/lib/openapi';
import { COLLECTIONS, COLLECTION_NAMES, type Rule } from '@/lib/collections';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Documentação da API · Grupo G+' };

type Operation = { operationId: string; summary: string; description?: string; tags?: string[] };
type Spec = { servers: { url: string }[]; paths: Record<string, Record<string, Operation | unknown[]>> };

const METHODS = ['get', 'post', 'put', 'patch', 'delete'];
const code: React.CSSProperties = { fontFamily: 'ui-monospace, Consolas, monospace', fontSize: 13, background: 'rgba(26,20,8,.08)', padding: '1px 5px', borderRadius: 4 };
const pre: React.CSSProperties = { ...code, display: 'block', padding: 12, overflowX: 'auto', whiteSpace: 'pre', borderRadius: 8 };
const th: React.CSSProperties = { textAlign: 'left', padding: '6px 8px', borderBottom: '2px solid #b8923a' };
const td: React.CSSProperties = { padding: '6px 8px', borderBottom: '1px solid rgba(26,20,8,.15)', verticalAlign: 'top' };

const who = (rules: Rule[] | 'public'): string => {
  if (rules === 'public') return 'todos';
  if (!rules.length) return 'só administração';
  return `${rules.map((r) => `${r.roles.map((x) => x.toLowerCase()).join('/')} (${r.scope === 'any' ? 'tudo' : r.scope === 'own' ? 'os seus' : r.scope === 'store' ? 'da sua loja' : 'seus e da loja'})`).join(', ')} + administração`;
};

export default function Docs() {
  const spec = buildOpenApi() as unknown as Spec;
  const base = spec.servers[0].url;
  const ops = Object.entries(spec.paths).flatMap(([path, item]) =>
    METHODS.filter((m) => item[m]).map((m) => ({ path, method: m.toUpperCase(), op: item[m] as Operation })),
  );
  return (
    <>
      <h1>API do Grupo G+</h1>
      <p>
        Versão 1 · base <span style={code}>{base}</span> · <a href="/api/v1/openapi.json">openapi.json</a> (OpenAPI 3.1, para ChatGPT Actions, CLI e MCP)
      </p>

      <h2>Como entrar</h2>
      <p>Crie uma chave de acesso no site (ela mostra o valor só uma vez) e envie em todo pedido:</p>
      <span style={pre}>{`curl ${base}/me \\\n  -H "Authorization: Bearer gplus_SUA_CHAVE" \\\n  -H "X-Gplus-Via: cli"`}</span>
      <p>
        A chave tem o perfil de quem a criou (cliente, arquiteto, lojista, parceiro, colaborador ou administração) e, se quiser, escopos menores, como <span style={code}>projects:read</span>.
        Sem chave, só as coleções públicas podem ser lidas.
      </p>

      <h2>Listas e &quot;Ver mais&quot;</h2>
      <p>
        <span style={code}>GET /&#123;coleção&#125;?limit=18&amp;after=&amp;q=</span> devolve <span style={code}>{'{ items, total, nextCursor, pageSize }'}</span>. São 18 itens por vez (máximo 100). Para carregar mais,
        repita o pedido com <span style={code}>after=nextCursor</span> até <span style={code}>nextCursor</span> vir <span style={code}>null</span>. Outros parâmetros viram filtro de igualdade (<span style={code}>?store=bontempo</span>).
      </p>

      <h2>Erros</h2>
      <p>
        Sempre <span style={code}>{'{ "error": { "code", "message" } }'}</span>. Códigos comuns: <span style={code}>nao_autenticado</span> (401), <span style={code}>sem_permissao</span> (403), <span style={code}>nao_encontrado</span> (404),{' '}
        <span style={code}>ja_existe</span> (409), <span style={code}>limite_excedido</span> (429).
      </p>

      <h2>Endpoints</h2>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead><tr><th style={th}>Método e caminho</th><th style={th}>O que faz</th></tr></thead>
        <tbody>
          {ops.map(({ path, method, op }) => (
            <tr key={op.operationId}>
              <td style={td}><span style={code}>{method} {path}</span></td>
              <td style={td}>{op.summary}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>Coleções e quem pode o quê</h2>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead><tr><th style={th}>Coleção</th><th style={th}>Ler</th><th style={th}>Criar</th><th style={th}>Editar</th><th style={th}>Apagar</th></tr></thead>
        <tbody>
          {COLLECTION_NAMES.map((name) => {
            const def = COLLECTIONS[name];
            return (
              <tr key={name}>
                <td style={td}><span style={code}>{name}</span><br />{def.label}</td>
                <td style={td}>{who(def.read)}</td>
                <td style={td}>{who(def.create)}</td>
                <td style={td}>{who(def.update)}</td>
                <td style={td}>{who(def.delete)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  );
}
