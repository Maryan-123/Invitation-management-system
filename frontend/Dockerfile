FROM node:20-alpine AS deps

WORKDIR /app

COPY package*.json ./
RUN npm ci --prefer-offline

FROM node:20-alpine AS build

WORKDIR /app

ARG VITE_API_BASE_URL=https://api.digitalinvitationmanagementsystem.it.com/api/v1
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
# Increase Node memory limit to avoid OOM during build
ENV NODE_OPTIONS="--max-old-space-size=1536"

COPY --from=deps /app/node_modules ./node_modules
COPY package*.json ./
COPY . .

RUN npm run build

FROM nginx:1.27-alpine AS runtime

COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
