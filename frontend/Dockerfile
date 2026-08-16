FROM node:22-bookworm-slim AS deps

WORKDIR /app
ENV NODE_ENV=development

COPY package*.json ./
RUN npm ci --include=dev --prefer-offline

FROM node:22-bookworm-slim AS build

WORKDIR /app
ENV NODE_ENV=development

ARG VITE_API_BASE_URL=https://api.digitalinvitationmanagementsystem.it.com/api/v1
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL

COPY --from=deps /app/node_modules ./node_modules
COPY package*.json ./
COPY . .

RUN node --version
RUN npm --version
RUN node ./node_modules/vite/bin/vite.js build

FROM nginx:1.27-alpine AS runtime

COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
