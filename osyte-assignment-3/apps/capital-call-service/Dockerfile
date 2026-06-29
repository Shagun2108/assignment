FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
COPY libs ./libs
COPY apps/capital-call-service ./apps/capital-call-service
COPY services.config.json ./
RUN npm install && npm run build -w @osyte/capital-call-service
CMD ["node", "apps/capital-call-service/dist/main.js"]
