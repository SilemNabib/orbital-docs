# Sitio estático servido por nginx sin root (escucha en 8080).
FROM nginxinc/nginx-unprivileged:1.30.6-alpine-slim AS build
# VERSION = commit; se añade a las URLs de CSS/JS (?v=...) para que Cloudflare
# y el navegador no sirvan la versión anterior tras un despliegue.
ARG VERSION=dev
USER root
COPY site/ /site/
RUN find /site -name '*.html' -exec sed -i "s/?v=dev/?v=${VERSION}/g" {} +

FROM nginxinc/nginx-unprivileged:1.30.6-alpine-slim
COPY --from=build /site/ /usr/share/nginx/html/
