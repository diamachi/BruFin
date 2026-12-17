# Build the dashboard with Node, then serve it and the sync API from a smaller Python runtime.
# The server runs as an unprivileged "brufin" user; /data is the only writable path.
FROM node:24-alpine AS web-build
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM python:3.13-slim
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    BRUFIN_HOST=0.0.0.0 \
    BRUFIN_PORT=8080 \
    BRUFIN_DATA_DIR=/data \
    BRUFIN_WEB_DIR=/app/web
# Create an unprivileged runtime user. The entrypoint fixes /data ownership when
# upgrading from older root-run images or using bind mounts, then drops privileges.
RUN groupadd --gid 1000 brufin \
    && useradd --uid 1000 --gid brufin --home-dir /app --shell /usr/sbin/nologin brufin
WORKDIR /app
COPY server/app.py /app/server/app.py
COPY server/entrypoint.sh /app/server/entrypoint.sh
COPY --from=web-build /src/dist /app/web
RUN mkdir -p /data && chown -R brufin:brufin /app /data && chmod +x /app/server/entrypoint.sh
EXPOSE 8080
VOLUME ["/data"]
ENTRYPOINT ["/app/server/entrypoint.sh"]
CMD ["python", "/app/server/app.py"]
