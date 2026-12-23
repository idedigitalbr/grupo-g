FROM node:24-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
# sem scripts: o postinstall (prisma generate) precisa do schema, que so entra no proximo estagio
RUN npm ci --ignore-scripts

FROM node:24-slim AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
RUN npx prisma generate && npm run build

FROM node:24-slim AS run
WORKDIR /app
ENV NODE_ENV=production
RUN apt-get update && apt-get install -y --no-install-recommends postgresql-client openssl && rm -rf /var/lib/apt/lists/*
COPY --from=build /app ./
USER node
EXPOSE 3100
CMD ["sh", "-c", "npx prisma migrate deploy && npm run start"]
