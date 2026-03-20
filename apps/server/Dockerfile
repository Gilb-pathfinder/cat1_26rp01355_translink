FROM node:20-alpine AS build
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npx prisma generate --schema prisma/schema.prisma
RUN npm run build

FROM node:20-alpine AS runtime
WORKDIR /app

ENV NODE_ENV=production
ENV SEED_ADMIN_ON_DEPLOY=true
ENV SEED_ADMIN_PHONE=0799393729
ENV SEED_ADMIN_PASSWORD=1234567890
ENV SEED_ADMIN_FULL_NAME="System Admin"
ENV SEED_ADMIN_EMAIL=admin@translink.rw

COPY --from=build /app/package*.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/prisma ./prisma
COPY --from=build /app/start.sh ./start.sh

RUN chmod +x ./start.sh

EXPOSE 4000
CMD ["./start.sh"]
