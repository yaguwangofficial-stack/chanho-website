/* Shared renderer for the public site and the admin preview.
   ChanhoSite.mount(rootEl, content) renders the hub (no hash), #me or #work.

   Motion rules (see README "Design system"):
   - Every animation runs on a spring (Motion.spring). Springs keep their velocity,
     so any animation can be grabbed or reversed half way. No fixed-time transitions.
   - Kinetic type: hub headline only. Stagger: lists and cards entering.
   - Morph: copy buttons (button -> spinner -> check). Rolling numbers: stats.
   - Shared element: service / portfolio card -> detail sheet (drag down to close).
   - prefers-reduced-motion: every spring jumps straight to its end value. */
(function () {
  var FONT_CSS = {
    base: "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css",
    extra: "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&family=Anton&family=Bebas+Neue&display=swap"
  };
  /* display font presets: family, letter-case, tracking, weight.
     Default uses the platform UI font (SF Pro on Apple devices), Pretendard elsewhere. */
  var SYS = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Pretendard Variable", Pretendard, "Helvetica Neue", sans-serif';
  var FONTS = {
    "Pretendard": [SYS, "none", "-0.025em", "700"],
    "Cormorant Garamond": ['"Cormorant Garamond", Georgia, serif', "none", "-0.01em", "600"],
    "Anton": ['"Anton", Impact, sans-serif', "uppercase", "0", "400"],
    "Bebas Neue": ['"Bebas Neue", Impact, sans-serif', "uppercase", "0.01em", "400"]
  };
  /* automatic section labels. Shown only when the editor typed a custom one. */
  var TAGS = { now: "NOW", links: "SOCIAL", list: "THE LIST", promos: "CODES", gallery: "WATCH", stats: "NUMBERS", services: "SERVICES", timeline: "RESUME", text: "NOTE", contact: "CONTACT" };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function tidy(s) { return String(s == null ? "" : s).replace(/[ \t]+/g, " ").replace(/ *\n */g, "\n").trim(); }
  function safeUrl(u) {
    u = String(u || "").trim();
    if (!u) return "";
    if (/^(https?:|mailto:|tel:)/i.test(u) || /^#[\w-]+$/.test(u) || /^[\w./-]+$/.test(u) || /^data:image\//i.test(u)) return u;
    if (/^[\w-]+(\.[\w-]+)+/.test(u)) return "https://" + u;
    return "";
  }
  function ph(item) { return item && item.placeholder ? " ph-mark" : ""; }
  function link(url, cls, inner, extra) {
    var u = safeUrl(url);
    if (!u) return '<div class="' + cls + '"' + (extra || "") + ">" + inner + "</div>";
    var ext = /^https?:/i.test(u) ? ' target="_blank" rel="noopener"' : "";
    return '<a class="' + cls + '" href="' + esc(u) + '"' + ext + (extra || "") + ">" + inner + "</a>";
  }
  var CHEV = '<svg class="chev" viewBox="0 0 8 14" aria-hidden="true"><path d="M1 1l6 6-6 6"/></svg>';
  var OUT = '<svg class="chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 9l6-6M4 3h5v5"/></svg>';
  var PLUS = '<svg class="plus" viewBox="0 0 14 14" aria-hidden="true"><path d="M7 1v12M1 7h12"/></svg>';
  function arrowFor(u) { u = safeUrl(u); return !u ? "" : /^https?:/i.test(u) ? OUT : CHEV; }

  function head(s) {
    var t = tidy(s.tag), title = tidy(s.title);
    var custom = t && t.toUpperCase() !== String(TAGS[s.type] || "") && t.toUpperCase() !== title.toUpperCase();
    if (!title && !custom) return "";
    return '<header class="sec-head rv">' + (custom ? '<p class="sec-eyebrow">' + esc(t) + "</p>" : "") +
      (title ? '<h2 class="sec-title">' + esc(title) + "</h2>" : "") + "</header>";
  }
  function open(s, cls) { return '<section class="sec ' + (cls || "") + '" id="s-' + esc(s.id) + '"><div class="wrap">'; }
  var close = "</div></section>";

  /* rolling number: digits become columns that spring into place */
  function rolling(v) {
    v = tidy(v);
    if (!/\d/.test(v)) return esc(v);
    return '<span class="roll" aria-label="' + esc(v) + '">' + v.split("").map(function (ch) {
      if (!/\d/.test(ch)) return '<span aria-hidden="true">' + esc(ch) + "</span>";
      return '<span class="roll-d" aria-hidden="true" data-d="' + ch + '"><span class="roll-col">0 1 2 3 4 5 6 7 8 9</span></span>';
    }).join("") + "</span>";
  }

  var R = {
    hero: function (s, c) {
      var av = safeUrl((c.profile && c.profile.avatar) || (c.hub && c.hub.avatar));
      return '<section class="hero' + ph(s) + '" id="s-' + esc(s.id) + '"><div class="wrap">' +
        (av ? '<img class="avatar rv" src="' + esc(av) + '" alt="">' : "") +
        (s.eyebrow ? '<p class="eyebrow rv">' + esc(tidy(s.eyebrow)) + "</p>" : "") +
        '<h1 class="rv">' + esc(tidy(s.headline)) + "</h1>" +
        (s.sub ? '<p class="sub rv">' + esc(tidy(String(s.sub).replace(/\s*-->\s*/g, " → ").replace(/\s*\|\s*/g, "\n"))) + "</p>" : "") +
        (c.profile && c.profile.catchphrase ? '<p class="catch rv">' + esc(tidy(c.profile.catchphrase)) + "</p>" : "") +
        "</div></section>";
    },
    now: function (s) {
      return open(s) + head(s) + '<div class="group rv">' +
        (s.items || []).map(function (it) {
          var inner = '<span class="cell-main"><span class="cell-k">' + esc(tidy(it.label)) + "</span>" +
            '<span class="cell-t">' + esc(tidy(it.text)) + "</span></span>" +
            (tidy(it.badge) ? '<span class="cell-badge">' + esc(tidy(it.badge)) + "</span>" : "") + arrowFor(it.url);
          return link(it.url, "cell st" + ph(it), inner);
        }).join("") + "</div>" + close;
    },
    links: function (s) {
      return open(s) + head(s) + '<div class="group rv">' + (s.items || []).map(function (it) {
        var inner = '<span class="cell-main"><span class="cell-k">' + esc(tidy(it.label)) + "</span>" +
          '<span class="cell-h">' + esc(tidy(it.handle)) + "</span>" +
          (tidy(it.note) ? '<span class="cell-t">' + esc(tidy(it.note)) + "</span>" : "") + "</span>" + arrowFor(it.url);
        return link(it.url, "cell st" + (safeUrl(it.url) ? "" : " is-off") + ph(it), inner);
      }).join("") + "</div>" + close;
    },
    list: function (s) {
      return open(s) + head(s) + (s.intro ? '<p class="lead rv">' + esc(tidy(s.intro)) + "</p>" : "") +
        '<ul class="checklist rv">' + (s.items || []).map(function (it) {
          return '<li class="st' + (it.done ? " done" : "") + ph(it) + '"><span class="box" role="img" aria-label="' + (it.done ? "Done" : "Not yet") + '"></span>' +
            '<span class="t">' + esc(tidy(it.text)) + "</span>" + (tidy(it.note) ? '<span class="n">' + esc(tidy(it.note)) + "</span>" : "") + "</li>";
        }).join("") + "</ul>" + close;
    },
    promos: function (s) {
      return open(s) + head(s) + '<div class="group rv">' + (s.items || []).map(function (it) {
        var u = safeUrl(it.url);
        var brand = u ? '<a class="cell-h" href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(tidy(it.brand)) + "</a>" : '<span class="cell-h">' + esc(tidy(it.brand)) + "</span>";
        return '<div class="cell st' + ph(it) + '"><span class="cell-main">' + brand + (tidy(it.text) ? '<span class="cell-t">' + esc(tidy(it.text)) + "</span>" : "") + "</span>" +
          (tidy(it.code) ? morphBtn("code", tidy(it.code), esc(tidy(it.code))) : "") + "</div>";
      }).join("") + "</div>" + close;
    },
    gallery: function (s) {
      var items = s.items || [];
      return open(s) + head(s) + '<div class="cards rv">' + items.map(function (it, i) {
        var img = safeUrl(it.image), u = safeUrl(it.url);
        var media = img ? '<span class="card-media"><img loading="lazy" src="' + esc(img) + '" alt=""></span>' : "";
        var body = '<span class="card-body"><span class="card-title">' + esc(tidy(it.title)) + "</span>" + (tidy(it.subtitle) ? '<span class="card-sub">' + esc(tidy(it.subtitle)) + "</span>" : "") + "</span>";
        /* a card only opens a detail when the detail has more to show */
        if (img || u || tidy(it.subtitle)) return '<button class="card st' + ph(it) + '" type="button" data-detail="gallery" data-sec="' + esc(s.id) + '" data-i="' + i + '">' + media + body + PLUS + "</button>";
        return '<div class="card is-static st' + ph(it) + '">' + body + "</div>";
      }).join("") + "</div>" + close;
    },
    stats: function (s) {
      return open(s) + head(s) + '<dl class="stats rv">' + (s.items || []).map(function (it) {
        return '<div class="stat st' + ph(it) + '"><dt>' + esc(tidy(it.label)) + "</dt><dd>" + rolling(it.value) + "</dd></div>";
      }).join("") + "</dl>" + (s.asOf ? '<p class="asof">' + esc(tidy(s.asOf)) + "</p>" : "") + close;
    },
    services: function (s) {
      return open(s) + head(s) + '<div class="cards rv">' + (s.items || []).map(function (it, i) {
        return '<button class="card st' + ph(it) + '" type="button" data-detail="services" data-sec="' + esc(s.id) + '" data-i="' + i + '">' +
          '<span class="card-body"><span class="card-title">' + esc(tidy(it.title)) + "</span></span>" + PLUS + "</button>";
      }).join("") + "</div>" + close;
    },
    timeline: function (s) {
      return open(s) + head(s) + '<ol class="timeline rv">' + (s.items || []).map(function (it) {
        return '<li class="st' + ph(it) + '"><span class="when">' + esc(tidy(it.when)) + "</span><div><h3>" + esc(tidy(it.title)) + "</h3><p>" + esc(tidy(it.text)) + "</p></div></li>";
      }).join("") + "</ol>" + close;
    },
    text: function (s) {
      return open(s) + head(s) + '<div class="prose rv' + ph(s) + '">' + esc(tidy(s.body)) + "</div>" + close;
    },
    contact: function (s) {
      var cv = safeUrl(s.cvUrl);
      var checklist = String(s.brief || "").split("\n").map(function (l) { return l.replace(/:.*$/, "").trim(); }).filter(Boolean);
      var t = tidy(s.tag);
      return '<section class="sec contact-sec' + ph(s) + '" id="s-' + esc(s.id) + '"><div class="wrap"><div class="contact rv">' +
        (t && t.toUpperCase() !== TAGS.contact ? '<p class="sec-eyebrow">' + esc(t) + "</p>" : "") +
        (s.title ? "<h2>" + esc(tidy(s.title)) + "</h2>" : "") + (s.text ? "<p>" + esc(tidy(s.text)) + "</p>" : "") +
        (checklist.length ? '<ul class="brief">' + checklist.map(function (l) { return "<li>" + esc(l) + "</li>"; }).join("") + "</ul>" : "") +
        '<div class="actions">' +
        (s.email ? '<a class="btn fill" href="' + esc(mailtoOf(s)) + '">' + esc(s.button || "Email me") + "</a>" + morphBtn("btn", String(s.email).trim(), "Copy address") : "") +
        (cv ? '<a class="btn" href="' + esc(cv) + '" target="_blank" rel="noopener">' + esc(s.cvLabel || "CV") + "</a>" : "") +
        "</div>" + (s.email ? '<p class="mail">' + esc(String(s.email).trim()) + "</p>" : "") + "</div>" + close;
    }
  };
  function mailtoOf(s) {
    var q = [];
    if (s.subject) q.push("subject=" + encodeURIComponent(s.subject));
    if (s.brief) q.push("body=" + encodeURIComponent(s.brief));
    return "mailto:" + String(s.email || "").trim() + (q.length ? "?" + q.join("&") : "");
  }
  function morphBtn(cls, value, label) {
    return '<button class="' + cls + ' morph" type="button" data-copy="' + esc(value) + '">' +
      '<span class="m-label">' + label + "</span>" +
      '<span class="m-spin" aria-hidden="true"></span>' +
      '<svg class="m-check" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>' +
      '<span class="sr" aria-live="polite"></span></button>';
  }

  function applyTheme(c) {
    var st = c.settings || {};
    var root = document.documentElement;
    if (st.mode === "light" || st.mode === "dark") root.setAttribute("data-theme", st.mode);
    else root.removeAttribute("data-theme");
    root.setAttribute("data-corners", st.corners === "sharp" ? "sharp" : "soft");
    root.setAttribute("data-width", st.width === "wide" ? "wide" : "normal");
    if (/^#[0-9a-f]{3,8}$/i.test(st.accent || "")) root.style.setProperty("--accent", st.accent);
    var key = FONTS[st.displayFont] ? st.displayFont : "Pretendard";
    var f = FONTS[key];
    root.style.setProperty("--display", f[0]);
    root.style.setProperty("--display-case", f[1]);
    root.style.setProperty("--display-track", f[2]);
    root.style.setProperty("--display-weight", f[3]);
    document.body.classList.toggle("hide-ph", st.showPlaceholders === false);
    if (st.siteTitle) document.title = st.siteTitle;
    addCss("cp-font-0", FONT_CSS.base);
    if (key !== "Pretendard") addCss("cp-font-1", FONT_CSS.extra);
  }
  function addCss(id, href) {
    if (document.getElementById(id)) return;
    var l = document.createElement("link");
    l.id = id; l.rel = "stylesheet"; l.href = href;
    document.head.appendChild(l);
  }

  function masthead(c, key) {
    var t = c.tracks || {};
    return '<header class="bar glass"><a class="wordmark" href="#">' + esc((c.settings && c.settings.masthead) || "CHANHO") + "</a>" +
      (key ? '<nav class="seg" aria-label="Choose page"><span class="seg-thumb" aria-hidden="true"></span>' +
        '<a href="#me" data-k="me"' + (key === "me" ? ' aria-current="page"' : "") + ">" + esc(cap((t.me || {}).label || "Personal")) + "</a>" +
        '<a href="#work" data-k="work"' + (key === "work" ? ' aria-current="page"' : "") + ">" + esc(cap((t.work || {}).label || "Work")) + "</a></nav>" : "") +
      "</header>";
  }
  function cap(s) { s = tidy(s); return s === s.toUpperCase() ? s.charAt(0) + s.slice(1).toLowerCase() : s; }

  function gate(c) {
    var g = c.gate || {};
    return '<div class="gate"><div class="wrap">' +
      '<p class="eyebrow">' + esc(g.eyebrow) + '</p><h1 class="gate-title">' + esc(g.title) + "</h1>" +
      '<p class="lead">' + esc(g.question) + '</p><div class="group">' +
      '<a class="cell st" href="#me"><span class="cell-main"><span class="cell-h">' + esc(g.personalLabel) + '</span><span class="cell-t">' + esc(g.personalSub) + "</span></span>" + CHEV + "</a>" +
      '<a class="cell st" href="#work"><span class="cell-main"><span class="cell-h">' + esc(g.workLabel) + '</span><span class="cell-t">' + esc(g.workSub) + "</span></span>" + CHEV + "</a>" +
      "</div></div></div>";
  }

  /* Front page: link-in-bio hub. Who (photo, name), what and why (headline), then links. */
  var ICONS = {
    instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1" class="f"/></svg>',
    tiktok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 3c.4 2.6 2.2 4.4 5 4.6"/></svg>',
    youtube: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10.2 9.3v5.4l4.6-2.7z" class="f"/></svg>'
  };
  /* kinetic headline: words rise into place one after another, one phrase in red */
  function kinetic(text, hl) {
    text = tidy(text); hl = tidy(hl);
    var a = -1;
    if (hl) a = text.toLowerCase().indexOf(hl.toLowerCase());
    var parts = a < 0 ? [[text, false]] : [[text.slice(0, a), false], [text.slice(a, a + hl.length), true], [text.slice(a + hl.length), false]];
    function words(t) {
      return t.split(/(\s+)/).map(function (w) {
        if (!w) return "";
        if (/^\s+$/.test(w)) return " ";
        return '<span class="kw"><span class="kw-i">' + esc(w) + "</span></span>";
      }).join("");
    }
    if (parts.length === 1) return words(text);
    /* keep punctuation that follows the key phrase on the same line */
    var tail = parts[2][0].match(/^\S*/)[0];
    return words(parts[0][0]) + '<span class="nw"><em class="key">' + words(parts[1][0]) + "</em>" + words(tail) + "</span>" + words(parts[2][0].slice(tail.length));
  }
  function hub(c) {
    var h = c.hub || {};
    var p = c.profile || {};
    var cover = safeUrl(h.cover), av = safeUrl(h.avatar || p.avatar);
    var featured = [];
    var out = '<div class="hub"><div class="hub-in">' +
      '<header class="hub-head">' +
      (cover ? '<div class="hub-cover hub-rv"><img src="' + esc(cover) + '" alt=""></div>' : "") +
      '<div class="hub-id hub-rv' + (cover ? "" : " solo") + '">' +
      (av ? '<img class="hub-avatar" src="' + esc(av) + '" alt="">' : "") +
      '<div><h1 class="hub-name">' + esc(h.name || p.name || "") + "</h1>" +
      (h.eyebrow ? '<p class="hub-loc">' + esc(tidy(h.eyebrow)) + "</p>" : "") + "</div></div>" +
      (h.intro ? '<p class="hub-headline">' + kinetic(h.intro, h.highlight) + "</p>" : "") +
      "</header>";
    (h.sections || []).forEach(function (sec) {
      var links = (sec.links || []).filter(function (it) { return it && it.label; });
      if (!links.length) return;
      out += '<section class="hub-sec">' + (sec.title ? '<h2 class="hub-label hub-rv">' + esc(tidy(sec.title)) + "</h2>" : "");
      var main = links.filter(function (it) { return it.featured && safeUrl(it.url); });
      var rest = links.filter(function (it) { return !(it.featured && safeUrl(it.url)); });
      out += main.map(function (it) {
        var ic = ICONS[it.icon] || "";
        return link(it.url, "hub-primary hub-rv" + ph(it), (ic ? '<span class="hub-ic">' + ic + "</span>" : "") +
          '<span class="hub-txt"><b>' + esc(tidy(it.label)) + "</b>" + (it.sub ? "<small>" + esc(tidy(it.sub)) + "</small>" : "") + "</span>" + arrowFor(it.url));
      }).join("");
      if (rest.length) out += '<div class="group hub-rv">' + rest.map(function (it) {
        var ic = ICONS[it.icon] || "";
        var u = safeUrl(it.url);
        var inner = (ic ? '<span class="hub-ic">' + ic + "</span>" : "") +
          '<span class="cell-main"><span class="cell-h">' + esc(tidy(it.label)) + "</span>" + (it.sub ? '<span class="cell-t">' + esc(tidy(it.sub)) + "</span>" : "") + "</span>" +
          (tidy(it.badge) ? '<span class="cell-badge">' + esc(tidy(it.badge)) + "</span>" : "") + arrowFor(u);
        return link(it.url, "cell" + (u ? "" : " is-off") + ph(it), inner);
      }).join("") + "</div>";
      out += "</section>";
    });
    out += '<footer class="hub-foot hub-rv"><a class="text-link" href="#me">' + esc(h.aboutLabel || "More about me") + CHEV + "</a>" +
      '<p class="hub-sign">&copy; ' + new Date().getFullYear() + " " + esc(h.name || p.name || "") + "</p></footer></div></div>";
    return out;
  }

  function track(c, key) {
    var t = (c.tracks || {})[key] || { sections: [] };
    var other = key === "me" ? "work" : "me";
    var name = (c.profile && c.profile.name) || "";
    var html = masthead(c, key) + "<main>";
    (t.sections || []).filter(function (s) { return s.visible !== false && R[s.type]; }).forEach(function (s) { html += R[s.type](s, c); });
    html += '</main><footer class="site"><div class="wrap"><span>© ' + new Date().getFullYear() + " " + esc(name) + "</span>" +
      '<a class="text-link" href="#' + other + '">' + (other === "me" ? "Just curious about me?" : "Brand or partner?") + CHEV + "</a></div></footer>";
    return html;
  }

  /* ---------- motion ---------- */
  var mq = window.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : null;
  function reduced() { return !!(mq && mq.matches); }
  var Motion = (function () {
    var live = [], raf = 0, last = 0;
    function Spring(o) {
      this.x = o.from == null ? 0 : o.from; this.v = 0; this.t = this.x;
      this.k = o.stiffness || 260; this.c = o.damping || 26; this.eps = o.eps || 0.002;
      this.on = o.onUpdate || null; this.rest = o.onRest || null;
    }
    Spring.prototype.to = function (t, v) {
      this.t = t; if (v != null) this.v = v;
      if (reduced()) { this.jump(t); if (this.rest) this.rest(t); return this; }
      if (live.indexOf(this) < 0) live.push(this);
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
      return this;
    };
    Spring.prototype.jump = function (x) { this.x = this.t = x; this.v = 0; this.stop(); if (this.on) this.on(x); return this; };
    Spring.prototype.stop = function () { var i = live.indexOf(this); if (i >= 0) live.splice(i, 1); return this; };
    function tick(now) {
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      var n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n;
      live.slice().forEach(function (s) {
        for (var i = 0; i < n; i++) { var a = -s.k * (s.x - s.t) - s.c * s.v; s.v += a * h; s.x += s.v * h; }
        var done = Math.abs(s.x - s.t) < s.eps && Math.abs(s.v) < s.eps * 10;
        if (done) { s.x = s.t; s.v = 0; s.stop(); }
        if (s.on) s.on(s.x);
        if (done && s.rest) s.rest(s.x);
      });
      raf = live.length ? requestAnimationFrame(tick) : 0;
    }
    return { spring: function (o) { return new Spring(o || {}); } };
  })();

  /* one transform per element, composed from a lift (reveal) and a press scale */
  function fx(el) {
    if (el.__fx) return el.__fx;
    var f = el.__fx = { y: 0, s: 1, o: 1, w: function () { el.style.transform = f.y || f.s !== 1 ? "translate3d(0," + f.y.toFixed(2) + "px,0) scale(" + f.s.toFixed(4) + ")" : ""; el.style.opacity = f.o >= 1 ? "" : f.o.toFixed(3); } };
    return f;
  }
  function reveal(el, delay) {
    var f = fx(el);
    if (reduced()) { f.y = 0; f.o = 1; f.w(); return; }
    f.y = 16; f.o = 0; f.w();
    var sp = Motion.spring({ from: 0, stiffness: 170, damping: 22, onUpdate: function (p) { f.y = 16 * (1 - p); f.o = Math.min(1, Math.max(0, p * 1.4)); f.w(); } });
    setTimeout(function () { sp.to(1); }, delay || 0);
  }
  function revealGroup(container, base) {
    var kids = container.querySelectorAll(".st");
    if (container.classList.contains("rv")) reveal(container, base);
    Array.prototype.forEach.call(kids, function (k, i) { reveal(k, (base || 0) + 60 + i * 45); });
  }
  function rollNumbers(scope, base) {
    Array.prototype.forEach.call(scope.querySelectorAll(".roll-d"), function (d, i) {
      var col = d.firstChild, target = parseInt(d.getAttribute("data-d"), 10);
      var sp = Motion.spring({ from: 0, stiffness: 90, damping: 17, eps: 0.004, onUpdate: function (x) { col.style.transform = "translate3d(0," + (-x * 10) + "%,0)"; } });
      sp.jump(0);
      setTimeout(function () { sp.to(target); }, (base || 0) + i * 70);
    });
  }
  function kineticIn(root) {
    var words = root.querySelectorAll(".kw-i");
    Array.prototype.forEach.call(words, function (w, i) {
      if (reduced()) return;
      w.style.transform = "translate3d(0,105%,0)";
      var sp = Motion.spring({ from: 0, stiffness: 210, damping: 24, onUpdate: function (p) { w.style.transform = p >= 1 ? "" : "translate3d(0," + (105 * (1 - p)).toFixed(2) + "%,0)"; } });
      setTimeout(function () { sp.to(1); }, 120 + i * 38);
    });
  }

  /* press: reacts on pointerdown, springs back on release, interruptible either way */
  var PRESS = "a, button:not([disabled])";
  function pressSpring(el) {
    if (el.__press) return el.__press;
    var f = fx(el);
    return (el.__press = Motion.spring({ from: 1, stiffness: 520, damping: 32, eps: 0.0005, onUpdate: function (s) { f.s = s; f.w(); } }));
  }
  function bindPress(root) {
    if (root.__pressBound) return;
    root.__pressBound = true;
    var cur = null;
    function release() { if (cur) { pressSpring(cur).to(1); cur = null; } }
    root.addEventListener("pointerdown", function (e) {
      var el = e.target.closest(PRESS);
      if (!el || !root.contains(el) || el.closest(".seg")) return;
      cur = el;
      pressSpring(el).to(el.matches(".card, .cell, .hub-primary") ? 0.975 : 0.95);
    });
    ["pointerup", "pointercancel", "dragstart"].forEach(function (t) { root.addEventListener(t, release); });
    root.addEventListener("pointerleave", release);
    window.addEventListener("scroll", release, { passive: true });
  }

  /* segmented control thumb slides between pages on a spring */
  var lastKey = null, segSpring = null;
  function bindSeg(root, key) {
    var seg = root.querySelector(".seg");
    if (!seg) { lastKey = key; return; }
    var thumb = seg.querySelector(".seg-thumb");
    var a = seg.querySelector('[data-k="me"]'), b = seg.querySelector('[data-k="work"]');
    function place(p) {
      var l = a.offsetLeft + (b.offsetLeft - a.offsetLeft) * p, w = a.offsetWidth + (b.offsetWidth - a.offsetWidth) * p;
      thumb.style.transform = "translate3d(" + l.toFixed(2) + "px,0,0)"; thumb.style.width = w.toFixed(2) + "px";
    }
    var target = key === "work" ? 1 : 0;
    var from = segSpring ? segSpring.x : lastKey === "work" ? 1 : lastKey === "me" ? 0 : target;
    var v = segSpring ? segSpring.v : 0;
    if (segSpring) segSpring.stop();
    segSpring = Motion.spring({ from: from, stiffness: 380, damping: 30, eps: 0.001, onUpdate: place });
    segSpring.v = v; place(from); segSpring.to(target);
    lastKey = key;
  }

  /* reveal sections as they scroll in */
  var io = null;
  function observe(root) {
    if (io) io.disconnect();
    var blocks = root.querySelectorAll("main .rv");
    if (!("IntersectionObserver" in window) || reduced()) {
      Array.prototype.forEach.call(root.querySelectorAll(".roll-d"), function (d) { d.firstChild.style.transform = "translate3d(0," + (-d.getAttribute("data-d") * 10) + "%,0)"; });
      return;
    }
    Array.prototype.forEach.call(blocks, function (b) { var f = fx(b); f.o = 0; f.y = 16; f.w(); Array.prototype.forEach.call(b.querySelectorAll(".st"), function (k) { var g = fx(k); g.o = 0; g.y = 16; g.w(); }); });
    io = new IntersectionObserver(function (entries) {
      var n = 0;
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        revealGroup(en.target, n * 70);
        if (en.target.querySelector(".roll-d")) rollNumbers(en.target, n * 70 + 150);
        n++;
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    Array.prototype.forEach.call(blocks, function (b) { io.observe(b); });
  }
  function hubIn(root) {
    var items = root.querySelectorAll(".hub-rv");
    Array.prototype.forEach.call(items, function (el, i) { reveal(el, i < 2 ? i * 40 : 260 + i * 45); });
    kineticIn(root);
  }

  /* ---------- morph button: label -> spinner -> check -> label ---------- */
  function morph(btn, work) {
    if (btn.disabled) return;
    var w0 = btn.offsetWidth, h = btn.offsetHeight;
    btn.style.width = w0 + "px";
    btn.disabled = true;
    var live = btn.querySelector(".sr");
    var sp = Motion.spring({ from: 0, stiffness: 340, damping: 28, eps: 0.001, onUpdate: function (p) {
      btn.style.width = (w0 + (h - w0) * p).toFixed(2) + "px";
      btn.style.setProperty("--m", p.toFixed(3));
    } });
    btn.setAttribute("data-state", "busy");
    sp.to(1);
    var finish = function (ok) {
      btn.setAttribute("data-state", ok ? "done" : "fail");
      if (live) live.textContent = ok ? "Copied" : "Copy failed";
      btn.disabled = false;
      setTimeout(function () {
        btn.setAttribute("data-state", "");
        sp.rest = function (p) { if (p === 0) { btn.style.width = ""; btn.style.removeProperty("--m"); } };
        sp.to(0);
      }, ok ? 1400 : 2200);
    };
    work().then(function () { finish(true); }, function () { finish(false); });
  }
  function copyText(v) {
    try { if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(v); } catch (e) {}
    return new Promise(function (res, rej) {
      var ta = document.createElement("textarea"); ta.value = v; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand("copy"); } catch (e) {}
      ta.remove(); ok ? res() : rej();
    });
  }

  /* ---------- shared element: card -> detail sheet ---------- */
  var sheet = null;
  function lerp(a, b, p) { return a + (b - a) * p; }
  function findSection(c, id) {
    var found = null;
    ["me", "work"].forEach(function (k) { ((c.tracks || {})[k] || { sections: [] }).sections.forEach(function (s) { if (s.id === id) found = s; }); });
    return found;
  }
  function findContact(c) {
    var k = (location.hash || "").replace("#", ""), out = null;
    (((c.tracks || {})[k] || {}).sections || []).forEach(function (s) { if (s.type === "contact" && s.visible !== false && s.email) out = s; });
    return out;
  }
  function detailHTML(c, kind, s, it) {
    var x = '<p class="sheet-eyebrow">' + esc(tidy(s.title)) + '</p><h2 class="sheet-title">' + esc(tidy(it.title)) + "</h2>";
    var body = "";
    if (kind === "services") {
      body += '<p class="sheet-text">' + esc(tidy(it.text)) + "</p>";
      var ct = findContact(c);
      if (ct) body += '<div class="actions"><a class="btn fill" href="' + esc(mailtoOf(ct)) + '">' + esc(ct.button || "Email me") + "</a></div>";
    } else {
      var img = safeUrl(it.image), u = safeUrl(it.url);
      if (img) body += '<img class="sheet-img" src="' + esc(img) + '" alt="">';
      if (tidy(it.subtitle)) body += '<p class="sheet-text">' + esc(tidy(it.subtitle)) + "</p>";
      if (u) body += '<div class="actions"><a class="btn fill" href="' + esc(u) + '" target="_blank" rel="noopener">Open' + OUT + "</a></div>";
    }
    return x + '<div class="sheet-body">' + body + "</div>";
  }
  function openDetail(card, c) {
    if (sheet) { sheet.close(); return; }
    var s = findSection(c, card.getAttribute("data-sec"));
    var kind = card.getAttribute("data-detail");
    var it = s && (s.items || [])[parseInt(card.getAttribute("data-i"), 10)];
    if (!it) return;
    var from = card.getBoundingClientRect();
    var scrim = document.createElement("div"); scrim.className = "scrim";
    var el = document.createElement("div");
    el.className = "sheet"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true");
    el.innerHTML = '<div class="sheet-grip" aria-hidden="true"></div><button class="sheet-close glass" type="button" aria-label="Close"><svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12"/></svg></button><div class="sheet-in">' + detailHTML(c, kind, s, it) + "</div>";
    document.body.appendChild(scrim); document.body.appendChild(el);
    var vw = document.documentElement.clientWidth, vh = window.innerHeight, wide = vw >= 640;
    var W = wide ? Math.min(560, vw - 48) : vw - 16;
    el.style.left = "0px"; el.style.top = "0px"; el.style.width = W + "px"; el.style.height = "auto";
    var H = Math.min(el.offsetHeight, vh - 32);
    var to = wide ? { x: (vw - W) / 2, y: Math.max(24, (vh - H) / 2), w: W, h: H } : { x: 8, y: vh - H - 8, w: W, h: H };
    var fr = { x: from.left, y: from.top, w: from.width, h: from.height };
    var title = el.querySelector(".sheet-title"), fade = el.querySelectorAll(".sheet-eyebrow, .sheet-body, .sheet-close, .sheet-grip");
    var cardTitle = card.querySelector(".card-title");
    var fs0 = cardTitle ? parseFloat(getComputedStyle(cardTitle).fontSize) : 17, fs1 = parseFloat(getComputedStyle(title).fontSize);
    card.style.visibility = "hidden";
    var prevFocus = document.activeElement;
    function paint(p) {
      var q = Math.max(0, Math.min(1, p));
      el.style.transform = "translate3d(" + lerp(fr.x, to.x, p).toFixed(2) + "px," + lerp(fr.y, to.y, p).toFixed(2) + "px,0)";
      el.style.width = Math.max(40, lerp(fr.w, to.w, p)).toFixed(2) + "px";
      el.style.height = Math.max(40, lerp(fr.h, to.h, p)).toFixed(2) + "px";
      title.style.fontSize = lerp(fs0, fs1, q).toFixed(2) + "px";
      var f = Math.max(0, Math.min(1, (p - 0.45) / 0.55));
      Array.prototype.forEach.call(fade, function (n) { n.style.opacity = f.toFixed(3); });
      scrim.style.opacity = (q * 0.32).toFixed(3);
    }
    var sp = Motion.spring({ from: 0, stiffness: 300, damping: 30, eps: 0.0008, onUpdate: paint, onRest: function (p) {
      if (p === 0) { scrim.remove(); el.remove(); card.style.visibility = ""; sheet = null; document.removeEventListener("keydown", onKey); if (prevFocus && prevFocus.focus) prevFocus.focus({ preventScroll: true }); }
    } });
    paint(0);
    function close() { sp.to(0); }
    function onKey(e) { if (e.key === "Escape") close(); }
    document.addEventListener("keydown", onKey);
    scrim.addEventListener("pointerdown", close);
    el.querySelector(".sheet-close").addEventListener("click", close);
    /* grab the sheet at any moment, even mid-animation; drag down to close */
    var drag = null;
    el.addEventListener("pointerdown", function (e) {
      if (e.target.closest("a, button") || (e.pointerType === "mouse" && !e.target.closest(".sheet-grip"))) return;
      sp.stop();
      drag = { y: e.clientY, p: sp.x, t: performance.now(), v: 0, last: e.clientY };
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener("pointermove", function (e) {
      if (!drag) return;
      var dist = Math.max(160, Math.abs(to.y - fr.y) + Math.abs(to.h - fr.h) * 0.5);
      var p = Math.min(1.04, drag.p - (e.clientY - drag.y) / dist);
      var now = performance.now(), dt = Math.max(1, now - drag.t);
      drag.v = -((e.clientY - drag.last) / dist) / (dt / 1000);
      drag.t = now; drag.last = e.clientY;
      sp.x = sp.t = p; paint(p);
    });
    function endDrag() {
      if (!drag) return;
      var v = drag.v; drag = null;
      sp.to(sp.x < 0.72 || v < -2 ? 0 : 1, v);
    }
    el.addEventListener("pointerup", endDrag); el.addEventListener("pointercancel", endDrag);
    sp.to(1);
    el.tabIndex = -1; el.focus({ preventScroll: true });
    sheet = { close: close };
  }

  function mount(root, content) {
    var state = { c: content };
    function draw() {
      var c = state.c;
      applyTheme(c);
      if (sheet) sheet.close();
      var h = (location.hash || "").replace("#", "");
      var isTrack = h === "me" || h === "work";
      root.innerHTML = isTrack ? track(c, h) : (c.hub ? hub(c) : gate(c));
      document.body.classList.toggle("on-hub", !isTrack && !!c.hub);
      bindPress(root);
      if (isTrack) { bindSeg(root, h); observe(root); }
      else { lastKey = null; segSpring = null; hubIn(root); }
    }
    if (!root.__cpBound) {
      root.__cpBound = true;
      window.addEventListener("hashchange", function () { window.scrollTo(0, 0); draw(); });
      root.addEventListener("click", function (e) {
        var b = e.target.closest("[data-copy],[data-detail]");
        if (!b) return;
        if (b.hasAttribute("data-copy")) {
          var v = b.getAttribute("data-copy");
          morph(b, function () { return copyText(v); });
        } else {
          openDetail(b, state.c);
        }
      });
    }
    root.__cpSet = function (c) { state.c = c; var y = window.scrollY; draw(); window.scrollTo(0, y); };
    draw();
  }

  window.ChanhoSite = { mount: mount, esc: esc, update: function (root, c) { if (root.__cpSet) root.__cpSet(c); else mount(root, c); } };
})();
