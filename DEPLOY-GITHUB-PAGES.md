# Publicação no GitHub Pages

O projeto está configurado para o caminho `/grupo-g/` e inclui um workflow de publicação por GitHub Actions.

Antes de habilitar a publicação pública:

1. Revisar os arquivos que entrarão no repositório público; `docs/` é material de trabalho e não deve ser incluído sem revisão.
2. Confirmar autorização de divulgação da marca e das imagens usadas no site. A documentação local atual deixa essa confirmação pendente.
3. Validar o build e os fluxos no navegador.
4. No repositório, selecionar **Settings → Pages → Build and deployment → Source → GitHub Actions**.
5. Publicar uma versão aprovada na branch `main`.

Os endereços não usam `#` (ex.: `/grupo-g/painel/lojista`). O build gera `404.html` como cópia do `index.html`, para o Pages abrir o app em qualquer endereço do site.

URL esperada: `https://idedigitalbr.github.io/grupo-g/`.
