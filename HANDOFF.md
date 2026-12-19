# Passagem de trabalho (19/12/2026)

Repositório: `idedigitalbr/grupo-g` (branch `main`, publicado no GitHub Pages em https://idedigitalbr.github.io/grupo-g/). Pasta local: `D:\.GITHUB\sistemas\grupo-g`.

## Leia antes de começar
`CONTEXTO.md`, `CHECKLIST.md` (seção final "Em andamento"), `DESIGN.md` (Liquid Glass e regras de FPS), `ARCHITECTURE.md` e `CHANGELOG.md`.

## Últimos pedidos do cliente (em ordem)
1. Cupons antigos da vitrine trocados pelo ticket novo. **Feito** (`c0ce946`).
2. Aba Sobre da loja igual ao modelo enviado. **Feita** (`1cfe735`).
3. **Perfil do arquiteto (em andamento):** rodapé, header, topo e banner do perfil **continuam fixos**, independentemente de tema claro ou escuro. O conteúdo é substituído pelo mesmo layout aprovado da loja: Vitrine, Produtos, Serviços, Cupons, Dicas e Sobre. Só adaptar (loja ≠ arquiteto: textos "o profissional", "escritório", projetos/portfólio). O perfil já é one page e não tem sidebar: não trazer a sidebar da loja.

## O que já está no código (commit desta passagem)
- `src/components/detail/DetailViews.tsx`: `ServiceView`/`ProductView` aceitam `contact` (data-action do botão de orçamento) e `owner: 'loja' | 'profissional'`.
- `src/pages/StoreCardModal.tsx`: repassa `contact` e `owner`.
- `src/pages/StoreServices.tsx`: `getType`, `showSteps`, `label`, `detailKind` para o perfil agrupar e rotular diferente.
- `src/pages/StoreVitrine.tsx`: textos do tour parametrizados (`TourText`), ícones extras para as categorias do arquiteto.
- `npx tsc --noEmit` passa.

## Próximos passos
1. Em `src/pages/ProfessionalProfilePage.tsx`, manter topo/banner/header/rodapé e trocar o conteúdo das abas pelos componentes da loja (`StoreVitrine`, produtos, `StoreServices`, cupons com o ticket novo, dicas, aba Sobre nova), passando `owner="profissional"` e o `contact` do profissional.
2. Não trazer a sidebar da loja: o perfil já é one page, sem sidebar. Ajustar só o necessário em `src/pages/professional-profile.css`.
3. Testar claro/escuro, mobile e modais. Rodar `npx tsc --noEmit` e os testes.
4. Atualizar `CHECKLIST.md` e `CHANGELOG.md`, commitar em português (estilo `feat:`/`style:`/`docs:`) e dar push no `main`.

## Atualização (19/12, depois da passagem)
Perfil do arquiteto feito: `ProfessionalProfilePage.tsx` usa StoreVitrine, catálogo de projetos, StoreServices, cupons, dicas e StoreAbout (`owner="profissional"`) dentro de `.gps-page.gpa-shop`. Falta só conferir no navegador (claro/escuro, mobile, modais) e ajustar CSS se algo destoar.
