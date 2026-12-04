# Sitio estático servido por nginx sin root (escucha en 8080).
FROM nginxinc/nginx-unprivileged:1.30.6-alpine-slim
COPY site/ /usr/share/nginx/html/
