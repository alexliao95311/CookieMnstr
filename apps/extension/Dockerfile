FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG VITE_API_BASE_URL=http://localhost:5433
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
RUN npm run build
RUN cp -R dist /extension-dist
