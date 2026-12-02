# Fecha y hora: 2026-12-01 19:24:30-04:00 (America/Caracas)
FROM node:22-slim AS builder

WORKDIR /app
COPY package.json tsconfig.json ./
RUN npm install
COPY src ./src
RUN npm run build

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production
ENV TZ=America/Caracas

COPY package.json ./
RUN npm install --omit=dev
COPY --from=builder /app/dist ./dist

EXPOSE 3050
CMD ["node", "dist/index.js"]
