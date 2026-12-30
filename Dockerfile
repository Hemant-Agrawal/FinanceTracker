# The result is plain JavaScript, so it is built once and used for every kind of processor.
FROM --platform=$BUILDPLATFORM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json notices.mjs ./
COPY apps/server/package.json apps/server/
COPY apps/web/package.json apps/web/
COPY packages/contract/package.json packages/contract/
RUN npm ci --workspace @richebutler/web --workspace @richebutler/server --no-audit --no-fund
COPY apps apps
COPY packages packages
RUN npm run build

FROM node:24-alpine
# Fixes that are newer than the base image. Tools for installing packages are not needed to run, and bring old libraries.
RUN apk upgrade --no-cache \
  && rm -rf /usr/local/lib/node_modules /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack /opt/yarn* \
    /usr/local/bin/yarn /usr/local/bin/yarnpkg
WORKDIR /app
ENV NODE_ENV=production
# The build puts every library the server needs into dist, so there is no node_modules here.
COPY --from=build /app/apps/server/package.json apps/server/
COPY --from=build /app/apps/server/dist apps/server/dist
COPY --from=build /app/apps/server/drizzle apps/server/drizzle
COPY --from=build /app/apps/web/dist apps/web/dist
COPY LICENSE ./
# Owned by the app's user, so a new Docker volume mounted here can be written to.
RUN mkdir /backups && chown node:node /backups
ENV BACKUP_DIR=/backups
# The name of the container in docker-compose.yml. The app looks if it is there, and works without it.
ENV ML_URL=http://richebutler-machine-learning:3003
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s \
  CMD wget -qO- http://127.0.0.1:3000/api/status || exit 1
CMD ["node", "--enable-source-maps", "apps/server/dist/main.js"]
