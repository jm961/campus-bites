FROM node:24-alpine

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY src ./src
COPY drizzle ./drizzle

ENV NODE_ENV=production
USER node
CMD ["npm", "start"]
