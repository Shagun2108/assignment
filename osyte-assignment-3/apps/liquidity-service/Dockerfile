FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
COPY libs ./libs
COPY apps/liquidity-service ./apps/liquidity-service
RUN npm install && npm run build -w @osyte/liquidity-service
CMD ["node", "apps/liquidity-service/dist/main.js"]
