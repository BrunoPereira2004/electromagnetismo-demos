/* Vista por secciones de index.html: una pregunta por pantalla, pasos desplegables y herramientas al costado.
   El texto vive en index.html; acá solo se lo reordena. Si algo falla, queda la página corrida de siempre. */
(function () {
  "use strict";
  var LAST = "em2026-ultima", ALL = "em2026-todos-abiertos", REP = "em2026-repaso-v1";
  // Herramientas que una pregunta usa sin nombrarlas en el texto
  var EXTRA = { 3: ["H12"], 13: ["H13"], 20: ["H2"], 25: ["H9"], 27: ["H12"], 32: ["H15"], 41: ["H9", "H12"] };
  var D, side, view, tools, bar, shade, cur = { q: null, sec: 0 };
  var el = EM.el;
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function allOpen() { return get(ALL) === "1"; }
  function status(q) {
    var s; try { s = JSON.parse(get(REP)).cards[q]; } catch (e) {}
    return !s ? ["", ""] : s.last === 0 ? ["d0", "no salió"] : s.last === 1 ? ["d1", "a medias"] : ["d2", "salió"];
  }

  /* ---------- Armazón ---------- */
  function shell() {
    document.querySelector("main").remove();
    bar = el("header", "bar",
      '<button type="button" id="bQ" aria-label="Lista de preguntas">&#9776;<span> Preguntas</span></button><div class="bar-t" id="barT"></div><button type="button" id="bT">Herramientas</button>');
    var lay = el("div", "layout");
    side = el("nav", "side"); side.setAttribute("aria-label", "Preguntas");
    view = el("main", "view"); tools = el("aside", "tools"); tools.setAttribute("aria-label", "Herramientas de esta pregunta");
    lay.appendChild(side); lay.appendChild(view); lay.appendChild(tools);
    shade = el("div", "shade");
    document.body.appendChild(bar); document.body.appendChild(lay); document.body.appendChild(shade);
    document.getElementById("bQ").onclick = function () { drawer("side"); };
    document.getElementById("bT").onclick = function () { drawer("tools"); };
    shade.onclick = function () { drawer(null); };
  }
  function drawer(w) {
    side.classList.toggle("on", w === "side"); tools.classList.toggle("on", w === "tools"); shade.classList.toggle("on", !!w);
    if (w === "side") { var a = side.querySelector(".cur"); if (a) a.scrollIntoView({ block: "center" }); }
  }
  function drawSide() {
    var h = '<div class="side-x"><a href="#indice">Inicio</a><a href="#herramientas">Herramientas</a><a href="repaso.html">Tarjetas</a></div>';
    D.topics.forEach(function (t) {
      h += "<h3>" + t.name + "</h3>";
      t.items.forEach(function (i) { h += '<a class="sq" data-q="' + i.q + '" href="#q' + i.q + '"><b>' + i.q + "</b><span>" + D.qs[i.q].title + "</span></a>"; });
    });
    side.innerHTML = h; EM.math(side);
  }
  function markSide() {
    side.querySelectorAll(".sq").forEach(function (a) {
      var s = status(a.dataset.q); a.className = "sq " + s[0] + (+a.dataset.q === cur.q ? " cur" : ""); a.title = s[1] ? "En las tarjetas: " + s[1] : "";
    });
    var a = side.querySelector(".cur");
    if (a && side.scrollHeight > side.clientHeight) side.scrollTop = a.offsetTop - side.clientHeight / 3;
  }

  /* ---------- Inicio y herramientas ---------- */
  function home() {
    var last = +get(LAST), h = '<h1>Electromagnetismo 2026</h1><p class="sub">Las 46 demostraciones del examen teórico, cotejadas con Griffiths (3.ª ed.).</p><div class="acts">' +
      (last && D.qs[last] ? '<a class="btn pri" href="#q' + last + '">Seguir con la ' + last + "</a>" : '<a class="btn pri" href="#q1">Empezar por la 1</a>') +
      '<a class="btn" href="repaso.html">Repasar con tarjetas</a><a class="btn" href="#herramientas">Todas las herramientas</a></div><div class="topics">';
    D.topics.forEach(function (t) {
      h += '<section class="topic"><h3>' + t.name + "</h3>";
      t.items.forEach(function (i) { var s = status(i.q); h += '<a class="sq ' + s[0] + '" href="#q' + i.q + '"><b>' + i.q + "</b><span>" + D.qs[i.q].title + "</span></a>"; });
      h += "</section>";
    });
    h += '</div><p class="sub">El color del número muestra cómo te fue en las tarjetas: verde salió, amarillo a medias, rojo no salió.</p>' +
      '<p class="sub">Si algo no coincide con lo que dio el profesor en clase, gana el profesor. En las referencias al libro, la página del PDF va 17 por delante.</p>';
    view.innerHTML = h; EM.math(view);
  }
  function toolsPage() {
    view.innerHTML = '<h1>Herramientas matemáticas</h1><p class="sub">En cada pregunta aparecen solas las que usa. Acá están todas.</p><div class="tgrid">' +
      EM.sortTools(Object.keys(D.tools)).map(function (id) { return EM.toolHtml(id); }).join("") + "</div>";
    EM.link(view); EM.math(view);
  }

  /* ---------- Pregunta ---------- */
  function secs(Q) { return Q.sections.concat([{ title: "Idea clave y libro", end: true, items: [{ type: "html", html: Q.end }] }]); }
  function question(q, sec) {
    var Q = D.qs[q], S = secs(Q);
    cur = { q: q, sec: Math.min(sec || 0, S.length - 1) };
    put(LAST, q);
    view.innerHTML = '<p class="crumb">' + Q.topic + ' · pregunta ' + q + ' de 46</p><h1 class="qt">' + Q.title + '</h1><div class="box enunciado">' + Q.enun + "</div>" +
      '<div class="tabs" role="tablist"></div><div id="sec"></div>' +
      '<div class="foot">' + (D.qs[q - 1] ? '<a class="btn" href="#q' + (q - 1) + '">&larr; Pregunta ' + (q - 1) + "</a>" : "<span></span>") +
      '<a class="btn" href="repaso.html#q' + q + '">Practicarla con la tarjeta</a>' +
      (D.qs[q + 1] ? '<a class="btn" href="#q' + (q + 1) + '">Pregunta ' + (q + 1) + " &rarr;</a>" : "<span></span>") + "</div>";
    var tabs = view.querySelector(".tabs");
    S.forEach(function (s, i) {
      var b = el("button", "tab", s.title); b.type = "button"; b.setAttribute("role", "tab");
      b.onclick = function () { go(i); }; tabs.appendChild(b);
    });
    document.getElementById("barT").innerHTML = q + " · " + Q.title;
    EM.math(view); EM.math(bar);
    drawTools(Q); section(cur.sec);
  }
  function go(i, keepTop) {
    history.replaceState(null, "", "#q" + cur.q + (i ? "/" + (i + 1) : ""));
    section(i);
    if (!keepTop) { var t = view.querySelector(".tabs"); if (t.getBoundingClientRect().top < 60) t.scrollIntoView({ block: "start" }); }
  }
  function section(i) {
    cur.sec = i;
    var Q = D.qs[cur.q], S = secs(Q), s = S[i], box = document.getElementById("sec");
    view.querySelectorAll(".tab").forEach(function (b, j) {
      b.classList.toggle("on", j === i); b.setAttribute("aria-selected", j === i);
      if (j === i && b.parentNode.scrollWidth > b.parentNode.clientWidth) b.parentNode.scrollLeft = b.offsetLeft - 20;
    });
    box.innerHTML = "";
    var steps = s.items.filter(function (x) { return x.type === "step"; });
    if (steps.length > 1) {
      var lab = el("label", "all", '<input type="checkbox"' + (allOpen() ? " checked" : "") + "> Abrir todos los pasos");
      lab.firstChild.onchange = function () { put(ALL, this.checked ? "1" : "0"); section(cur.sec); };
      box.appendChild(lab);
    }
    var cards = [];
    s.items.forEach(function (it) {
      if (it.type === "html") {
        var last = box.lastChild;                           // párrafos y fórmulas sueltas, juntos
        if (!last || !last.classList || !last.classList.contains("free")) { last = el("div", "free"); box.appendChild(last); }
        last.insertAdjacentHTML("beforeend", it.html + "\n"); return;
      }
      var c = el("article", "card"), h = el("div", "card-h");
      var b = el("button", "card-b", '<span class="n">' + it.n + '</span><span class="ct">' + it.title + "</span>"); b.type = "button";
      h.appendChild(b);
      var ids = EM.toolsIn("<p>" + it.title + "</p>" + it.body), chips = el("div", "chips");
      ids.forEach(function (id) { var r = el("button", "ref ref-tool", id); r.type = "button"; r.dataset.ref = id; chips.appendChild(r); });
      if (ids.length) h.appendChild(chips);
      var body = el("div", "card-c", it.body); EM.link(body, { q: cur.q, sec: i });
      c.appendChild(h); c.appendChild(body); c._ids = ids;
      var k = cards.length; cards.push(c);
      b.onclick = function () { openCard(cards, c.classList.contains("open") ? -1 : k, false); };
      if (k < steps.length - 1 && !allOpen()) body.appendChild(nextBtn("Siguiente paso", function () { openCard(cards, k + 1, true); }));
      box.appendChild(c);
    });
    box.querySelectorAll(".free").forEach(function (f) { EM.link(f, { q: cur.q, sec: i }); });
    if (i < S.length - 1) { var nb = nextBtn("", function () { go(i + 1); }); nb.firstChild.innerHTML = "Seguir con: " + S[i + 1].title + " &rarr;"; nb.classList.add("sec-next"); box.appendChild(nb); }
    EM.math(box);
    if (allOpen()) { cards.forEach(function (c) { c.classList.add("open"); c.querySelector(".card-b").setAttribute("aria-expanded", "true"); }); mark([]); }
    else openCard(cards, 0, false);
  }
  function nextBtn(t, f) { var d = el("div", "nx"), b = el("button", "btn pri", t + " &darr;"); b.type = "button"; b.onclick = f; d.appendChild(b); return d; }
  function openCard(cards, k, scroll) {
    if (allOpen()) { if (cards[k]) cards[k].classList.add("open"); return; }
    cards.forEach(function (c, j) { c.classList.toggle("open", j === k); c.querySelector(".card-b").setAttribute("aria-expanded", j === k); });
    mark(cards[k] ? cards[k]._ids : []);
    if (scroll && cards[k]) cards[k].scrollIntoView({ block: "start" });
  }

  /* ---------- Panel de herramientas ---------- */
  function drawTools(Q) {
    var ids = {}, html = "<p>" + Q.enun + "</p>" + Q.pre + Q.sol;
    EM.toolsIn(html).concat(EXTRA[Q.q] || []).forEach(function (x) { ids[x] = 1; });
    ids = EM.sortTools(Object.keys(ids));
    var qs = EM.questionsIn(Q.pre, Q.q), h = '<div class="tools-h"><b>A mano en la ' + Q.q + '</b><button type="button" class="pop-x" aria-label="Cerrar">&times;</button></div>';
    if (Q.pre) h += '<div class="need"><b>Lo que necesitás antes:</b> ' + Q.pre + "</div>";
    if (ids.length) h += "<h3>Herramientas</h3>" + ids.map(function (id) { return EM.toolHtml(id); }).join("");
    if (qs.length) h += "<h3>Resultados de otras preguntas</h3>" + qs.map(function (q) {
      return '<details class="tool"><summary><b>' + q + "</b> · " + D.qs[q].title + "</summary>" + EM.resultHtml(q) + '<p><a href="#q' + q + '">Abrir la pregunta ' + q + "</a></p></details>";
    }).join("");
    tools.innerHTML = h; EM.link(tools, { q: Q.q }); EM.math(tools); tools.scrollTop = 0;
    tools.querySelector(".pop-x").onclick = function () { drawer(null); };
    document.getElementById("bT").textContent = ids.length ? "Herramientas (" + ids.length + ")" : "A mano";
  }
  function mark(ids) {
    var first = null;
    tools.querySelectorAll(".tool[data-tool]").forEach(function (t) { var on = ids.indexOf(t.dataset.tool) >= 0; t.classList.toggle("now", on); if (on && !first) first = t; });
    if (first && getComputedStyle(tools).position === "sticky") tools.scrollTop = first.offsetTop - 60;
  }

  /* ---------- Rutas: #q5, #q5/2, #herramientas, #indice ---------- */
  function route() {
    var m = location.hash.match(/^#q(\d+)(?:\/(\d+))?$/);
    EM.close(); drawer(null);
    if (m && D.qs[+m[1]]) { document.body.className = "in-q"; question(+m[1], m[2] ? +m[2] - 1 : 0); }
    else {
      cur = { q: null, sec: 0 }; document.body.className = "in-home" + (location.hash === "#herramientas" ? " in-ref" : ""); tools.innerHTML = "";
      document.getElementById("barT").textContent = "Electromagnetismo 2026";
      if (location.hash === "#herramientas") toolsPage(); else home();
    }
    markSide(); window.scrollTo(0, 0);
  }

  document.addEventListener("DOMContentLoaded", function () {
    var backup = document.body.innerHTML;
    try {
      D = EM.parse(document);
      if (Object.keys(D.qs).length !== 46) throw new Error("faltan preguntas");
      if ("scrollRestoration" in history) history.scrollRestoration = "manual";
      shell(); drawSide(); route();
      window.addEventListener("hashchange", route);
      document.addEventListener("keydown", function (e) { if (e.key === "Escape") drawer(null); });
    } catch (e) {
      console.error(e); document.body.innerHTML = backup; document.body.className = ""; EM.math(document.body);
    }
    document.documentElement.classList.remove("wait");
  });
})();
