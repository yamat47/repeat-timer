FROM node:26-bookworm-slim

WORKDIR /app

# The node_modules volume is created from this directory and inherits its
# owner; without it the volume would belong to root and pnpm could not write.
RUN mkdir node_modules && chown node:node /app node_modules

COPY docker/entrypoint.sh /usr/local/bin/entrypoint.sh

# Node.js 25 and later ship without Corepack, so npm installs the pnpm version
# named by "packageManager" in package.json. If the two differ, pnpm downloads
# the named version again in every new container.
COPY package.json /tmp/package.json
RUN npm install -g "$(node -p "require('/tmp/package.json').packageManager")" \
  && rm -rf /root/.npm /tmp/package.json \
  && pnpm --version

USER node

ENTRYPOINT ["entrypoint.sh"]
CMD ["pnpm", "dev"]
