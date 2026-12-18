# Grupo G+ — Premium Gold (Design System consolidado)

Referência principal: `grupo_g_design_system.md`, incluído no ZIP do Google Stitch (o arquivo não se chamava literalmente DESIGN.md). Este documento registra os padrões adotados na V3. A implementação canônica fica em `assets/css/premium.css`, sobre os componentes preservados em `assets/css/styles.css` e as utilidades Tailwind compiladas.

## Paleta e hierarquia

| Token | Valor | Aplicação |
|---|---|---|
| primary | #E5B842 | CTA, aba ativa e destaque pontual |
| on-primary / secondary | #0E0D0B | Texto sobre ouro, cabeçalhos, sidebar e rodapé |
| primary-soft | #FDF7E3 | Seleção e realces claros |
| primary-deep | #75570D | Links e textos dourados sobre fundo claro |
| secondary-card | #171512 | Superfícies escuras |
| secondary-muted | #242019 | Estados e superfícies de apoio |
| surface | #FAF8F4 | Alabastro, fundo principal |
| surface-low | #F4EFE6 | Seções alternadas e filtros |
| surface-container | #ECE5D8 | Apoio e separação |
| branco | #FFFFFF | Cards e formulários |
| on-surface | #141210 | Texto principal |
| on-surface-muted | #635C52 | Texto secundário |
| on-dark-muted | #C4BCB0 | Texto secundário em fundo escuro |
| outline | #E2DACB | Bordas claras |
| outline-dark | #2C2720 | Bordas escuras |

Dourado é acento, não fundo dominante. Estados de sucesso, aviso e erro utilizam texto e ícones além de cor. Evitar dourado claro em texto pequeno sobre branco. Os nomes antigos de tokens roxo/amarelo são aliases de compatibilidade, não uma segunda paleta.

## Tipografia

- Editorial: Cormorant Garamond, Playfair Display, Georgia, serif; manchetes de impacto responsivas e itálico dourado pontual.
- Interface: Plus Jakarta Sans, system-ui, Segoe UI, Arial; textos funcionais, títulos de cards e campos.
- Sem dependência de fontes remotas; se as famílias principais não estiverem instaladas, o fallback é aplicado automaticamente.
- Hierarquia visual: título editorial, subtítulo curto, rótulo, conteúdo funcional. Evitar excesso de caixa alta.

## Componentes

- Marca e topbar: preto obsidiana, logo de referência do Stitch, ações com contraste. Logo sujeito à aprovação oficial.
- Cards: raio canônico 16 px, borda de 1 px, fotografia em proporção consistente e sombra leve ao interagir.
- Botões: primário dourado com texto preto, secundário escuro, outline e soft; foco visível; desabilitado com opacidade.
- Inputs: raio 10 px, borda neutra, rótulo e foco; validação nativa e regras locais.
- Ícones: traço fino em SVG local, sem CDN; ações críticas acompanhadas de texto.
- Navegação: menus públicos, painéis por papel, breadcrumbs e abas de minissite; sidebar escura.
- Grids: até quatro colunas nas grades principais; três ou menos em áreas com sidebar; adaptação em tablet e mobile.
- Mapa: visualização esquemática, não localização real. Carrossel, galeria e filtros usam componentes reutilizáveis.
- Diálogos, toasts, status, timeline, CRM Kanban, indicadores, etapas de briefing e benefícios mantêm a gramática visual.

## Acessibilidade e manutenção

Usar HTML semântico, rótulos, alt, estados de foco e botão com ação identificável. A meta é contraste WCAG AA; a auditoria desta versão não equivale a certificação completa. A ordem do CSS é Tailwind compilado → estilos estruturais → tokens Premium Gold. Não adicionar uma segunda identidade visual por módulo. Para produção, validar marca, contraste, teclado e leitores de tela em toda a aplicação e substituir fotos ilustrativas por acervo autorizado.

## Interações

Padrões em `src/pages/interactions.css`: o anel de foco da busca fica no campo inteiro; opção selecionada é dourado cheio com texto escuro e selo; botões de ação dos cards aparecem no hover ou foco por teclado (em toque ficam sempre visíveis). Card novo com botão de ação: incluir a classe nas listas desse arquivo.
