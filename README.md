# orbital-docs

Chuletas de atajos de teclado (tmux, alacritty…) y referencia de skills de agentes (`/skills/`). Público en https://orbital-docs.silemnabib.me

Sitio estático sin build: HTML + CSS + JS que lee el contenido desde `site/data/*.json`.

## Probar en local

```bash
python3 -m http.server 8000 -d site
```

Abrir http://localhost:8000

## Agregar una doc nueva

1. `site/data/<id>.json`: contenido (copiar la estructura de `tmux.json`).
2. `site/<id>/index.html`: copiar `site/tmux/index.html` y cambiar título, `data-page="<id>"` y el texto de cabecera.
3. `site/data/docs.json`: añadir la entrada con `"status": "ready"`.

La página `/skills/` tiene su propio formato (`site/data/skills.json`: fases → skills con `step`, `name`, `path`, `mode`, `desc`) y renderer (`renderSkills` en `app.js`).

Cada atajo es `{ "keys": ["prefix", "c"], "desc": "…" }` (`"prefix"` se muestra como el prefijo de la doc) o `{ "cli": "comando", "desc": "…" }`.

## Imagen

`Dockerfile`: nginx sin root (puerto 8080) con `site/` copiado. En el build, `?v=dev` de los HTML se cambia por el commit (`VERSION`) para que Cloudflare (que cachea CSS/JS 4 h) sirva siempre la versión nueva. Al añadir una página, enlazar los assets con `?v=dev`. Se despliega desde [orbital-grid](https://github.com/SilemNabib/orbital-grid) (`apps/orbital-docs/`).

Cada push a `main` dispara `.github/workflows/image.yml`, que publica:

- `ghcr.io/silemnabib/orbital-docs:sha-<commit>`: la que se fija en el Deployment
- `ghcr.io/silemnabib/orbital-docs:latest`
