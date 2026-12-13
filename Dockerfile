FROM node:24-alpine AS build
WORKDIR /app
COPY frontend/package*.json frontend/
COPY backend/package*.json backend/
RUN npm ci --prefix frontend --ignore-scripts --no-fund --no-audit && npm ci --prefix backend --ignore-scripts --no-fund --no-audit
COPY frontend/ frontend/
COPY design/uiux/ design/uiux/
COPY backend/ backend/
RUN npm --prefix frontend run typecheck && npm --prefix frontend run build && \
    node --test frontend/tests/journey.test.mjs && npm --prefix backend run build && \
    npm --prefix backend test && npm prune --prefix backend --omit=dev --ignore-scripts --no-fund --no-audit

FROM node:24-alpine
WORKDIR /app
COPY --from=build /app/backend/package.json backend/
COPY --from=build /app/backend/dist backend/dist
COPY --from=build /app/backend/node_modules backend/node_modules
COPY --from=build /app/frontend/dist-react19 frontend/dist-react19
USER node
EXPOSE 8080
CMD ["node", "backend/dist/main.js"]
