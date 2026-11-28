# La URL del BFF se incrusta en el bundle al compilar, por eso es un build arg:
#   docker build --build-arg NEXT_PUBLIC_GRAPHQL_URL=http://localhost:4000/graphql .
# Es la URL que usa el navegador del cliente, no la red interna de Docker.
FROM node:22-slim AS build
WORKDIR /app
ARG NEXT_PUBLIC_GRAPHQL_URL=http://localhost:4000/graphql
ENV NEXT_PUBLIC_GRAPHQL_URL=$NEXT_PUBLIC_GRAPHQL_URL NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
# output: "standalone" (next.config.ts) deja un server.js con solo lo necesario.
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
USER node
EXPOSE 3000
CMD ["node", "server.js"]
