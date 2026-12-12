# Pin the official rclone engine to a stable upstream release.
ARG RCLONE_VERSION=1.76.1

# Build the Rclone Web frontend.
FROM node:24-alpine AS frontend
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# Use the official Rclone image for the persistent Rclone runtime.
FROM rclone/rclone:${RCLONE_VERSION}
WORKDIR /app
COPY --from=frontend /app/dist /app/dist
COPY docker/entrypoint.sh /usr/local/bin/open-box-entrypoint
RUN chmod 0755 /usr/local/bin/open-box-entrypoint

ENV PORT=5572
ENV API_PORT=5573
EXPOSE 5572 5573

ENTRYPOINT ["/usr/local/bin/open-box-entrypoint"]
