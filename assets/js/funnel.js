/* Coach Kelly G funnel engine
   lead capture · prefill · personalisation · checkout with order bumps · one-click upsells/downsells ·
   application · booking · exit-intent saves · "you haven't booked yet" nudges · workshop tools */
(function () {
  "use strict";
  var C = window.KG_CONFIG || {};
  var P = window.KG_PRODUCTS || {};
  var script = document.currentScript || document.querySelector('script[src*="funnel.js"]');
  var ROOT = script ? script.getAttribute("src").replace(/assets\/js\/funnel\.js.*$/, "") : "";
  var qs = new URLSearchParams(location.search);
  var PAGE = document.body.getAttribute("data-page") || "";

  /* ---------- storage (the page never depends on it) ---------- */
  function load() { try { return JSON.parse(localStorage.getItem("kg_lead") || "{}"); } catch (e) { return {}; } }
  function save(obj) { var cur = load(); for (var k in obj) if (obj[k] !== undefined && obj[k] !== "") cur[k] = obj[k]; try { localStorage.setItem("kg_lead", JSON.stringify(cur)); } catch (e) {} lead = cur; return cur; }
  function sget(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function sset(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
  var lead = load();
  if (qs.get("src") && !lead.firstSource) save({ firstSource: qs.get("src") });
  function owns(key) { return (lead.orders || []).indexOf(key) > -1; }
  function addOrder(keys) { var o = (load().orders || []).slice(); [].concat(keys).forEach(function (k) { [k, k && P[k] && P[k].grants].forEach(function (g) { if (g && o.indexOf(g) < 0) o.push(g); }); }); save({ orders: o }); }

  function send(event, data) {
    var payload = Object.assign({ event: event, page: location.pathname, at: new Date().toISOString() }, load(), data || {});
    if (!C.leadWebhook) { if (window.console) console.info("[KG preview] " + event, payload); return; }
    try { fetch(C.leadWebhook, { method: "POST", mode: "no-cors", keepalive: true, headers: { "Content-Type": "text/plain" }, body: JSON.stringify(payload) }); } catch (e) {}
  }
  function safeNext(u) { return u && !/^[a-z]+:|^\/\//i.test(u) ? u : null; }
  function go(url) { if (url) location.href = url; }
  function money(n) { return "$" + (n % 1 ? n.toFixed(2) : n); }
  function nextOf(el) { return safeNext(qs.get("next")) || el.getAttribute("data-next") || el.getAttribute("href"); }

  /* ---------- personalisation + conditional blocks ---------- */
  function paint() {
    document.querySelectorAll("[data-first]").forEach(function (el) {
      if (lead.first) el.textContent = el.getAttribute("data-first").replace("{first}", lead.first);
    });
    document.querySelectorAll("[data-booking]").forEach(function (el) { var b = qs.get("call") === "powerhour" ? lead.phBooking : lead.booking; if (b) el.textContent = b; });
    // data-if="booked" | "!booked" | "applied" | "!applied" | "workshop" | "owns:toolkit" | "!owns:decks" (space = AND)
    document.querySelectorAll("[data-if]").forEach(function (el) {
      var ok = el.getAttribute("data-if").split(/\s+/).every(function (c) {
        var neg = c[0] === "!"; if (neg) c = c.slice(1);
        var v = c.indexOf("owns:") === 0 ? owns(c.slice(5)) : c === "booked" ? !!lead.booking : c === "applied" ? !!lead.applied : c === "workshop" ? !!lead.workshop : c === "lead" ? !!lead.email : false;
        return neg ? !v : v;
      });
      el.hidden = !ok;
    });
  }
  paint();
  document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- Stan Store: every buy button goes straight to her Stan checkout ---------- */
  var PAY = C.pay || {};
  var STAN = Object.keys(PAY).some(function (k) { return /stan\.store/.test(PAY[k]); });
  var ON_PREVIEW = /github\.io$|^localhost$|^127\.0\.0\.1$/.test(location.hostname) && !qs.has("aslive");   // ?aslive shows the live behaviour on a preview
  function payFor(p, add) {   // product key (+ optional add-on) → her Stan link, or ""
    if (p === "powerhour" && !PAY.powerhour && !owns("toolkit")) p = "powerhour_solo";   // her Stan $47 page is for Toolkit owners
    return PAY[add ? p + "_" + add : p] || "";
  }
  if (STAN) {
    // checkout.html?p=… and circle/join.html links jump straight to the matching Stan product
    document.querySelectorAll("a[href]").forEach(function (a) {
      var u; try { u = new URL(a.getAttribute("href"), location.href); } catch (e) { return; }
      if (u.origin !== location.origin) return;
      var s = /\/circle\/join\.html$/.test(u.pathname) ? PAY.circle : /\/checkout\.html$/.test(u.pathname) ? payFor(u.searchParams.get("p") || "toolkit", u.searchParams.get("add")) : "";
      if (!s) return;
      a.href = s; a.removeAttribute("target");
      a.addEventListener("click", function () { send("stan:open", { url: s }); });
    });
    // landing on our own checkout for something Stan sells (old link, cart nudge): hand off to Stan
    var coEl = document.querySelector("[data-checkout]");
    if (coEl) {
      var direct = payFor(P[qs.get("p")] ? qs.get("p") : coEl.getAttribute("data-checkout"), qs.get("add"));
      if (direct) { document.documentElement.style.visibility = "hidden"; location.replace(direct); }
    }
    // offers Stan can't charge yet ($64 bundle, $47 owner session) stay off the live site until their link is set
    if (!ON_PREVIEW) document.querySelectorAll("[data-needs-pay]").forEach(function (el) { if (!PAY[el.getAttribute("data-needs-pay")]) el.remove(); });
  }

  /* ---------- phone formatting ---------- */
  document.addEventListener("input", function (e) {
    var inp = e.target; if (!inp.matches || !inp.matches('input[type="tel"]')) return;
    var d = inp.value.replace(/\D/g, "").slice(0, 11);
    if (d.length === 11 && d[0] === "1") d = d.slice(1);
    inp.value = d.length > 6 ? "(" + d.slice(0, 3) + ") " + d.slice(3, 6) + "-" + d.slice(6) : d.length > 3 ? "(" + d.slice(0, 3) + ") " + d.slice(3) : d;
  });
  document.querySelectorAll("form [name], [data-survey] [name]").forEach(function (f) {
    if (lead[f.name] && !f.value && f.type !== "checkbox" && f.type !== "radio") f.value = lead[f.name];
  });

  /* ---------- validation ---------- */
  function check(f) {
    if (f.type === "checkbox") return f.checked;
    if (f.type === "email") return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.value.trim());
    if (f.type === "tel") return f.value.replace(/\D/g, "").length >= 10;
    return f.value.trim().length > 0;
  }
  function validate(scope) {
    var ok = true;
    // required fields, plus optional phone/email fields she filled in (they must still be real)
    scope.querySelectorAll('[required], input[type="tel"], input[type="email"]').forEach(function (f) {
      if (!f.required && !f.value.trim()) { (f.closest(".field") || f.parentNode).classList.remove("invalid"); return; }
      var good = check(f); (f.closest(".field") || f.closest(".consent") || f.parentNode).classList.toggle("invalid", !good);
      if (!good && ok) { f.focus(); ok = false; }
    });
    return ok;
  }
  function formData(form) { var d = {}; new FormData(form).forEach(function (v, k) { d[k] = typeof v === "string" ? v.trim() : v; }); if (d.first) d.first = d.first.charAt(0).toUpperCase() + d.first.slice(1); return d; }

  /* ---------- lead forms ---------- */
  function wireLeadForm(form) {
    form.setAttribute("novalidate", "");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!validate(form)) return;
      var data = formData(form), tag = form.getAttribute("data-lead");
      var tags = (load().tags || []); if (tags.indexOf(tag) < 0) tags.push(tag);
      data.tags = tags; if (tag.indexOf("workshop") > -1) data.workshop = true;
      save(data); send("lead:" + tag, data);
      var btn = form.querySelector('[type="submit"]'); if (btn) { btn.disabled = true; btn.textContent = "One moment, Sis…"; }
      setTimeout(function () { go(nextOf(form)); }, 420);
    });
  }
  document.querySelectorAll("form[data-lead]").forEach(wireLeadForm);

  /* ---------- modals ---------- */
  function openM(m) { if (!m) return; document.querySelectorAll(".modal.open").forEach(function (o) { o.classList.remove("open"); }); m.classList.add("open"); var f = m.querySelector("input:not([type=checkbox])"); if (f) setTimeout(function () { f.focus(); }, 60); }
  function closeM(m) { if (m) m.classList.remove("open"); }
  var optin = document.querySelector(".modal[data-optin]");
  document.querySelectorAll("[data-open]").forEach(function (b) { b.addEventListener("click", function (e) { e.preventDefault(); openM(optin); send("modal:open"); }); });
  document.addEventListener("click", function (e) {
    var m = e.target.classList && e.target.classList.contains("modal") ? e.target : null;
    if (m) closeM(m);
    if (e.target.closest && e.target.closest(".modal-close")) closeM(e.target.closest(".modal"));
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") document.querySelectorAll(".modal.open").forEach(closeM); });

  /* ---------- videos + downloads ---------- */
  document.querySelectorAll("[data-video]").forEach(function (box) {
    var url = (C.video || {})[box.getAttribute("data-video")];
    if (url && /\.(mp4|webm|mov)(\?|$)/i.test(url)) {
      var poster = box.getAttribute("data-poster"), auto = box.hasAttribute("data-autoplay");
      box.innerHTML = '<video playsinline preload="' + (auto ? "auto" : "metadata") + '"' + (auto ? "" : " controls") +
        (poster ? ' poster="' + poster + '"' : "") + ' src="' + url + '" title="Video from Coach Kelly G"></video>';
      var v = box.querySelector("video"), name = box.getAttribute("data-video"), sent = {};
      if (auto) {
        // 1) Try to start WITH sound (in-app browsers like Instagram/Facebook and some desktops allow it).
        // 2) If the browser blocks sound, start muted with her burned-in captions and show "Tap to hear Kelly".
        // 3) The visitor's first touch or click anywhere on the page turns the sound on and restarts from her first line.
        var b = null, done = false;
        var withSound = function (restart) {
          if (done) return; done = true;
          if (b) b.remove();
          v.muted = false; v.controls = true; if (restart) v.currentTime = 0;
          var pr = v.play(); if (pr && pr.catch) pr.catch(function () {});
          send("video:sound", { video: name });
          ["pointerdown", "keydown", "touchend"].forEach(function (ev) { document.removeEventListener(ev, onFirstTouch, true); });
        };
        var onFirstTouch = function (e) {
          var t = e.target;
          // a tap on a link, button or form does its own job; the video, its button and empty space turn the sound on
          if (t.closest && t.closest("a[href]:not([href='#']), input, textarea, select, label, .modal, [data-open]") && !t.closest(".vsound")) return;
          withSound(true);
        };
        var fallbackMuted = function () {
          v.muted = true;
          b = document.createElement("button");
          b.type = "button"; b.className = "vsound";
          b.innerHTML = '<span class="vsound-ic" aria-hidden="true"></span><span>Tap to hear Kelly</span>';
          box.appendChild(b);
          b.addEventListener("click", function (e) { e.stopPropagation(); withSound(true); });
          ["pointerdown", "keydown", "touchend"].forEach(function (ev) { document.addEventListener(ev, onFirstTouch, true); });
          var pr = v.play(); if (pr && pr.catch) pr.catch(function () {});   // Low Power Mode can block even this; the button still works
        };
        v.muted = false;
        var first = v.play();
        if (first && first.then) first.then(function () { done = true; v.controls = true; send("video:autoplay-sound", { video: name }); }, fallbackMuted);
        else fallbackMuted();
        // pause the silent preview when it's scrolled away, resume when it's back (saves data on phones)
        if ("IntersectionObserver" in window) new IntersectionObserver(function (es) {
          if (!v.muted) return;
          if (es[0].isIntersecting) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } else v.pause();
        }, { threshold: 0.25 }).observe(box);
      }
      v.addEventListener("play", function () { if (!sent.play) { sent.play = 1; send("video:play", { video: name }); } });
      v.addEventListener("timeupdate", function () {
        var pct = v.duration ? Math.floor(v.currentTime / v.duration * 4) * 25 : 0;
        if (pct && !sent[pct]) { sent[pct] = 1; send("video:progress", { video: name, percent: pct }); }
      });
    }
    else if (url) box.innerHTML = '<iframe src="' + url + '" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="Video from Coach Kelly G"></iframe>';
    else if (!document.querySelector(".pv-bar")) {
      // live site, video not delivered yet: never show an empty "video plays here" box to visitors
      var step = box.closest(".num-card");
      if (step) {
        // a "watch this video" step with no video yet: drop the step and renumber the rest
        var list = step.parentNode; step.remove();
        var cards = list.querySelectorAll(".num-card"), words = ["", "One", "Two", "Three", "Four", "Five"];
        cards.forEach(function (c, i) { var n = c.querySelector(".num"); if (n) n.textContent = (i < 9 ? "0" : "") + (i + 1); });
        var w = document.querySelector("[data-steps-word]"); if (w && words[cards.length]) w.textContent = words[cards.length];
        return;
      }
      var keep = box.getAttribute("data-video") === "vsl" ? ".vnote,.play" : ".vnote,.play,.vcopy";
      box.querySelectorAll(keep).forEach(function (x) { x.remove(); });
      box.classList.add("still");
    }
  });
  document.querySelectorAll("[data-download]").forEach(function (a) {
    var url = (C.downloads || {})[a.getAttribute("data-download")]; if (url) a.href = /^https?:/.test(url) ? url : ROOT + url;
    a.addEventListener("click", function () { send("download:" + a.getAttribute("data-download")); });
  });

  /* ---------- free journal: one tasteful footer link on entry pages, never on money/private steps ---------- */
  (function () {
    var hide = ["journal-optin", "journal-welcome", "reset-welcome", "checkout", "upsell", "thanks", "workshop-thanks", "booked", "powerhour-intake", "circle", "circle-welcome", "emails", "roadmap", "legal", "hub"];
    if (hide.indexOf(PAGE) > -1) return;
    var foot = document.querySelector("footer.footer .container");
    if (!foot || foot.querySelector("[data-journal-foot]")) return;
    var a = document.createElement("a");
    a.href = ROOT + "journal/";
    a.className = "foot-freebie";
    a.setAttribute("data-journal-foot", "");
    a.innerHTML = "✦  Free download: <b>A Powerful Pause</b>, my mindful menopause journal →";
    a.addEventListener("click", function () { send("nav:journal", { from: PAGE }); });
    var anchor = foot.querySelector("nav");
    foot.insertBefore(a, anchor || foot.firstChild);
  })();

  /* ---------- one-click upsells / downsells ---------- */
  document.querySelectorAll("[data-buy]").forEach(function (b) {
    b.addEventListener("click", function (e) {
      e.preventDefault();
      var key = b.getAttribute("data-buy");
      addOrder(key); send("order:" + key, { product: key, price: (P[key] || {}).price });
      b.textContent = "Adding it to your order…";
      setTimeout(function () { go((C.pay || {})[key] || nextOf(b)); }, 350);
    });
  });
  // "No thanks" that reveals a downsell instead of leaving the page
  document.querySelectorAll("[data-reveal]").forEach(function (b) {
    b.addEventListener("click", function (e) {
      var t = document.querySelector(b.getAttribute("data-reveal"));
      send("decline:" + (b.getAttribute("data-decline") || "offer"));
      var unless = t && t.getAttribute("data-unless");
      if (t && !(unless && owns(unless))) {
        e.preventDefault();
        document.querySelectorAll("[data-offer]").forEach(function (o) { o.hidden = true; });
        t.hidden = false; window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  });
  document.querySelectorAll("[data-decline]:not([data-reveal])").forEach(function (b) { b.addEventListener("click", function () { send("decline:" + b.getAttribute("data-decline")); }); });

  /* ---------- checkout with order bumps ---------- */
  var co = document.querySelector("[data-checkout]");
  if (co) {
    var key = P[qs.get("p")] ? qs.get("p") : co.getAttribute("data-checkout");
    // the $47 Power Hour price is for toolkit owners; everyone else gets the $59 standalone session
    if (key === "powerhour" && !owns("toolkit")) key = "powerhour_solo";
    var prod = P[key];
    var bumpKeys = (co.getAttribute("data-bumps") || "").split(",").filter(function (k) { var req = P[k] && P[k].bumpRequires; return P[k] && k !== key && !owns(k) && (!req || req === key || owns(req)); });
    co.querySelectorAll("[data-prod-name]").forEach(function (el) { el.textContent = prod.name; });
    co.querySelectorAll("[data-prod-price]").forEach(function (el) { el.textContent = money(prod.price); });
    co.querySelectorAll("[data-prod-img]").forEach(function (el) { el.src = ROOT + "assets/img/" + prod.img; });
    var bumpWrap = co.querySelector("[data-bump-wrap]");
    bumpWrap.innerHTML = bumpKeys.map(function (k) {
      var b = P[k];
      return '<div class="bump"><label><input type="checkbox" value="' + k + '"><img class="bump-img" src="' + ROOT + "assets/img/" + b.img + '" alt=""><span><span class="bump-title">' + b.bumpTitle + "</span><p>" + b.bumpText + "</p></span></label></div>";
    }).join("");
    var bh = co.querySelector("[data-bump-head]"); if (bh && !bumpKeys.length) bh.hidden = true;
    function chosen() { return [].map.call(bumpWrap.querySelectorAll("input:checked"), function (i) { return i.value; }); }
    function total() {
      var items = [key].concat(chosen()), t = 0, rows = "";
      items.forEach(function (k) { t += P[k].price; rows += '<div class="line-item"><span>' + P[k].name + "</span><span>" + money(P[k].price) + "</span></div>"; });
      rows += '<div class="line-item total"><span>Total today</span><span>' + money(t) + "</span></div>";
      co.querySelector("[data-lines]").innerHTML = rows;
      co.querySelectorAll("[data-total]").forEach(function (el) { el.textContent = money(t); });
      sessionMode(items);
    }
    // Kelly's Power Hour wording: confirmation (not download), schedule after purchase, bundle title
    var plain = {};
    function setText(sel, txt) { co.querySelectorAll(sel).forEach(function (el) { if (!(sel in plain)) plain[sel] = el.innerHTML; el.innerHTML = txt == null ? plain[sel] : txt; }); }
    function sessionMode(items) {
      var ph = items.some(function (k) { return k === "powerhour" || k === "powerhour_solo"; });
      var bundle = ph && items.indexOf("toolkit") >= 0;
      setText("[data-email-label]", ph ? "Email for your confirmation" : null);
      setText("[data-access-line]", ph ? "Schedule immediately after purchase" : null);
      setText("[data-btn-label]", ph ? "Purchase &amp; Schedule My Session" : null);
      setText("[data-prod-name]", bundle ? "Power Hour + Menopause Reset Toolkit" : null);
      setText("[data-checkout-note]", bundle ? "Get the tools and the personalized guidance to help you put them into action. You&rsquo;ll schedule immediately after purchase." : null);
      setText("[data-includes]", bundle ? "<li>60-minute private coaching session</li><li>Complete Menopause Reset Toolkit</li><li>Personalized Toolkit implementation</li><li>Individualized action plan</li>" : null);
    }
    // product-specific details on the shared checkout page
    if (prod.note) co.querySelectorAll("[data-checkout-note]").forEach(function (el) { el.textContent = prod.note; });
    if (prod.includes) co.querySelectorAll("[data-includes]").forEach(function (el) { el.innerHTML = prod.includes.map(function (i) { return "<li>" + i + "</li>"; }).join(""); });
    if (prod.noUpsellSteps) co.querySelectorAll("[data-steps]").forEach(function (el) { el.hidden = true; });
    plain = {};
    // ?add=<bump> arrives with that add-on already ticked (e.g. Power Hour + Toolkit for $64)
    var pre = qs.get("add");
    if (pre) bumpWrap.querySelectorAll("input").forEach(function (i) { if (i.value === pre) { i.checked = true; i.closest(".bump").classList.add("on"); } });
    bumpWrap.addEventListener("change", function (e) { e.target.closest(".bump").classList.toggle("on", e.target.checked); total(); send((e.target.checked ? "bump:add:" : "bump:remove:") + e.target.value); });
    total();
    save({ cart: key }); send("checkout:view", { product: key });
    var form = co.querySelector("form");
    form.setAttribute("novalidate", "");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!validate(form)) return;
      var data = formData(form), items = [key].concat(chosen());
      save({ first: data.first, last: data.last, email: data.email, phone: data.phone, cart: "" });
      addOrder(items); send("checkout:submit", { items: items });
      var btn = form.querySelector('[type="submit"]'); btn.disabled = true; btn.textContent = "Securing your order…";
      var next = nextOf(form);
      if (C.checkoutEndpoint) {
        fetch(C.checkoutEndpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: items, customer: data, next: new URL(next, location.href).href }) })
          .then(function (r) { return r.json(); }).then(function (j) { go(j.url || next); }).catch(function () { go(next); });
        return;
      }
      setTimeout(function () { go((C.pay || {})[items.join("_")] || (items.length === 1 && (C.pay || {})[key]) || next); }, 500);
    });
  }

  /* ---------- application (multi-step, progress saved) ---------- */
  var survey = document.querySelector("[data-survey]");
  if (survey) {
    var steps = [].slice.call(survey.querySelectorAll(".q"));
    if (lead.email && lead.phone && lead.first) steps.filter(function (s) { return s.hasAttribute("data-contact"); }).forEach(function (s) { s.remove(); });
    steps = [].slice.call(survey.querySelectorAll(".q"));
    var bar = document.querySelector(".progress span"), label = document.querySelector("[data-step-label]"), i = 0;
    function show(n) {
      steps.forEach(function (s, k) { s.classList.toggle("active", k === n); });
      if (bar) bar.style.width = Math.round(((n + 1) / steps.length) * 100) + "%";
      if (label) label.textContent = "Question " + (n + 1) + " of " + steps.length;
      i = n; if (n > 0) window.scrollTo({ top: Math.max(0, survey.getBoundingClientRect().top + scrollY - 110), behavior: "smooth" });
    }
    survey.querySelectorAll(".opt").forEach(function (o) {
      var inp = o.querySelector("input");
      o.addEventListener("click", function (e) {
        e.preventDefault();
        if (inp.type === "radio") {
          survey.querySelectorAll('input[name="' + inp.name + '"]').forEach(function (r) { r.checked = false; r.closest(".opt").classList.remove("checked"); });
          inp.checked = true; o.classList.add("checked"); setTimeout(next, 260);
        } else { inp.checked = !inp.checked; o.classList.toggle("checked", inp.checked); }
      });
    });
    function stepOk(s) {
      if (s.querySelector(".opts")) {
        var any = [].some.call(s.querySelectorAll(".opts input"), function (n) { return n.checked; });
        if (!any) s.querySelector(".opts").animate([{ transform: "translateX(0)" }, { transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "translateX(0)" }], 260);
        return any;
      }
      return validate(s);
    }
    function collect() {
      var data = {};
      survey.querySelectorAll("input,textarea,select").forEach(function (f) {
        if (!f.name) return;
        if (f.type === "radio" || f.type === "checkbox") { if (f.checked) data[f.name] = data[f.name] ? data[f.name] + ", " + f.value : f.value; }
        else if (f.value) data[f.name] = f.value.trim();
      });
      return data;
    }
    function next() {
      if (!stepOk(steps[i])) return;
      var data = collect(); data.applyStarted = true; save(data);
      if (i === 0) send("application:start", data);
      if (i < steps.length - 1) return show(i + 1);
      save({ applied: true }); send("application:complete", data);
      // not ready to invest: send to the $17 toolkit, unless she already owns it (then the free call is still the best next step)
      go(data.invest === "not-yet" && !owns("toolkit") ? survey.getAttribute("data-not-ready") : survey.getAttribute("data-next"));
    }
    survey.querySelectorAll("[data-next-q]").forEach(function (b) { b.addEventListener("click", function (e) { e.preventDefault(); next(); }); });
    survey.querySelectorAll("[data-prev-q]").forEach(function (b) { b.addEventListener("click", function (e) { e.preventDefault(); if (i > 0) show(i - 1); }); });
    show(0);
  }

  /* ---------- booking ---------- */
  var isPH = qs.get("call") === "powerhour";
  if (isPH) document.querySelectorAll("[data-call-title]").forEach(function (el) { el.textContent = el.getAttribute("data-call-title"); });
  if (!isPH) document.querySelectorAll("[data-only-ph]").forEach(function (el) { el.remove(); });
  if (isPH) document.querySelectorAll("[data-ph-off]").forEach(function (el) { el.remove(); });
  if (isPH) {
    // the Crown Check hello video isn't for Power Hour bookings: drop that step and renumber
    document.querySelectorAll("[data-hide-ph]").forEach(function (el) {
      var list = el.parentNode; el.remove();
      var cards = list.querySelectorAll(".num-card"), words = ["", "One", "Two", "Three", "Four", "Five"];
      cards.forEach(function (c, i) { var n = c.querySelector(".num"); if (n) n.textContent = "0" + (i + 1); });
      var w = document.querySelector("[data-steps-word]"); if (w && words[cards.length]) w.textContent = words[cards.length];
    });
    document.querySelectorAll("[data-ph]").forEach(function (el) { el.textContent = el.getAttribute("data-ph").replace("{first}", lead.first || "Sis"); });
    document.title = document.title.replace("Crown Check Call", "The Power Hour");
  }
  document.querySelectorAll("[data-ph-link]").forEach(function (a) { a.href = C.powerHourCalendarUrl || (ROOT + "book.html?call=powerhour"); });
  var cal = document.querySelector("[data-calendar]");
  var calUrl = isPH ? C.powerHourCalendarUrl : C.calendarUrl;
  if (cal) {
    if (isPH) cal.setAttribute("data-next", (cal.getAttribute("data-next") || "booked.html") + "?call=powerhour");
    if (calUrl && /stan\.store/.test(calUrl)) {
      // Stan pages can't be embedded: keep our branded side card and open her real calendar in a new tab
      var main = cal.querySelector(".cal-main");
      main.classList.add("cal-out");
      main.innerHTML = '<p class="eyebrow" style="margin-bottom:6px">Pick your time</p>' +
        '<h3 style="font-size:2rem;margin:0 0 10px">Choose a time on Kelly&rsquo;s calendar</h3>' +
        '<p class="muted" style="margin:0 0 22px">Her calendar opens in a new tab. Pick the time that works for you, then come back here for your next steps.</p>' +
        '<a class="btn btn-block" href="' + calUrl + '" target="_blank" rel="noopener" data-cal-open>Open Kelly&rsquo;s calendar &rarr;</a>' +
        '<button type="button" class="btn btn-ghost btn-block" style="margin-top:12px" data-cal-done>I booked my time</button>' +
        '<p class="small muted" style="margin:14px 0 0">Your confirmation and video link come by email as soon as you book.</p>';
      main.querySelector("[data-cal-open]").addEventListener("click", function () { send(isPH ? "booking:powerhour:open" : "booking:open"); });
      main.querySelector("[data-cal-done]").addEventListener("click", function () {
        var o = {}; o[isPH ? "phBooking" : "booking"] = "the time you picked"; save(o); send(isPH ? "booking:powerhour" : "booking"); go(cal.getAttribute("data-next"));
      });
    } else if (calUrl) {
      var sep = calUrl.indexOf("?") > -1 ? "&" : "?";
      var pre = "name=" + encodeURIComponent(((lead.first || "") + " " + (lead.last || "")).trim()) + "&email=" + encodeURIComponent(lead.email || "");
      cal.innerHTML = '<iframe src="' + calUrl + sep + pre + '" style="width:100%;min-height:760px;border:0;border-radius:20px;background:#fff" title="Book your Crown Check Call"></iframe>';
      window.addEventListener("message", function (e) {
        if (e.data && (e.data.event === "calendly.event_scheduled" || e.data.type === "booking_successful")) { var o = {}; o[isPH ? "phBooking" : "booking"] = "your scheduled time"; save(o); send(isPH ? "booking:powerhour" : "booking"); go(cal.getAttribute("data-next")); }
      });
    } else {
      var days = cal.querySelector(".days"), times = cal.querySelector(".times"), picked = cal.querySelector("[data-picked]"), confirm = cal.querySelector("[data-confirm]");
      var now = new Date(), y = now.getFullYear(), m = now.getMonth();
      if (now.getDate() > 22) { m += 1; if (m > 11) { m = 0; y += 1; } }
      cal.querySelector("[data-month]").textContent = new Date(y, m, 1).toLocaleString("en-US", { month: "long", year: "numeric" });
      var first = new Date(y, m, 1).getDay(), dim = new Date(y, m + 1, 0).getDate(), html = "";
      ["S", "M", "T", "W", "T", "F", "S"].forEach(function (d) { html += '<span class="dow">' + d + "</span>"; });
      for (var b = 0; b < first; b++) html += "<span></span>";
      for (var d = 1; d <= dim; d++) {
        var dt = new Date(y, m, d), wd = dt.getDay(), avail = dt > now && wd > 0 && wd < 6 && d % 4 !== 0;
        html += '<button type="button" class="day' + (avail ? " avail" : "") + '"' + (avail ? "" : " disabled") + ' data-d="' + d + '">' + d + "</button>";
      }
      days.innerHTML = html;
      var ch = {};
      days.addEventListener("click", function (e) {
        var t = e.target.closest(".day.avail"); if (!t) return;
        days.querySelectorAll(".sel").forEach(function (s) { s.classList.remove("sel"); }); t.classList.add("sel");
        ch.date = new Date(y, m, +t.getAttribute("data-d"));
        times.innerHTML = ["10:00 AM", "11:30 AM", "1:00 PM", "3:30 PM", "6:00 PM", "7:30 PM"].map(function (h) { return '<button type="button" class="time">' + h + "</button>"; }).join("");
        times.parentNode.style.display = "block"; confirm.style.display = "none";
      });
      times.addEventListener("click", function (e) {
        var t = e.target.closest(".time"); if (!t) return;
        times.querySelectorAll(".sel").forEach(function (s) { s.classList.remove("sel"); }); t.classList.add("sel");
        picked.textContent = ch.date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }) + " at " + t.textContent + " ET";
        confirm.style.display = "block";
      });
      confirm.querySelector("button").addEventListener("click", function () {
        var o = {}; o[isPH ? "phBooking" : "booking"] = picked.textContent; save(o); send(isPH ? "booking:powerhour" : "booking", { slot: picked.textContent }); go(cal.getAttribute("data-next"));
      });
    }
  }

  /* ---------- workshop ---------- */
  var W = C.workshop || {};
  document.querySelectorAll("[data-ws-date]").forEach(function (el) { if (W.dateLabel) el.textContent = W.dateLabel; });
  document.querySelectorAll("[data-ws-join]").forEach(function (a) { if (W.joinUrl) a.href = W.joinUrl; else a.hidden = true; });  // no Zoom link yet: the note above already says it arrives by email
  var cd = document.querySelector("[data-countdown]");
  if (cd && W.startISO) {
    var end = new Date(W.startISO).getTime();
    (function tick() {
      var s = Math.max(0, Math.floor((end - Date.now()) / 1000)), parts = [Math.floor(s / 86400), Math.floor(s % 86400 / 3600), Math.floor(s % 3600 / 60), s % 60];
      cd.querySelectorAll("b").forEach(function (b, k) { b.textContent = String(parts[k]).padStart(2, "0"); });
      cd.hidden = false; if (s > 0) setTimeout(tick, 1000);
    })();
  }
  document.querySelectorAll("[data-ics]").forEach(function (a) {
    if (!W.startISO) { a.hidden = true; return; }
    a.href = "hello-new-her.ics";   // real file, written by the build from config.js (opens Add to Calendar on phones)
    a.addEventListener("click", function () { send("workshop:calendar", { kind: "ics" }); });
  });
  document.querySelectorAll("[data-gcal]").forEach(function (a) {
    if (!W.startISO) { a.hidden = true; return; }
    var st = new Date(W.startISO), en = new Date(st.getTime() + 75 * 60000);
    function f(d) { return d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z"; }
    a.href = "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent(W.title + " with Coach Kelly G") +
      "&dates=" + f(st) + "/" + f(en) + "&details=" + encodeURIComponent("7:00-8:00 PM ET live workshop. 8:00-8:15 PM ET optional Q&A with Kelly, so bring your questions.\n" + (W.joinUrl ? "Join on Zoom: " + W.joinUrl : "Your Zoom link arrives by email the day before and again one hour before we start.")) +
      "&location=" + encodeURIComponent(W.joinUrl || "Live on Zoom");
    a.addEventListener("click", function () { send("workshop:calendar", { kind: "google" }); });
  });

  /* ---------- stickiness: exit-intent saves ---------- */
  var EXIT = {
    reset: { img: "cover-reset.png", eyebrow: "Wait, Sis", title: "Before you go, take the <em>10-second</em> version", text: "Not ready for the full training? Grab my free 10-Second Reset guide: the exact pause I use before I say something I can't take back.", cta: "Send me the free Reset", href: "reset/?src=exit" },
    call: { img: "kelly-portrait.jpg", eyebrow: "Quick question", title: "Did you grab your <em>Crown Check Call</em>?", text: "It's a free 30-minute clarity and discovery call. We'll check in on where you are, what's weighing on you, and what your next step could look like.", cta: "Start my Crown Check application", href: "apply.html?src=exit" },
    toolkit: { img: "cover-reset.png", eyebrow: "Wait, Sis", title: "Start with something <em>free</em>", text: "Not ready for the toolkit today? Take my 10-Second Reset guide on me, and come back when you're ready.", cta: "Get the free Reset", href: "reset/?src=exit-shop" },
    cart: { img: "cover-toolkit.png", eyebrow: "Your order is almost done", title: "Your toolkit is <em>waiting</em> for you", text: "You're one step away from symptom trackers, daily reset rituals and affirmation cards made for this exact season. Finish in under a minute.", cta: "Finish my order", href: "" }
  };
  var exitKey = document.body.getAttribute("data-exit");
  if (exitKey === "call" && (lead.booking || lead.applied)) exitKey = null;
  if (exitKey === "reset" && (lead.tags || []).indexOf("reset-optin") > -1) exitKey = lead.booking ? null : "call";
  if (exitKey && EXIT[exitKey] && !sget("kg_exit")) {
    var x = EXIT[exitKey];
    var em = document.createElement("div");
    em.className = "modal exit"; em.setAttribute("role", "dialog"); em.setAttribute("aria-modal", "true");
    em.innerHTML = '<div class="form-card exit-card"><button type="button" class="modal-close" aria-label="Close">×</button><div class="exit-img"><img src="' + ROOT + "assets/img/" + x.img + '" alt=""></div><div><span class="eyebrow">' + x.eyebrow + '</span><h3>' + x.title + '</h3><p class="form-sub">' + x.text + '</p><a class="btn btn-block" href="' + (x.href ? ROOT + x.href : "#") + '">' + x.cta + ' →</a><button type="button" class="no-thanks modal-close-link">No thanks, maybe later</button></div></div>';
    document.body.appendChild(em);
    em.querySelector(".modal-close-link").addEventListener("click", function () { closeM(em); });
    if (!x.href) em.querySelector(".btn").addEventListener("click", function (e) { e.preventDefault(); closeM(em); var f = document.querySelector("[data-checkout] input"); if (f) f.focus(); });
    var armed = false; setTimeout(function () { armed = true; }, 6000);
    function fire() { if (!armed || sget("kg_exit") || document.querySelector(".modal.open")) return; sset("kg_exit", "1"); openM(em); send("exit:" + exitKey); }
    document.addEventListener("mouseout", function (e) { if (!e.relatedTarget && e.clientY < 8) fire(); });
    // mobile: a quick scroll back up after reading a while
    var lastY = scrollY, lastT = Date.now(), deep = false;
    window.addEventListener("scroll", function () {
      var y = scrollY, t = Date.now();
      if (y > innerHeight * 1.5) deep = true;
      if (deep && innerWidth < 760 && lastY - y > 260 && t - lastT < 300) fire();
      lastY = y; lastT = t;
    }, { passive: true });
  }

  /* ---------- stickiness: "don't forget" nudges ---------- */
  var noNudge = /^(apply|book|booked|checkout|upsell)$/.test(PAGE);
  if (!noNudge && !sget("kg_nudge")) {
    var n = null;
    if (lead.applied && !lead.booking) n = { t: "You're one step away", m: "Your application is in. Pick a time for your Crown Check Call.", c: "Pick my time", h: "book.html" };
    else if (lead.applyStarted && !lead.applied) n = { t: "Finish your application", m: "You're about 60 seconds from your free Crown Check Call.", c: "Finish now", h: "apply.html" };
    else if (lead.cart && P[lead.cart] && !owns(lead.cart)) n = { t: "Still in your cart", m: P[lead.cart].name + " is waiting for you.", c: "Finish my order", h: lead.cart === "circle" ? "circle/join.html" : "shop/checkout.html?p=" + lead.cart };
    else if (lead.email && !lead.booking && document.body.hasAttribute("data-nudge-call")) n = { t: "Did you book your call yet?", m: "Your free 30-minute Crown Check Call with Kelly is still open.", c: "Start my application", h: "apply.html?src=nudge" };
    if (n) {
      var el = document.createElement("aside");
      el.className = "nudge"; el.setAttribute("role", "status");
      el.innerHTML = '<img src="' + ROOT + 'assets/img/kelly-portrait.jpg" alt=""><div><b>' + n.t + "</b><span>" + n.m + '</span><a href="' + ROOT + n.h + '">' + n.c + ' →</a></div><button type="button" aria-label="Dismiss">×</button>';
      document.body.appendChild(el);
      el.querySelector("button").addEventListener("click", function () { el.classList.remove("show"); sset("kg_nudge", "1"); });
      el.querySelector("a").addEventListener("click", function () { send("nudge:click", { nudge: n.t }); });
      var nudgeOff = false;
      function formInView() {
        if (innerWidth >= 760) return false;
        return Array.prototype.some.call(document.querySelectorAll("form"), function (f) {
          var r = f.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0;
        });
      }
      function syncNudge() {
        if (nudgeOff) return;
        el.classList.toggle("show", !formInView() && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || ""));
      }
      document.addEventListener("focusin", function (e) {
        if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) { nudgeOff = true; el.classList.remove("show"); }
      });
      setTimeout(function () {
        syncNudge(); if (el.classList.contains("show")) send("nudge:show", { nudge: n.t });
        addEventListener("scroll", syncNudge, { passive: true });
      }, 5000);
    }
  }

  /* ---------- mobile sticky button: step aside when its form is on screen or she's typing ---------- */
  var mcta = document.querySelector(".mobile-cta");
  if (mcta) {
    var mHref = (mcta.querySelector("a") || {}).getAttribute ? mcta.querySelector("a").getAttribute("href") : "";
    var mTarget = mHref && mHref.charAt(0) === "#" && mHref.length > 1 ? document.querySelector(mHref) : null;
    var typing = false, targetSeen = false;
    function syncCta() { mcta.classList.toggle("away", typing || targetSeen); }
    // the sticky button steps aside while its form is on screen, or (pages whose button opens a pop-up)
    // while the top section with its own button and video is still in view
    var heroWithVideo = document.querySelector(".hero .video") && document.querySelector(".hero");
    var mWatch = mTarget || ((mcta.querySelector("[data-open]") || heroWithVideo) && document.querySelector(".hero"));
    if (mWatch && "IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { targetSeen = es[0].isIntersecting; syncCta(); },
        mTarget ? { rootMargin: "0px 0px -20% 0px" } : { threshold: 0.35 }).observe(mWatch);
    }
    document.addEventListener("focusin", function (e) { if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) { typing = true; syncCta(); } });
    document.addEventListener("focusout", function () { setTimeout(function () { typing = /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || ""); syncCta(); }, 50); });
  }

  /* ---------- scroll reveal ---------- */
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }); }, { threshold: .1 });
    document.querySelectorAll(".reveal").forEach(function (el) { io.observe(el); });
  } else document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("in"); });

  /* ---------- Founding Circle ---------- */
  var CC = C.circle || {};
  document.querySelectorAll("[data-circle-start]").forEach(function (el) { if (CC.startLabel) el.textContent = CC.startLabel; });
  document.querySelectorAll("[data-circle-group]").forEach(function (a) { if (CC.groupUrl) a.href = CC.groupUrl; else a.closest("[data-circle-group-wrap]") && (a.closest("[data-circle-group-wrap]").hidden = true); });

  // small API for page-level scripts (assessment form)
  window.KG_API = { send: send, save: save, load: load };

  send("view");
})();
