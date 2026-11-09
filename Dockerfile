# Optional hosting example. Review/pin an approved base-image digest for a release.
FROM node:24-alpine
WORKDIR /app
COPY --chown=node:node server.mjs distribution.json ./
COPY --chown=node:node public ./public
USER node
ENV PORT=8080
# Explicit runtime SDO_HOST/SDO_ALLOW_REMOTE/SDO_ALLOWED_HOSTS settings are required.
EXPOSE 8080
CMD ["node", "server.mjs"]
