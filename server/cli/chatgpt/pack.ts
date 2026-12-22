/*
 * Pacote para o ChatGPT (GPT personalizado com "Actions"): esquema OpenAPI + instruções + passo a passo.
 * `gplus actions` grava tudo numa pasta. O esquema vem de duas fontes:
 *   - genérico (este arquivo): cobre todas as coleções com um só conjunto de rotas;
 *   - o do servidor (`--live`, /api/v1/openapi.json da fase 5), ajustado para o ChatGPT por `adaptForChatGpt`.
 * O ChatGPT só enxerga endereços públicos com https. Em localhost, só com um túnel (veja LEIA-ME gerado).
 */

type Json = Record<string, unknown>;

const errorSchema = {
  type: 'object',
  properties: { error: { type: 'object', properties: { code: { type: 'string' }, message: { type: 'string' } }, required: ['code', 'message'] } },
  required: ['error'],
};

const collectionParam = { name: 'collection', in: 'path', required: true, description: 'Nome da coleção (projects, proposals, leads, products...). Veja listCollections.', schema: { type: 'string' } };
const idParam = { name: 'id', in: 'path', required: true, description: 'Id do registro.', schema: { type: 'string' } };
const record = { type: 'object', additionalProperties: true, description: 'Registro: campos livres da coleção, mais id.' };
const ok = (description: string, schema: Json = record) => ({ description, content: { 'application/json': { schema } } });
const errors = {
  '401': { description: 'Sem chave de acesso ou chave inválida.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
  '403': { description: 'O perfil desta chave não pode fazer isto.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
  '404': { description: 'Coleção ou registro não encontrado.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
};
const body = { required: true, content: { 'application/json': { schema: record } } };

/** Esquema OpenAPI 3.1 genérico, com no máximo 300 caracteres por descrição (limite do ChatGPT). */
export function genericSpec(serverUrl: string): Json {
  return {
    openapi: '3.1.0',
    info: { title: 'Grupo G+ (plataforma de arquitetos e lojas)', version: '1.0.0', description: 'Lê e altera os dados da plataforma Grupo G+ com o perfil da chave de acesso usada.' },
    servers: [{ url: serverUrl.replace(/\/+$/, '') }],
    security: [{ bearerAuth: [] }],
    paths: {
      '/api/v1/me': { get: { operationId: 'whoAmI', summary: 'Quem sou eu', description: 'Mostra o nome, o perfil e o que ele pode fazer em cada coleção. Chame primeiro.', 'x-openai-isConsequential': false, responses: { '200': ok('Perfil e permissões', { type: 'object', additionalProperties: true }), ...errors } } },
      '/api/v1/collections': { get: { operationId: 'listCollections', summary: 'Coleções disponíveis', description: 'Lista as coleções que este perfil pode ler e se pode criar, editar ou apagar.', 'x-openai-isConsequential': false, responses: { '200': ok('Coleções', { type: 'object', properties: { items: { type: 'array', items: { type: 'object', additionalProperties: true } } } }), ...errors } } },
      '/api/v1/{collection}': {
        parameters: [collectionParam],
        get: {
          operationId: 'listRecords',
          summary: 'Listar registros',
          description: 'Lista 18 registros por vez. Para ver mais, repita com after igual ao nextCursor da resposta. q busca texto em qualquer campo.',
          'x-openai-isConsequential': false,
          parameters: [
            { name: 'q', in: 'query', required: false, description: 'Texto a procurar.', schema: { type: 'string' } },
            { name: 'limit', in: 'query', required: false, description: 'Quantos trazer (1 a 100, padrão 18).', schema: { type: 'integer', minimum: 1, maximum: 100 } },
            { name: 'after', in: 'query', required: false, description: 'nextCursor da página anterior.', schema: { type: 'integer', minimum: 0 } },
          ],
          responses: {
            '200': ok('Página de registros', { type: 'object', properties: { items: { type: 'array', items: record }, total: { type: 'integer' }, nextCursor: { type: ['integer', 'null'] }, pageSize: { type: 'integer' } } }),
            ...errors,
          },
        },
        post: { operationId: 'createRecord', summary: 'Criar registro', description: 'Cria um registro com os campos enviados. O id é opcional. Só se o perfil puder criar nesta coleção.', 'x-openai-isConsequential': true, requestBody: body, responses: { '201': ok('Registro criado'), '400': errors['401'], ...errors } },
      },
      '/api/v1/{collection}/{id}': {
        parameters: [collectionParam, idParam],
        get: { operationId: 'getRecord', summary: 'Ler registro', description: 'Lê um registro pelo id.', 'x-openai-isConsequential': false, responses: { '200': ok('Registro'), ...errors } },
        patch: { operationId: 'updateRecord', summary: 'Alterar campos', description: 'Muda só os campos enviados; os outros ficam como estão.', 'x-openai-isConsequential': true, requestBody: body, responses: { '200': ok('Registro alterado'), ...errors } },
        put: { operationId: 'replaceRecord', summary: 'Substituir registro', description: 'Troca o registro inteiro: campos não enviados somem. Prefira updateRecord.', 'x-openai-isConsequential': true, requestBody: body, responses: { '200': ok('Registro substituído'), ...errors } },
        delete: { operationId: 'deleteRecord', summary: 'Apagar registro', description: 'Apaga o registro. Só depois de a pessoa pedir isso claramente.', 'x-openai-isConsequential': true, responses: { '200': ok('Apagado', { type: 'object', properties: { deleted: { type: 'boolean' }, id: { type: 'string' } } }), ...errors } },
      },
    },
    components: {
      securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', description: 'Chave de acesso do G+ (começa com gplus_). Uma chave por pessoa e por ferramenta.' } },
      schemas: { Error: errorSchema },
    },
  };
}

const METHODS = ['get', 'put', 'post', 'delete', 'patch'];

/**
 * Ajusta o OpenAPI publicado pelo servidor para o ChatGPT: endereço do servidor, autenticação por chave (Bearer),
 * operationId em toda rota, descrições até 300 caracteres e confirmação do usuário nas rotas que mudam dados.
 */
export function adaptForChatGpt(spec: Json, serverUrl: string): Json {
  const out = JSON.parse(JSON.stringify(spec)) as Json;
  out.servers = [{ url: serverUrl.replace(/\/+$/, '') }];
  const components = (out.components ?? {}) as Json;
  components.securitySchemes = { ...((components.securitySchemes as Json) ?? {}), bearerAuth: { type: 'http', scheme: 'bearer', description: 'Chave de acesso do G+ (começa com gplus_).' } };
  out.components = components;
  out.security = [{ bearerAuth: [] }];
  const paths = (out.paths ?? {}) as Record<string, Json>;
  const seen = new Set<string>();
  for (const [path, item] of Object.entries(paths)) {
    for (const method of METHODS) {
      const op = item[method] as Json | undefined;
      if (!op) continue;
      let id = typeof op.operationId === 'string' && op.operationId ? op.operationId : `${method}${path.replace(/\{(\w+)\}/g, 'By_$1').replace(/[^A-Za-z0-9]+(.)?/g, (_m, c: string | undefined) => (c ? c.toUpperCase() : ''))}`;
      while (seen.has(id)) id += '_';
      seen.add(id);
      op.operationId = id;
      for (const field of ['description', 'summary'] as const) {
        const text = op[field];
        if (typeof text === 'string' && text.length > 300) op[field] = `${text.slice(0, 297)}...`;
      }
      op['x-openai-isConsequential'] = method !== 'get';
    }
  }
  return out;
}

export const GPT_INSTRUCTIONS = `Você é o assistente do Grupo G+, uma plataforma de arquitetos, lojas de arquitetura e clientes.
Você age sempre com a chave de acesso e o perfil da pessoa que ligou esta ação: o servidor da plataforma recusa o que o perfil não pode fazer.

Como trabalhar:
1. Comece com whoAmI para saber o perfil (cliente, arquiteto, lojista, parceiro, colaborador ou administração) e o que ele pode fazer.
2. Use listCollections para ver as coleções. Use listRecords com q para buscar. As listas vêm 18 por vez: para ver mais, repita com after igual ao nextCursor.
3. Antes de criar, alterar ou apagar, diga à pessoa o que vai fazer e espere o ok. Prefira updateRecord (muda só os campos enviados) a replaceRecord.
4. Nunca invente dados: use só o que a pessoa informou ou o que está na plataforma. Se não souber um valor, pergunte.
5. Se vier erro 403, explique em português simples que o perfil dela não pode fazer isso. Não tente contornar.
6. Responda em português do Brasil, de forma simples e direta.`;

export function readme(serverUrl: string): string {
  const local = /^https?:\/\/(localhost|127\.|\[::1\])/i.test(serverUrl);
  return `# Pacote ChatGPT (Actions) do Grupo G+

Arquivos desta pasta:
- openapi.json: o esquema que o ChatGPT lê (servidor: ${serverUrl}).
- instrucoes-gpt.md: o texto para colar no campo "Instruções" do GPT.

## Passo a passo
1. Crie uma chave de acesso só para o ChatGPT, com o perfil de quem vai usar (veja docs/IA-E-API.md):
   gplus keys create "ChatGPT da Maria" --email voce@exemplo.com --days 90
   Dê só o acesso necessário, por exemplo --scopes projects:read,proposals:write.
2. No ChatGPT: Explorar GPTs > Criar > Configurar.
3. Em "Instruções", cole instrucoes-gpt.md.
4. Em "Ações" > "Criar nova ação": cole o conteúdo de openapi.json.
5. Em "Autenticação": escolha "Chave de API", tipo "Portador" (Bearer) e cole a chave gplus_...
6. Teste perguntando "quem sou eu?". O GPT deve mostrar o seu perfil.

## Cuidados
- Uma chave por pessoa e por ferramenta. Se a pessoa sair, revogue: gplus keys revoke <id>.
- O ChatGPT pede a sua confirmação antes de criar, alterar ou apagar.
${local ? `
## Atenção: o endereço ${serverUrl} é local
O ChatGPT só enxerga endereços públicos com https. Para testar antes da VPS, abra um túnel
(por exemplo cloudflared ou ngrok) para ${serverUrl} e gere de novo o pacote com:
   gplus actions --public-url https://seu-tunel.exemplo.com
Feche o túnel quando terminar e revogue a chave de teste.
` : ''}`;
}
