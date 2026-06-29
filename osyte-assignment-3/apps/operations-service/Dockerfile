FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
COPY libs ./libs
COPY apps/operations-service ./apps/operations-service
RUN npm install && npm run build -w @osyte/operations-service
CMD ["node", "apps/operations-service/dist/main.js"]
