/* Código compartido por index.html (demostraciones) y repaso.html (tarjetas):
   lee las preguntas y herramientas, convierte «H3», «pregunta 2», «paso 4»… en enlaces y los abre en una ventanita. */
(function () {
  "use strict";
  var EM = window.EM = {};

  /* ---------- Fórmulas ---------- */
  EM.katex = {
    delimiters: [{ left: "$$", right: "$$", display: true }, { left: "\\(", right: "\\)", display: false }],
    macros: {
      "\\sr": "\\boldsymbol{\\mathscr{R}}", "\\srh": "\\hat{\\boldsymbol{\\mathscr{R}}}", "\\srm": "\\mathscr{R}",
      "\\E": "\\mathbf{E}", "\\B": "\\mathbf{B}", "\\F": "\\mathbf{F}", "\\r": "\\mathbf{r}", "\\rp": "\\mathbf{r}'",
      "\\da": "\\,d\\mathbf{a}", "\\dl": "\\,d\\mathbf{l}", "\\eo": "\\varepsilon_0", "\\kc": "\\dfrac{1}{4\\pi\\varepsilon_0}"
    },
    throwOnError: false
  };
  EM.math = function (el) { if (window.renderMathInElement) renderMathInElement(el, EM.katex); };

  /* ---------- Utilidades ---------- */
  function esc(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function nodeHtml(n) { return n.nodeType === 1 ? n.outerHTML : n.nodeType === 3 ? esc(n.nodeValue) : ""; }
  function has(n, c) { return n.nodeType === 1 && n.classList.contains(c); }
  function blank(n) { return n.nodeType === 8 || (n.nodeType === 3 && !n.nodeValue.trim()); }
  EM.el = function (tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  /* ---------- Lectura del documento ---------- */
  var DATA = EM.data = { topics: [], qs: {}, tools: {} };

  function parseStep(div) {
    var c = div.cloneNode(true), n = c.querySelector(".n"), num = n ? n.textContent.trim() : "";
    if (n) n.remove();
    var p = c.querySelector("p"), title = "";
    var first = p && Array.prototype.filter.call(p.childNodes, function (x) { return !blank(x); })[0];
    if (first && first.nodeName === "B") {
      title = first.innerHTML.trim();
      if (/[.:]$/.test(title)) {                 // título suelto: se saca del texto para no repetirlo
        first.remove();
        if (!p.textContent.trim()) p.remove(); else p.innerHTML = p.innerHTML.replace(/^\s+/, "");
        title = title.replace(/[.:]$/, "");
      }
    }
    return { type: "step", n: num, title: title || "Paso " + num, body: c.innerHTML };
  }

  function parseQuestion(h, topic) {
    var q = +h.id.slice(1), h2 = h.cloneNode(true);
    h2.querySelectorAll(".top").forEach(function (a) { a.remove(); });
    var Q = { q: q, title: h2.innerHTML.trim().replace(/^\d+\s*·\s*/, ""), topic: topic, enun: "", pre: "", sections: [], end: [], sol: "" };
    var nodes = [], all = [];
    for (var n = h.nextSibling; n && n.nodeName !== "H2"; n = n.nextSibling) {
      if (blank(n)) continue;
      if (has(n, "sub") && n.querySelector("a[href='#indice']")) continue;         // marcador de fin de página
      if (has(n, "enunciado") && !Q.enun) { Q.enun = n.innerHTML; continue; }      // solo el primero es el enunciado
      all.push(nodeHtml(n));
      if (has(n, "pre") && !Q.pre) { Q.pre = n.innerHTML; continue; }
      nodes.push(n);
    }
    Q.sol = all.join("\n");
    // Cierre: desde la idea clave, si después no hay más pasos ni secciones
    var k = -1, lastBody = -1;
    nodes.forEach(function (x, i) { if (has(x, "key") && k < 0) k = i; if (has(x, "step") || x.nodeName === "H3") lastBody = i; });
    var end = [];
    if (k > lastBody) { end = nodes.slice(k); nodes = nodes.slice(0, k); }
    else { end = nodes.filter(function (x) { return has(x, "key") || has(x, "libro"); }); nodes = nodes.filter(function (x) { return end.indexOf(x) < 0; }); }
    Q.end = end.map(nodeHtml).join("\n");
    var cur = null;
    nodes.forEach(function (x) {
      if (x.nodeName === "H3") { cur = { title: x.innerHTML.trim(), items: [] }; Q.sections.push(cur); return; }
      if (!cur) { cur = { title: "", items: [] }; Q.sections.push(cur); }
      cur.items.push(has(x, "step") ? parseStep(x) : { type: "html", html: nodeHtml(x) });
    });
    if (Q.sections[0] && !Q.sections[0].title)
      Q.sections[0].title = Q.sections[0].items.some(function (i) { return i.type === "step"; }) ? "Demostración" : "Planteo";
    // Resultados recuadrados, para mostrarlos cuando otra pregunta los cita
    var seen = {};
    Q.results = (Q.sol.match(/\$\$(?:(?!\$\$)[\s\S])*\\boxed(?:(?!\$\$)[\s\S])*\$\$/g) || []).filter(function (f) { var d = !seen[f]; seen[f] = 1; return d; });
    var key = end.filter(function (x) { return has(x, "key"); })[0];
    Q.key = key ? key.innerHTML : "";
    return Q;
  }

  function parseTools(h) {
    var cur = null;
    for (var n = h.nextSibling; n && n.nodeName !== "H2"; n = n.nextSibling) {
      if (blank(n)) continue;
      if (n.nodeName === "H4") {
        var m = n.innerHTML.match(/^\s*(H\d+|C)\s*·\s*([\s\S]*)$/);
        cur = m ? { id: m[1], title: m[2].trim(), main: "", more: "" } : null;
        if (cur) DATA.tools[cur.id] = cur;
        continue;
      }
      if (!cur) continue;
      var parts = n.nodeType === 3 ? (n.nodeValue.match(/\$\$[\s\S]*?\$\$/g) || [n.nodeValue]).map(esc) : [nodeHtml(n)];
      parts.forEach(function (p) {
        if (!cur.main && /^\s*\$\$/.test(p)) cur.main = p; else cur.more += p + "\n";
      });
    }
    Object.keys(DATA.tools).forEach(function (id) {       // sin fórmula destacada: el primer párrafo hace de enunciado
      var t = DATA.tools[id];
      if (!t.main) { var d = EM.el("div", "", t.more), p = d.firstElementChild; if (p) { t.main = p.outerHTML; p.remove(); t.more = d.innerHTML; } }
      t.more = t.more.trim();
    });
  }

  EM.parse = function (doc) {
    var topicOf = {}, cur = null;
    doc.querySelectorAll("nav.toc h3, nav.toc a[href^='#q']").forEach(function (e) {
      if (e.nodeName === "H3") { var t = e.textContent.trim(); if (t !== "Índice") { cur = { name: t, items: [] }; DATA.topics.push(cur); } }
      else if (cur) { var q = +e.getAttribute("href").slice(2); topicOf[q] = cur.name; cur.items.push({ q: q, html: e.innerHTML }); }
    });
    parseTools(doc.getElementById("herramientas"));
    doc.querySelectorAll("h2[id^='q']").forEach(function (h) {
      if (/^q\d+$/.test(h.id)) { var Q = parseQuestion(h, topicOf[+h.id.slice(1)] || ""); DATA.qs[Q.q] = Q; }
    });
    return DATA;
  };

  /* ---------- Referencias: H3, pregunta 2, paso 4, «Stokes»… ---------- */
  var WORDS = [
    ["reglas? del producto|por partes", "H11"], ["teorema de la divergencia", "H2"], ["Stokes", "H3"], ["ángulo sólido", "H10"],
    ["producto mixto", "H15"], ["rotor de un gradiente|divergencia de un rotor|divergencia de un gradiente", "H12"],
    ["polinomios de Legendre|Legendre|truco de Fourier|integrales de senos", "H14"], ["en esféricas|coordenadas esféricas", "H13"], ["Taylor|binomial", "H16"]
  ];
  var WORDS_RX = WORDS.map(function (w) { return { rx: new RegExp("^(?:" + w[0] + ")$", "i"), id: w[1] }; });
  function refRx() {
    return new RegExp("\\bH(\\d{1,2})\\b|\\((C)\\)|pregunta (\\d+), paso (\\d+)|(preguntas? )(\\d+(?:\\s*(?:,|y|–)\\s*\\d+)*)|(pasos? )(\\d+(?:\\s*(?:y|–)\\s*\\d+)*)|(" +
      WORDS.map(function (w) { return w[0]; }).join("|") + ")", "gi");
  }
  function splitMath(s) { return s.split(/(\$\$[\s\S]*?\$\$|\\\([\s\S]*?\\\))/); }   // impares = fórmulas
  function wordTool(w) { for (var i = 0; i < WORDS_RX.length; i++) if (WORDS_RX[i].rx.test(w)) return WORDS_RX[i].id; return null; }

  // Herramientas citadas en un trozo de HTML
  EM.toolsIn = function (html) {
    var d = EM.el("div", "", html), out = {};
    d.querySelectorAll(".libro").forEach(function (x) { x.remove(); });
    splitMath(d.textContent).forEach(function (s, i) {
      if (i % 2) return;
      var rx = refRx(), m;
      while ((m = rx.exec(s))) { var id = m[1] ? "H" + m[1] : m[2] ? "C" : m[9] ? wordTool(m[9]) : null; if (id && DATA.tools[id]) out[id] = 1; }
    });
    return EM.sortTools(Object.keys(out));
  };
  EM.sortTools = function (a) { return a.sort(function (x, y) { return (x === "C" ? 0 : +x.slice(1)) - (y === "C" ? 0 : +y.slice(1)); }); };
  EM.questionsIn = function (html, self) {
    var d = EM.el("div", "", html), out = [];
    splitMath(d.textContent).forEach(function (s, i) {
      if (i % 2) return;
      var rx = refRx(), m;
      while ((m = rx.exec(s))) (m[3] ? [m[3]] : m[5] ? m[6].replace(/(\d+)–(\d+)/g, function (_, a, b) {      // «10–12» incluye la 11
        for (var r = [], k = +a; k <= +b; k++) r.push(k); return r.join(","); }).match(/\d+/g) : []).forEach(function (x) { x = +x; if (x !== self && DATA.qs[x] && out.indexOf(x) < 0) out.push(x); });
    });
    return out;
  };

  function ref(text, kind, id) {
    var b = document.createElement("button"); b.type = "button"; b.className = "ref ref-" + kind; b.textContent = text; b.dataset.ref = id; return b;
  }
  // ctx = {q, sec}: en qué pregunta y sección estamos (para resolver «paso 4»)
  EM.link = function (root, ctx) {
    ctx = ctx || {};
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), list = [], t, used = {};
    while ((t = w.nextNode())) if (!t.parentElement.closest("a,button,summary,.libro,.katex,.hid")) list.push(t);
    list.forEach(function (node) {
      var block = node.parentElement.closest("p,li,.box,td") || node.parentElement;
      var blockTxt = block.textContent, frag = document.createDocumentFragment(), changed = false;
      splitMath(node.nodeValue).forEach(function (s, i) {
        if (i % 2) { frag.appendChild(document.createTextNode(s)); return; }
        var rx = refRx(), m, last = 0;
        function put(txt) { if (txt) frag.appendChild(document.createTextNode(txt)); }
        while ((m = rx.exec(s))) {
          var add = [];
          if (m[1] || m[2]) { var id = m[1] ? "H" + m[1] : "C"; if (DATA.tools[id]) add.push(ref(m[0], "tool", id)); }
          else if (m[3]) add.push(ref(m[0], "q", "s" + m[3] + "-" + m[4]));
          else if (m[5] || m[7]) {
            var isQ = !!m[5], body = isQ ? m[6] : m[8];
            if (isQ || ctx.q) body.split(/(\d+)/).forEach(function (x, j) {
              var label = (j === 1 ? (m[5] || m[7]) : "") + x;
              if (j % 2 === 0) { if (x) add.push(document.createTextNode(x)); }
              else add.push(isQ ? ref(label, "q", "q" + x) : ref(label, "q", "s" + ctx.q + "-" + x + "-" + (ctx.sec == null ? "" : ctx.sec)));
            });
          } else if (m[9]) {
            var wt = wordTool(m[9]);      // una vez por bloque, y no si ya está el número al lado
            if (wt && DATA.tools[wt] && !used[wt] && !node.parentElement.closest('[data-tool="' + wt + '"]') && !new RegExp("\\b" + wt + "\\b").test(blockTxt)) { used[wt] = 1; add.push(ref(m[0], "word", wt)); }
          }
          if (!add.length) continue;
          put(s.slice(last, m.index)); add.forEach(function (x) { frag.appendChild(x); });
          last = m.index + m[0].length; changed = true;
        }
        put(s.slice(last));
      });
      if (changed) node.parentNode.replaceChild(frag, node);
    });
  };

  /* ---------- Contenido de una referencia ---------- */
  EM.toolHtml = function (id, open) {
    var t = DATA.tools[id];
    return '<div class="tool" data-tool="' + id + '"><div class="tool-h"><span class="hid">' + id + "</span> " + t.title + "</div>" + t.main +
      (t.more ? "<details" + (open ? " open" : "") + "><summary>Explicación</summary>" + t.more + "</details>" : "") + "</div>";
  };
  EM.resultHtml = function (q) {
    var Q = DATA.qs[q];
    return (Q.results.length ? Q.results.join("\n") : "") + (Q.key ? '<div class="box key">' + Q.key + "</div>" : "");
  };
  function content(id) {
    var m, page = /repaso/.test(location.pathname) ? "index.html" : "", tgt = page ? ' target="_blank" rel="noopener"' : "";
    if (DATA.tools[id]) return { title: '<span class="hid">' + id + "</span> " + DATA.tools[id].title, html: EM.toolHtml(id, true), ctx: {} };
    if ((m = id.match(/^q(\d+)$/)) && DATA.qs[m[1]])
      return { title: "Pregunta " + m[1] + " · " + DATA.qs[m[1]].title, html: EM.resultHtml(m[1]) + '<p><a class="go" href="' + page + "#q" + m[1] + '"' + tgt + ">Abrir la pregunta " + m[1] + " completa</a></p>", ctx: { q: +m[1] } };
    if ((m = id.match(/^s(\d+)-(\d+)(?:-(\d*))?$/)) && DATA.qs[m[1]]) {
      var Q = DATA.qs[m[1]], found = null, order = Q.sections.slice();
      if (m[3]) order.unshift(Q.sections[+m[3]]);
      order.forEach(function (s) { s && s.items.forEach(function (i) { if (!found && i.type === "step" && i.n === m[2]) found = i; }); });
      if (found) return { title: "Pregunta " + m[1] + ", paso " + m[2] + " · " + found.title, html: found.body, ctx: { q: +m[1] } };
    }
    return null;
  }

  /* ---------- Ventanita ---------- */
  var pop, back, stack = [], opener = null;
  function build() {
    if (pop) return;
    back = EM.el("div", "pop-back"); pop = EM.el("div", "pop"); pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", "Consulta rápida");
    document.body.appendChild(back); document.body.appendChild(pop);
    back.onclick = EM.close;
  }
  function draw() {
    var c = content(stack[stack.length - 1]);
    pop.innerHTML = "";
    var h = EM.el("div", "pop-h");
    if (stack.length > 1) { var b = EM.el("button", "pop-b", "&larr; Volver"); b.type = "button"; b.onclick = function () { stack.pop(); draw(); }; h.appendChild(b); }
    h.appendChild(EM.el("div", "pop-t", c.title || ""));
    var x = EM.el("button", "pop-x", "&times;"); x.type = "button"; x.setAttribute("aria-label", "Cerrar"); x.onclick = EM.close; h.appendChild(x);
    var body = EM.el("div", "pop-c", c.html);
    EM.link(body, c.ctx); pop.appendChild(h); pop.appendChild(body); EM.math(pop);
    pop.scrollTop = 0; x.focus({ preventScroll: true });
  }
  EM.open = function (id, anchor) {
    if (!content(id)) return;
    build();
    if (anchor && pop.contains(anchor)) stack.push(id); else { stack = [id]; opener = anchor || null; }
    pop.classList.add("on"); back.classList.add("on"); draw();
    if (anchor && !pop.contains(anchor) && innerWidth > 700) {       // en pantalla grande, al lado de lo que tocaste
      var r = anchor.getBoundingClientRect(), w = pop.offsetWidth, hh = pop.offsetHeight;
      var top = r.bottom + 8 + hh < innerHeight ? r.bottom + 8 : Math.max(10, r.top - hh - 8);
      pop.style.left = Math.max(10, Math.min(r.left - 30, innerWidth - w - 14)) + "px";
      pop.style.top = Math.min(top, Math.max(10, innerHeight - hh - 10)) + "px";
    } else if (innerWidth <= 700) { pop.style.left = pop.style.top = ""; }
  };
  EM.isOpen = function () { return !!pop && pop.classList.contains("on"); };
  EM.close = function () {
    if (!EM.isOpen()) return;
    pop.classList.remove("on"); back.classList.remove("on"); stack = [];
    if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
  };
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-ref]");
    if (b) { e.preventDefault(); EM.open(b.dataset.ref, b); return; }
    if (e.target.closest && e.target.closest(".pop a.go")) EM.close();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && EM.isOpen()) { e.stopImmediatePropagation(); EM.close(); } }, true);
})();
