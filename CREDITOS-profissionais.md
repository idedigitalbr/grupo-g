# Créditos e origem do conteúdo dos 19 profissionais

**Todo o conteúdo dos 19 perfis é DEMONSTRATIVO e está marcado no banco** (`professionals.contentSeed = { demonstrativo: true, confirmarComCliente: true }`). Nenhum nome, texto, contato, rede, serviço ou projeto representa uma pessoa ou empresa real. Antes do lançamento, cada profissional (ou o cliente) precisa enviar o conteúdo verdadeiro e as fotos reais; o painel de cada conta já permite editar tudo.

## Textos
- Apresentação, serviços, especialidades e títulos/descrições de projetos: escritos para este projeto (Claude, 23/12/2026), sem fatos verificáveis (sem premiações, certificações, depoimentos, endereços ou clientes citados).
- Registro profissional (CAU/CREA): permanece "A confirmar" ou "Não se aplica", como já estava.

## Contatos (fictícios, de uso reservado)
- E-mail: `contato.<perfil>@example.com` (domínio reservado pela IANA para exemplos, não existe caixa de correio).
- Telefone: `(91) 90000-00NN`, numeração de teste (não discável).
- Instagram: `@exemplo.<nome>`, apenas ilustrativo; **pode não existir** e o link leva a uma página sem perfil.

## Imagens (public/assets/img/profissionais/<perfil>/)
| Arquivo | Origem | Autor | Licença |
|---|---|---|---|
| `avatar.webp` | Monograma (iniciais sobre degradê dourado) gerado por `scripts/gerar-imagens-profissionais.py` | Gerado por código | Livre (sem terceiros) |
| `capa.webp` e `projeto-N.webp` | Recortes, espelhamentos e ajustes de tom de `public/assets/img/stitch/photo-00,02,03,04,06,07,08,09,14,15,18,19.webp` | Fotos do pacote do Google Stitch (pelo que se sabe, geradas por IA) | **Sem prova de licença para uso comercial** (veja a observação em CONTEXTO.md sobre a origem das imagens) |

Não há fotos de pessoas reais, marcas ou obras de terceiros nos perfis. As tentativas de buscar fotos livres em bancos externos (Openverse e Wikimedia Commons) foram bloqueadas por limite de acesso do ambiente; por isso este lote usa recortes das fotos que o site já tinha. As fotos de banco gratuito (Pexels/Unsplash, com autor e licença neste arquivo) ficam para depois, conforme combinado.

## Como regerar ou trocar
- Imagens: `python3 scripts/gerar-imagens-profissionais.py` (idempotente).
- Conteúdo no banco: `npm run seed:professionals -- --dry-run` (simula) e `npm run seed:professionals` (aplica só o que falta). O deploy automático já roda esse comando; ele nunca sobrescreve texto, foto ou projeto que o dono do perfil tenha mudado ou apagado.
