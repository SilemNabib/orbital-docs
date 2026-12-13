// Renderiza la home (lista de docs) o una página de atajos según data-page en <body>.

const $ = (sel, el = document) => el.querySelector(sel);

const el = (tag, attrs = {}, ...children) => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") node.className = v;
    else node.setAttribute(k, v);
  }
  node.append(...children.filter((c) => c != null));
  return node;
};

async function load(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json();
}

async function renderHome() {
  const docs = await load("/data/docs.json");
  const grid = $("#cards");
  for (const d of docs) {
    const ready = d.status === "ready";
    const card = el(
      ready ? "a" : "div",
      ready ? { class: "card", href: `/${d.id}/` } : { class: "card soon" },
      el("h2", {}, d.name),
      el("p", {}, d.summary),
      el("span", { class: "tag" }, ready ? (d.tag ?? `v${d.version}`) : "próximamente"),
    );
    grid.append(card);
  }
}

function renderKeys(keys, prefix) {
  const box = el("div", { class: "keys" });
  keys.forEach((k, i) => {
    if (i > 0) box.append(el("span", { class: "then" }, "luego"));
    box.append(k === "prefix" ? el("kbd", { class: "prefix" }, prefix) : el("kbd", {}, k));
  });
  return box;
}

function renderCli(cmd) {
  const code = el("code", { class: "cli", title: "Copiar" }, cmd);
  code.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(cmd);
      code.classList.add("copied");
      setTimeout(() => code.classList.remove("copied"), 1200);
    } catch {}
  });
  return code;
}

async function renderDoc(id) {
  const doc = await load(`/data/${id}.json`);
  const main = $("#sections");
  const rows = [];

  for (const s of doc.sections) {
    const list = el("div", { class: "rows" });
    // Colapsada por defecto; se abre al tocar el título o al buscar.
    const section = el("details", { class: "section", id: s.id },
      el("summary", {},
        el("h2", {}, s.title),
        el("span", { class: "count" }, String(s.items.length)),
      ),
      el("div", { class: "body" }, s.note ? el("p", {}, s.note) : null, list),
    );
    for (const item of s.items) {
      const row = el("div", { class: "row" },
        item.cli ? renderCli(item.cli) : renderKeys(item.keys, doc.prefix),
        el("span", { class: "desc" }, item.desc),
      );
      row.dataset.text = `${item.desc} ${item.cli ?? item.keys.join(" ")}`.toLowerCase();
      list.append(row);
      rows.push({ row, section });
    }
    main.append(section);
  }

  const empty = el("p", { class: "empty", hidden: "" }, "Sin resultados.");
  main.append(empty);

  // Abrir la sección si se llega con un enlace directo (/tmux/#paneles)
  if (location.hash) {
    const target = document.getElementById(location.hash.slice(1));
    if (target?.tagName === "DETAILS") {
      target.open = true;
      target.scrollIntoView();
    }
  }

  // Al buscar se abren las secciones con resultados; al limpiar vuelven a como estaban.
  const search = $("#search");
  const sections = [...main.querySelectorAll(".section")];
  let savedOpen = null;
  search.addEventListener("input", () => {
    const q = search.value.trim().toLowerCase();
    if (q && !savedOpen) savedOpen = sections.map((s) => s.open);
    const visible = new Set();
    for (const { row, section } of rows) {
      const match = !q || row.dataset.text.includes(q);
      row.hidden = !match;
      if (match) visible.add(section);
    }
    sections.forEach((s, i) => {
      s.hidden = !visible.has(s);
      if (q) s.open = true;
      else if (savedOpen) s.open = savedOpen[i];
    });
    if (!q) savedOpen = null;
    empty.hidden = visible.size > 0;
  });

  // "/" enfoca el buscador (como en muchos sitios de docs)
  bindSearchKeys(search);
}

// Skills: lista por fases, abiertas por defecto; filtro por texto y por modo de lanzamiento.
async function renderSkills() {
  const doc = await load("/data/skills.json");
  const main = $("#sections");
  const cards = [];

  for (const p of doc.phases) {
    const list = el("div", { class: "rows" });
    const section = el("details", { class: "section", id: p.id, open: "" },
      el("summary", {},
        el("h2", {}, p.title),
        el("span", { class: "count" }, String(p.skills.length)),
      ),
      el("div", { class: "body" }, p.note ? el("p", {}, p.note) : null, list),
    );
    for (const s of p.skills) {
      const desc = el("p", { class: "desc" });
      desc.innerHTML = s.desc; // contenido propio de skills.json
      const card = el("div", { class: "row skill" },
        el("div", { class: "skill-head" },
          s.step ? el("span", { class: "step", title: "Paso del flujo" }, s.step) : null,
          el("a", { class: "skill-name", href: `${doc.repo}/${s.path}/${s.name}`, target: "_blank", rel: "noopener" }, s.name),
          el("span", { class: `mode ${s.mode}` }, s.mode),
        ),
        desc,
      );
      card.dataset.text = `${s.name} ${desc.textContent} ${p.title}`.toLowerCase();
      card.dataset.mode = s.mode;
      list.append(card);
      cards.push({ card, section });
    }
    main.append(section);
  }

  const empty = el("p", { class: "empty", hidden: "" }, "Sin resultados.");
  main.append(empty);

  const search = $("#search");
  let mode = "";
  const apply = () => {
    const q = search.value.trim().toLowerCase();
    const visible = new Set();
    for (const { card, section } of cards) {
      const match = (!q || card.dataset.text.includes(q)) && (!mode || card.dataset.mode === mode);
      card.hidden = !match;
      if (match) visible.add(section);
    }
    for (const s of main.querySelectorAll(".section")) {
      s.hidden = !visible.has(s);
      if (q || mode) s.open = true;
    }
    empty.hidden = visible.size > 0;
  };
  search.addEventListener("input", apply);
  for (const b of document.querySelectorAll("#filters button")) {
    b.addEventListener("click", () => {
      mode = b.dataset.mode;
      for (const o of document.querySelectorAll("#filters button")) o.setAttribute("aria-pressed", String(o === b));
      apply();
    });
  }
  bindSearchKeys(search);
}

function bindSearchKeys(search) {
  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && document.activeElement !== search) {
      e.preventDefault();
      search.focus();
    } else if (e.key === "Escape" && document.activeElement === search) {
      search.value = "";
      search.dispatchEvent(new Event("input"));
      search.blur();
    }
  });
}

// Comandos escritos en el HTML: copiar al tocar
for (const code of document.querySelectorAll("[data-copy]")) {
  code.replaceWith(renderCli(code.textContent));
}

const page = document.body.dataset.page;
const renderers = { home: renderHome, skills: renderSkills };
(renderers[page] ?? (() => renderDoc(page)))().catch((err) => {
  console.error(err);
  document.querySelector("main").append(el("p", { class: "empty" }, "No se pudo cargar el contenido."));
});
