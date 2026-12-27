# Runs the Mac Web Desktop server (static site + Scramjet proxy + Wisp websocket) in a container,
# e.g. on bunny.net Magic Containers. The proxy runtime packages are downloaded on first start, so the container needs outbound internet.
FROM node:20-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY server.js index.html proxy-frame.html games-sw.js ./
COPY css ./css
COPY js ./js
COPY lib ./lib
COPY assets ./assets
COPY games ./games
ENV NODE_ENV=production PORT=3030
EXPOSE 3030
CMD ["node", "server.js"]
