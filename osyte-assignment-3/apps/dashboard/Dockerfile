FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
COPY apps/dashboard ./apps/dashboard
RUN npm install && npm run build -w @osyte/dashboard
CMD ["npm", "run", "start", "-w", "@osyte/dashboard"]
