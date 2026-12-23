# Site (Vite) em nginx. O contexto do build e a raiz do repositorio.
FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# na VPS o site fica na raiz do endereco (sem /grupo-g/) e fala com a API deste endereco
ARG VITE_API_URL
# 1 liga os botoes "Entrar como ..." da tela de entrar (so para demonstracao); 0 esconde
ARG VITE_DEMO_LOGIN=0
# senha das contas de demonstracao: vem do .env da VPS, nunca do repositorio
ARG VITE_DEMO_PASSWORD=
ENV VITE_BASE=/ VITE_API_URL=${VITE_API_URL} VITE_DEMO_LOGIN=${VITE_DEMO_LOGIN} VITE_DEMO_PASSWORD=${VITE_DEMO_PASSWORD}
RUN npx vite build

FROM nginx:1.27-alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
