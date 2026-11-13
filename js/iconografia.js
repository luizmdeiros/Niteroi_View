/**
 * Iconografia - Geo-História Niterói
 * Busca, filtros, cards e item ampliado, a partir de data/catalogo.js (ou catalogo.json).
 * Também lê o formato antigo (data/iconografia.json, chave "imagens").
 */
(function () {
  const DATA = "data/catalogo.json", IMG = "images/iconografia/";
  const $ = s => document.querySelector(s);
  const N = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const S = { q: "", tipo: "", tema: "", per: "", ord: "data-asc" };
  const P = [["Até 1700", "0-1700"], ["1701–1800", "1701-1800"], ["1801–1850", "1801-1850"], ["1851–1900", "1851-1900"],
    ["1901–1950", "1901-1950"], ["1951–2000", "1951-2000"], ["2001–atual", "2001-9999"]];
  const MES = ["jan.", "fev.", "mar.", "abr.", "maio", "jun.", "jul.", "ago.", "set.", "out.", "nov.", "dez."];
  const cmp = (a, b) => a.titulo.localeCompare(b.titulo, "pt-BR", { sensitivity: "base", numeric: true });
  const ORD = {
    "data-asc": (a, b) => (a.ano || 9999) - (b.ano || 9999) || cmp(a, b),
    "data-desc": (a, b) => (b.ano || -1) - (a.ano || -1) || cmp(a, b),
    "az": cmp,
    "za": (a, b) => cmp(b, a)
  };
  const grid = $("#grid"), dlg = $("#dlg"), vw = $("#vw"), vi = $("#vi"), mt = $("#mt");
  let D = [], L = [], cur = null, viaClick = false, V = { s: 1, x: 0, y: 0 };

  function norm(x) {
    const a = x.arquivos || {};
    const p = f => f ? (/^(https?:|\/|images\/)/.test(f) ? f : IMG + f) : "";
    const full = p(x.img || a.full || x.arquivo);
    return {
      id: String(x.id), tipo: x.tipo || "Fotografia", titulo: x.titulo || "Sem título",
      data: x.data || String(x.ano || ""), ano: +((String(x.ano || x.data).match(/\d{4}/) || [0])[0]),
      autor: x.autor || "", acervo: x.acervo || x.fonte || "", cota: x.cota || "", local: x.local || "",
      escala: x.escala || "", geo: x.geo ? 1 : 0, dir: x.dir || "", temas: x.temas || [],
      desc: x.descricao || x.desc || "", traducao: x.traducao || "", editor: x.editor || "", subtipo: x.subtipo || "",
      confeccao: x.confeccao || "", impressao: x.impressao || "", pais: x.pais || "", idioma: x.idioma || "",
      suporte: x.suporte || "", dimensoes: x.dimensoes || "", link: x.link || "",
      img: full, th: p(x.th || a.thumb) || full
    };
  }
  const media = (it, src) => src ? `<img src="${src}" alt="${it.tipo}: ${it.titulo}" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'noimg',textContent:'Imagem indisponível'}))">` : `<span class="noimg">Sem imagem</span>`;
  const tags = a => a.map(t => `<span class="tag">${t}</span>`).join("");
  const url = it => location.href.split("#")[0] + "#" + encodeURIComponent(it.id);

  function filt() {
    const t = N(S.q).split(/\s+/).filter(Boolean), p = S.per && S.per.split("-").map(Number);
    L = D.filter(i => (!S.tipo || i.tipo === S.tipo) && (!S.tema || i.temas.includes(S.tema)) &&
        (!p || (i.ano && i.ano >= p[0] && i.ano <= p[1])) &&
        t.every(w => N([i.titulo, i.autor, i.local, i.acervo, i.data, i.tipo, i.cota, i.desc, i.traducao, i.editor, i.subtipo, i.idioma, ...i.temas].join(" ")).includes(w)));
    L.sort(ORD[S.ord] || ORD["data-asc"]);
  }
  function card(it) {
    const id = encodeURIComponent(it.id);
    return `<article class="card"><button class="open" data-id="${id}"><span class="th">${media(it, it.th)}<span class="tag">${it.tipo}</span></span><span class="bd"><span class="ti">${it.titulo}</span><span class="dt">${it.data}</span><span class="au">${it.autor}</span><span class="ac">${it.acervo}</span><span class="ico-tags">${tags(it.temas)}</span></span></button><div class="ca"><button data-act="cite" data-id="${id}">Citar</button><button data-act="link" data-id="${id}">Copiar link</button></div></article>`;
  }
  function render() {
    filt();
    grid.innerHTML = L.length ? L.map(card).join("") : `<p class="empty">Nenhum item encontrado. Tente outro termo ou limpe os filtros.</p>`;
    $("#cnt").textContent = `${L.length} de ${D.length} itens`;
    document.querySelectorAll(".chip").forEach(b => b.setAttribute("aria-pressed", S[b.dataset.k] === b.dataset.v));
    $("#clr").hidden = !(S.q || S.tipo || S.tema || S.per);
  }
  function mk(el, o, k) {
    el.innerHTML = o.map(([l, v]) => `<button class="chip" data-k="${k}" data-v="${v}" aria-pressed="false">${l}</button>`).join("");
  }

  function toast(m) {
    const t = $("#toast");
    (dlg.open ? dlg : document.body).appendChild(t);
    t.textContent = m; t.classList.add("on");
    clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove("on"), 2200);
  }
  function copy(t, m) {
    const ok = () => toast(m);
    const fb = () => {
      const a = document.createElement("textarea");
      a.value = t; document.body.appendChild(a); a.select();
      try { document.execCommand("copy"); ok(); } catch (e) { toast("Não foi possível copiar"); }
      a.remove();
    };
    try { navigator.clipboard.writeText(t).then(ok, fb); } catch (e) { fb(); }
  }
  function citacao(it) {
    const d = new Date();
    const partes = [(it.autor ? it.autor.toUpperCase() + ". " : "") + it.titulo + "."];
    if (it.escala) partes.push(it.escala + ".");
    partes.push([it.editor, it.data].filter(Boolean).join(", ") + ".");
    partes.push(`${it.acervo}${it.cota ? ", " + it.cota : ""}.`);
    partes.push(`Disponível em: ${url(it)}. Acesso em: ${d.getDate()} ${MES[d.getMonth()]} ${d.getFullYear()}.`);
    return partes.join(" ");
  }
  const row = (a, b) => b ? `<div class="row"><span>${a}</span><span>${b}</span></div>` : "";

  function ap() { vi.style.transform = `translate(${V.x}px,${V.y}px) scale(${V.s})`; }
  function zs(f) { V.s = Math.min(5, Math.max(1, V.s * f)); if (V.s === 1) V.x = V.y = 0; ap(); }

  function show(it) {
    cur = it; V = { s: 1, x: 0, y: 0 }; ap();
    vi.innerHTML = media(it, it.img);
    vi.querySelectorAll("img").forEach(im => { im.draggable = false; });
    const k = L.includes(it) ? L : D;
    $("#pos").textContent = `${k.indexOf(it) + 1} de ${k.length}`;
    const longo = it.desc.length > 300;
    const linhas = [
      row("Tipo de mapa", it.subtipo), row("Lugar representado", it.local), row("Escala", it.escala),
      row("Editor", it.editor), row("Confecção", it.confeccao), row("Impressão", it.impressao),
      row("Idioma", it.idioma), row("País ou local de origem", it.pais), row("Suporte", it.suporte),
      row("Dimensões", it.dimensoes), row("Código", it.cota), row("Georreferenciado", it.geo ? "Sim" : ""),
      row("Direitos", it.dir),
      row("Registro", it.link ? `<a href="${it.link}" target="_blank" rel="noopener">Abrir no acervo</a>` : "")
    ].join("");
    mt.innerHTML = `<h2 id="dt">${it.titulo}</h2>${it.traducao ? `<p class="mu"><em>${it.traducao}</em></p>` : ""}<p><strong>${it.data}</strong></p><p>${it.autor}</p><p class="mu">${it.acervo}</p><div class="ico-tags">${tags(it.temas)}</div>${it.desc && !longo ? `<p class="desc">${it.desc}</p>` : ""}<details id="dd"><summary>Mais detalhes</summary>${linhas}${longo ? `<p class="desc">${it.desc}</p>` : ""}</details><div class="acts"><button data-a="cite">Citar (ABNT)</button><button data-a="link">Copiar link</button>${it.geo ? `<button data-a="wm">Ver no WebMap</button>` : ""}</div><p id="ct" class="ct" hidden></p>`;
    $("#dd").open = matchMedia("(min-width:900px)").matches;
    if (!dlg.open) { dlg.showModal(); document.documentElement.classList.add("ico-lock"); }
  }
  function route() {
    const id = decodeURIComponent(location.hash.slice(1)), it = D.find(i => i.id === id);
    if (it) show(it); else if (dlg.open) dlg.close();
  }
  function back() {
    if (viaClick) { viaClick = false; history.back(); }
    else { try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {} dlg.close(); }
  }
  function go(d) {
    const k = L.includes(cur) ? L : D;
    location.replace("#" + encodeURIComponent(k[(k.indexOf(cur) + d + k.length) % k.length].id));
  }

  function bind() {
    $("#fp").addEventListener("click", e => {
      const b = e.target.closest(".chip");
      if (b) { S[b.dataset.k] = S[b.dataset.k] === b.dataset.v ? "" : b.dataset.v; render(); }
    });
    $("#q").addEventListener("input", e => { S.q = e.target.value; render(); });
    const ord = $("#ord");
    if (ord) ord.addEventListener("change", e => { S.ord = e.target.value; render(); });
    $("#clr").onclick = () => { S.q = S.tipo = S.tema = S.per = ""; $("#q").value = ""; render(); };
    $("#fb").onclick = () => $("#fb").setAttribute("aria-expanded", $("#fp").classList.toggle("open"));

    grid.addEventListener("click", e => {
      const o = e.target.closest(".open"), a = e.target.closest("[data-act]");
      if (o) { viaClick = true; location.hash = o.dataset.id; }
      else if (a) {
        const it = D.find(i => i.id === decodeURIComponent(a.dataset.id));
        a.dataset.act === "cite" ? copy(citacao(it), "Citação copiada") : copy(url(it), "Link copiado");
      }
    });
    mt.addEventListener("click", e => {
      const b = e.target.closest("[data-a]"); if (!b || !cur) return;
      if (b.dataset.a === "cite") { const c = $("#ct"); c.textContent = citacao(cur); c.hidden = false; copy(c.textContent, "Citação copiada"); }
      else if (b.dataset.a === "link") copy(url(cur), "Link copiado");
      else toast("Em breve: abre a camada deste mapa no WebMap");
    });

    addEventListener("hashchange", route);
    dlg.addEventListener("close", () => document.documentElement.classList.remove("ico-lock"));
    dlg.addEventListener("cancel", e => { e.preventDefault(); back(); });
    $("#bk").onclick = back; $("#pv").onclick = () => go(-1); $("#nx").onclick = () => go(1);

    $("#zi").onclick = () => zs(1.5); $("#zo").onclick = () => zs(1 / 1.5);
    $("#zr").onclick = () => { V = { s: 1, x: 0, y: 0 }; ap(); };
    const ps = new Map(); let d0 = 1, s0 = 1;
    const dist = () => { const [a, b] = [...ps.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; };
    vw.addEventListener("pointerdown", e => { if (e.pointerType === "mouse" && e.button !== 0) return; vw.style.cursor = "grabbing"; vw.setPointerCapture(e.pointerId); ps.set(e.pointerId, [e.clientX, e.clientY]); if (ps.size === 2) { d0 = dist(); s0 = V.s; } });
    vw.addEventListener("pointermove", e => {
      const p = ps.get(e.pointerId); if (!p) return;
      if (ps.size === 2) { ps.set(e.pointerId, [e.clientX, e.clientY]); V.s = Math.min(5, Math.max(1, s0 * dist() / d0)); }
      else { if (V.s > 1) { V.x += e.clientX - p[0]; V.y += e.clientY - p[1]; } ps.set(e.pointerId, [e.clientX, e.clientY]); }
      ap();
    });
    ["pointerup", "pointercancel"].forEach(n => vw.addEventListener(n, e => { ps.delete(e.pointerId); vw.style.cursor = ""; }));
    vw.addEventListener("dragstart", e => e.preventDefault());
    vw.addEventListener("wheel", e => { e.preventDefault(); zs(e.deltaY < 0 ? 1.15 : 1 / 1.15); }, { passive: false });
  }

  function init(j) {
    D = (j.itens || j.imagens || []).map(norm);
    const tipos = [...new Set(D.map(i => i.tipo))], temas = [...new Set(D.flatMap(i => i.temas))].sort();
    mk($("#c-tipo"), tipos.map(t => [t, t]), "tipo");
    mk($("#c-tema"), temas.map(t => [t, t]), "tema");
    mk($("#c-per"), P.filter(([l, v]) => { const [a, b] = v.split("-").map(Number); return D.some(i => i.ano && i.ano >= a && i.ano <= b); }), "per");
    bind(); render(); route();
  }

  function falha(err) {
    console.error("Erro ao carregar o catálogo:", err);
    $("#cnt").textContent = "";
    grid.innerHTML = `<p class="empty">Não foi possível carregar o acervo. Tente novamente mais tarde.<br><small>Detalhe técnico: ${err.message}</small></p>`;
  }

  // Prioridade: data/catalogo.js (window.CATALOGO, funciona sem servidor); senão, data/catalogo.json
  try {
    if (window.CATALOGO) init(window.CATALOGO);
    else fetch(DATA).then(r => { if (!r.ok) throw new Error("arquivo " + DATA + " não encontrado (erro " + r.status + ")"); return r.json(); }).then(init).catch(falha);
  } catch (err) { falha(err); }
})();