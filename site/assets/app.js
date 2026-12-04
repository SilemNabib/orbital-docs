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
      el("span", { class: "tag" }, ready ? `v${d.version}` : "próximamente"),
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

const page = document.body.dataset.page;
(page === "home" ? renderHome() : renderDoc(page)).catch((err) => {
  console.error(err);
  document.querySelector("main").append(el("p", { class: "empty" }, "No se pudo cargar el contenido."));
});
