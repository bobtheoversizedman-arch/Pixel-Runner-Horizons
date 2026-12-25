// ── PRH TUTORIAL RUNTIME (v5) ────────────────────────────────────────────────
// The "How to Play" guide. It is plain DOM on top of the app. Every page shows a
// real picture of the game (captured from the game itself) and small pixel icons.
// It opens on the first visit, after RESET PROGRESS, and from the HOW TO PLAY button.
// Globals set by the generator before this code: PRH_TUT_TEXT, PRH_TUT_SPRITES, PRH_TUT_IMAGES.
var PRH_TUT_SEEN_KEY = "pixel_runner_tutorial_seen_v1";
var prhTutState = { open: false, page: 0, source: "menu", lang: "en", overlay: null, lastFocus: null, busy: false };

function prhTutorialLang() {
  try {
    var l = loadSavedLanguage();
    return PRH_TUT_TEXT[l] ? l : "en";
  } catch (e) {
    return "en";
  }
}
function prhTutorialText(lang) {
  var code = lang || prhTutorialLang();
  return PRH_TUT_TEXT[code] || PRH_TUT_TEXT.en;
}
function prhTutorialLangDir() {
  try {
    var meta = getLanguageMeta(prhTutState.lang);
    return meta && meta.dir === "rtl" ? "rtl" : "ltr";
  } catch (e) {
    return prhTutState.lang === "ar" ? "rtl" : "ltr";
  }
}
function prhTutEl(tag, className, text) {
  var el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined && text !== null) el.textContent = text;
  return el;
}

// ── pixel icon helpers (16x16 icons for the bullet list) ──────────────────
function prhTutDrawSprite(ctx, def, x, y, scale) {
  if (!def || !def.r || !def.p || !def.cols) return;
  var s = scale || 1;
  var rows = def.r;
  var pal = def.p;
  var cols = def.cols;
  for (var ry = 0; ry < rows.length; ry++) {
    var row = rows[ry];
    for (var rx = 0; rx < row.length; rx++) {
      var ch = row.charAt(rx);
      if (!ch || ch === ".") continue;
      var idx = pal.indexOf(ch);
      if (idx < 0 || idx >= cols.length) continue;
      ctx.fillStyle = cols[idx];
      ctx.fillRect(x + rx * s, y + ry * s, s, s);
    }
  }
}
function prhTutDrawIcon(canvas, iconName) {
  var def = PRH_TUT_SPRITES["ico_" + iconName] || PRH_TUT_SPRITES[iconName];
  if (!def) return;
  var ctx = canvas.getContext && canvas.getContext("2d");
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, 16, 16);
  prhTutDrawSprite(ctx, def, 0, 0, 1);
}
function prhTutSplitLead(text) {
  var at = text.indexOf(": ");
  if (at > 0 && at < 42) {
    return { lead: text.slice(0, at + 1), rest: text.slice(at + 1) };
  }
  var spaced = text.indexOf(" : ");
  if (spaced > 0 && spaced < 40) {
    return { lead: text.slice(0, spaced + 2), rest: text.slice(spaced + 2) };
  }
  var wide = text.indexOf("\uFF1A");
  if (wide > 0 && wide < 24) {
    return { lead: text.slice(0, wide + 1), rest: text.slice(wide + 1) };
  }
  return { lead: "", rest: text };
}

// ── overlay DOM ────────────────────────────────────────────────────────────
function prhTutBuildOverlay() {
  var T = prhTutorialText(prhTutState.lang);
  var dir = prhTutorialLangDir();
  var overlay = prhTutEl("div", "prh-tut-overlay");
  overlay.id = "prh-tutorial-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-labelledby", "prh-tut-title");
  overlay.setAttribute("aria-describedby", "prh-tut-intro");
  overlay.setAttribute("data-source", prhTutState.source);
  overlay.setAttribute("data-lang", prhTutState.lang);

  var card = prhTutEl("div", "prh-tut-card");
  card.id = "prh-tut-card";
  card.setAttribute("dir", dir);
  card.setAttribute("data-lang", prhTutState.lang);
  card.setAttribute("data-source", prhTutState.source);

  // top bar
  var top = prhTutEl("div", "prh-tut-topbar");
  var brand = prhTutEl("div", "prh-tut-brand");
  var logo = document.createElement("img");
  logo.className = "prh-tut-logo";
  logo.src = PRH_TUT_IMAGES.logo;
  logo.alt = "";
  logo.setAttribute("aria-hidden", "true");
  brand.appendChild(logo);
  var btxt = prhTutEl("div", "prh-tut-brandtext");
  btxt.appendChild(prhTutEl("div", "prh-tut-brandline", "PIXEL RUNNER HORIZONS"));
  var titleEl = prhTutEl("h2", "prh-tut-title", T.openBtn);
  titleEl.id = "prh-tut-title";
  btxt.appendChild(titleEl);
  brand.appendChild(btxt);
  top.appendChild(brand);

  var topRight = prhTutEl("div", "prh-tut-topright");
  var badge = prhTutEl("span", "prh-tut-badge", T.badgeFirst);
  badge.id = "prh-tut-badge";
  topRight.appendChild(badge);
  var skip = prhTutEl("button", "prh-tut-skip", T.skip + " \u00D7");
  skip.id = "prh-tut-skip";
  skip.type = "button";
  skip.title = T.closeTitle;
  skip.setAttribute("data-prh-tut", "skip");
  topRight.appendChild(skip);
  top.appendChild(topRight);
  card.appendChild(top);

  // body
  var body = prhTutEl("div", "prh-tut-body");
  body.id = "prh-tut-body";
  var artwrap = prhTutEl("div", "prh-tut-artwrap");
  var art = document.createElement("img");
  art.id = "prh-tut-art";
  art.className = "prh-tut-art";
  art.alt = "";
  art.setAttribute("aria-hidden", "true");
  artwrap.appendChild(art);
  var cap = prhTutEl("div", "prh-tut-artcaption", "");
  cap.id = "prh-tut-artcaption";
  artwrap.appendChild(cap);
  body.appendChild(artwrap);

  var content = prhTutEl("div", "prh-tut-content");
  content.id = "prh-tut-content";
  var kicker = prhTutEl("div", "prh-tut-kicker", "");
  kicker.id = "prh-tut-kicker";
  content.appendChild(kicker);
  var heading = prhTutEl("h3", "prh-tut-heading", "");
  heading.id = "prh-tut-heading";
  content.appendChild(heading);
  var intro = prhTutEl("p", "prh-tut-intro", "");
  intro.id = "prh-tut-intro";
  content.appendChild(intro);
  var list = prhTutEl("ul", "prh-tut-list", "");
  list.id = "prh-tut-list";
  content.appendChild(list);
  var tip = prhTutEl("div", "prh-tut-tip", "");
  tip.id = "prh-tut-tip";
  content.appendChild(tip);
  body.appendChild(content);
  var bodyWrap = prhTutEl("div", "prh-tut-bodywrap");
  bodyWrap.id = "prh-tut-bodywrap";
  bodyWrap.appendChild(body);
  var cue = prhTutEl("div", "prh-tut-scrollcue", "");
  cue.id = "prh-tut-scrollcue";
  cue.setAttribute("aria-hidden", "true");
  bodyWrap.appendChild(cue);
  card.appendChild(bodyWrap);

  // footer
  var foot = prhTutEl("div", "prh-tut-footer");
  var dots = prhTutEl("div", "prh-tut-dots", "");
  dots.id = "prh-tut-dots";
  dots.setAttribute("role", "tablist");
  dots.setAttribute("aria-label", T.dotsLabel);
  foot.appendChild(dots);
  var count = prhTutEl("span", "prh-tut-count", "");
  count.id = "prh-tut-count";
  foot.appendChild(count);
  var actions = prhTutEl("div", "prh-tut-actions");
  var back = prhTutEl("button", "prh-tut-btn prh-tut-back", "");
  back.id = "prh-tut-back";
  back.type = "button";
  back.setAttribute("data-prh-tut", "back");
  actions.appendChild(back);
  var next = prhTutEl("button", "prh-tut-btn prh-tut-next", "");
  next.id = "prh-tut-next";
  next.type = "button";
  next.setAttribute("data-prh-tut", "next");
  actions.appendChild(next);
  foot.appendChild(actions);
  var hint = prhTutEl("div", "prh-tut-keyhint", T.keyHint);
  hint.id = "prh-tut-keyhint";
  foot.appendChild(hint);
  card.appendChild(foot);

  var live = prhTutEl("div", "prh-tut-sr", "");
  live.id = "prh-tut-live";
  live.setAttribute("aria-live", "polite");
  card.appendChild(live);

  overlay.appendChild(card);

  // events
  skip.addEventListener("click", function () {
    prhTutorialClose();
  });
  back.addEventListener("click", function () {
    prhTutGo(-1);
  });
  next.addEventListener("click", function () {
    prhTutGo(1);
  });
  dots.addEventListener("click", function (e) {
    var t = e.target;
    while (t && t !== dots && !(t.getAttribute && t.getAttribute("data-page") !== null)) t = t.parentNode;
    if (t && t !== dots && t.getAttribute) {
      var idx = Number(t.getAttribute("data-page"));
      if (idx >= 0 && idx < T.pages.length) {
        prhTutState.page = idx;
        prhTutRender();
      }
    }
  });
  body.addEventListener("scroll", prhTutUpdateScrollCue, { passive: true });
  return overlay;
}

function prhTutUpdateScrollCue() {
  var overlay = prhTutState.overlay;
  if (!overlay) return;
  var body = overlay.querySelector("#prh-tut-body");
  var wrap = overlay.querySelector("#prh-tut-bodywrap");
  var cue = overlay.querySelector("#prh-tut-scrollcue");
  if (!body || !wrap) return;
  var T = prhTutorialText(prhTutState.lang);
  var remaining = body.scrollHeight - body.clientHeight - body.scrollTop;
  if (remaining > 8) wrap.classList.add("has-more");
  else wrap.classList.remove("has-more");
  if (cue) cue.textContent = "\u25BC " + T.scrollCue + " \u25BC";
}

function prhTutOnResize() {
  if (prhTutState.open) prhTutUpdateScrollCue();
}

function prhTutRender() {
  var overlay = prhTutState.overlay;
  if (!overlay) return;
  var T = prhTutorialText(prhTutState.lang);
  var total = T.pages.length;
  var page = Math.max(0, Math.min(total - 1, prhTutState.page));
  prhTutState.page = page;
  var data = T.pages[page];
  var dir = prhTutorialLangDir();
  var rtl = dir === "rtl";
  var card = overlay.querySelector("#prh-tut-card");
  if (card) card.setAttribute("data-page", String(page));

  var badge = overlay.querySelector("#prh-tut-badge");
  if (badge) {
    var src = prhTutState.source;
    badge.textContent = src === "first" ? T.badgeFirst : src === "reset" ? T.badgeReset : T.badgeMenu;
    badge.className = "prh-tut-badge is-" + (src === "first" ? "first" : src === "reset" ? "reset" : "menu");
  }
  var kicker = overlay.querySelector("#prh-tut-kicker");
  if (kicker) kicker.textContent = T.stepLabel.replace("{n}", String(page + 1)).replace("{total}", String(total)) + " \u00B7 " + data.kicker;
  var heading = overlay.querySelector("#prh-tut-heading");
  if (heading) heading.textContent = data.title;
  var intro = overlay.querySelector("#prh-tut-intro");
  if (intro) intro.textContent = data.intro;
  var cap = overlay.querySelector("#prh-tut-artcaption");
  if (cap) cap.textContent = T.artCaptions[page] || "";

  // Real game picture for this page (captured from the game, files in tutorial-art/).
  var art = overlay.querySelector("#prh-tut-art");
  if (art) {
    var srcImg = PRH_TUT_IMAGES.pages[page];
    if (srcImg && art.getAttribute("src") !== srcImg) art.setAttribute("src", srcImg);
  }

  var list = overlay.querySelector("#prh-tut-list");
  if (list) {
    while (list.firstChild) list.removeChild(list.firstChild);
    var tones = ["sky", "pink", "green", "amber", "violet"];
    for (var i = 0; i < data.bullets.length; i++) {
      var b = data.bullets[i];
      var li = prhTutEl("li", "prh-tut-item tone-" + tones[i % tones.length]);
      var ic = document.createElement("canvas");
      ic.width = 16;
      ic.height = 16;
      ic.className = "prh-tut-icon";
      ic.setAttribute("aria-hidden", "true");
      if (b.icon) prhTutDrawIcon(ic, b.icon);
      li.appendChild(ic);
      var txt = prhTutEl("div", "prh-tut-itemtext", "");
      if (b.keys && b.keys.length) {
        var keys = prhTutEl("span", "prh-tut-keys", "");
        for (var k = 0; k < b.keys.length; k++) keys.appendChild(prhTutEl("kbd", "prh-tut-kbd", b.keys[k]));
        txt.appendChild(keys);
      }
      var parts = prhTutSplitLead(b.text);
      if (parts.lead) txt.appendChild(prhTutEl("strong", "prh-tut-lead", parts.lead));
      txt.appendChild(document.createTextNode(parts.rest));
      li.appendChild(txt);
      list.appendChild(li);
    }
  }

  var tip = overlay.querySelector("#prh-tut-tip");
  if (tip) {
    while (tip.firstChild) tip.removeChild(tip.firstChild);
    tip.appendChild(prhTutEl("span", "prh-tut-tiptag", T.tipLabel));
    tip.appendChild(prhTutEl("span", "prh-tut-tiptext", data.tip || ""));
  }

  var dots = overlay.querySelector("#prh-tut-dots");
  if (dots) {
    while (dots.firstChild) dots.removeChild(dots.firstChild);
    for (var d = 0; d < total; d++) {
      var dot = prhTutEl("button", "prh-tut-dot" + (d === page ? " is-active" : d < page ? " is-done" : ""), "");
      dot.type = "button";
      dot.setAttribute("role", "tab");
      dot.setAttribute("data-page", String(d));
      dot.setAttribute("aria-selected", d === page ? "true" : "false");
      dot.setAttribute("aria-label", T.pageLabel.replace("{n}", String(d + 1)));
      dot.title = T.pageLabel.replace("{n}", String(d + 1));
      dots.appendChild(dot);
    }
  }
  var count = overlay.querySelector("#prh-tut-count");
  if (count) count.textContent = (page + 1) + " / " + total;

  var back = overlay.querySelector("#prh-tut-back");
  if (back) {
    back.textContent = rtl ? T.back + " \u25B6" : "\u25C0 " + T.back;
    back.disabled = page === 0;
  }
  var next = overlay.querySelector("#prh-tut-next");
  if (next) {
    var last = page === total - 1;
    if (last) {
      next.textContent = rtl ? "\u25C0 " + T.start : T.start + " \u25B6";
      next.className = "prh-tut-btn prh-tut-next is-start";
    } else {
      next.textContent = rtl ? "\u25C0 " + T.next : T.next + " \u25B6";
      next.className = "prh-tut-btn prh-tut-next";
    }
  }
  var keyhint = overlay.querySelector("#prh-tut-keyhint");
  if (keyhint) keyhint.textContent = T.keyHint;
  var body = overlay.querySelector("#prh-tut-body");
  if (body) body.scrollTop = 0;
  prhTutUpdateScrollCue();
  window.setTimeout(prhTutUpdateScrollCue, 0);
  window.setTimeout(prhTutUpdateScrollCue, 180);
  var live = overlay.querySelector("#prh-tut-live");
  if (live) live.textContent = (page + 1) + " / " + total + " " + data.title;
}

function prhTutGo(delta) {
  if (!prhTutState.open) return;
  var T = prhTutorialText(prhTutState.lang);
  var total = T.pages.length;
  var next = prhTutState.page + delta;
  if (next >= total) {
    prhTutorialClose();
    return;
  }
  if (next < 0) next = 0;
  if (next === prhTutState.page) return;
  prhTutState.page = next;
  prhTutRender();
}

function prhTutFocusables() {
  var overlay = prhTutState.overlay;
  if (!overlay) return [];
  var all = overlay.querySelectorAll("button:not([disabled]), [href], [tabindex]:not([tabindex='-1'])");
  var out = [];
  for (var i = 0; i < all.length; i++) {
    if (all[i].offsetParent !== null) out.push(all[i]);
  }
  return out;
}

function prhTutOnKeyDown(e) {
  if (!prhTutState.open) return;
  e.stopPropagation();
  var key = e.key;
  var rtl = prhTutorialLangDir() === "rtl";
  if (key === "Escape" || key === "Esc") {
    if (e.preventDefault) e.preventDefault();
    prhTutorialClose();
    return;
  }
  if (key === "ArrowRight" || key === "ArrowLeft") {
    if (e.preventDefault) e.preventDefault();
    var forward = rtl ? key === "ArrowLeft" : key === "ArrowRight";
    prhTutGo(forward ? 1 : -1);
    return;
  }
  if (key === "Tab") {
    var items = prhTutFocusables();
    if (!items.length) return;
    var first = items[0];
    var last = items[items.length - 1];
    var active = document.activeElement;
    var inside = prhTutState.overlay && prhTutState.overlay.contains(active);
    if (e.shiftKey && (active === first || !inside)) {
      if (e.preventDefault) e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (active === last || !inside)) {
      if (e.preventDefault) e.preventDefault();
      first.focus();
    }
    return;
  }
  if (key === "Enter" || key === " ") {
    var ae = document.activeElement;
    var isBtn = ae && (ae.tagName === "BUTTON" || ae.tagName === "A");
    if (!isBtn) {
      if (e.preventDefault) e.preventDefault();
      if (key === " ") {
        var items2 = prhTutFocusables();
        var nextBtn = prhTutState.overlay && prhTutState.overlay.querySelector("#prh-tut-next");
        if (nextBtn) nextBtn.click();
        else if (items2.length) items2[0].click();
      } else {
        prhTutGo(1);
      }
    }
  }
}
function prhTutOnKeyUp(e) {
  if (prhTutState.open) e.stopPropagation();
}

function prhTutRemoveOverlay(restoreFocus) {
  window.removeEventListener("keydown", prhTutOnKeyDown, true);
  window.removeEventListener("keyup", prhTutOnKeyUp, true);
  window.removeEventListener("keypress", prhTutOnKeyUp, true);
  window.removeEventListener("resize", prhTutOnResize);
  var overlay = prhTutState.overlay;
  if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
  prhTutState.overlay = null;
  prhTutState.open = false;
  prhTutState.busy = false;
  if (restoreFocus !== false) {
    try {
      var target = prhTutState.lastFocus;
      if (target && target.focus && document.contains(target)) target.focus({ preventScroll: true });
      else {
        var btn = document.getElementById("btn-open-tutorial");
        if (btn && btn.focus) btn.focus({ preventScroll: true });
      }
    } catch (e) {
    }
  }
  prhTutState.lastFocus = null;
}

function prhTutorialClose() {
  if (!prhTutState.open) return;
  try {
    safeStorageSet(PRH_TUT_SEEN_KEY, "1");
  } catch (e) {
  }
  prhTutRemoveOverlay(true);
}

function prhTutorialOpen(source) {
  try {
    if (prhTutState.busy || prhTutState.open) return;
    if (typeof document === "undefined" || !document.body) return;
    prhTutState.busy = true;
    var lang = prhTutorialLang();
    prhTutState.lang = lang;
    prhTutState.source = source === "first" || source === "first-visit" ? "first" : source === "reset" || source === "reset-progress" ? "reset" : "menu";
    prhTutState.page = 0;
    prhTutState.lastFocus = document.activeElement;
    var overlay = prhTutBuildOverlay();
    document.body.appendChild(overlay);
    prhTutState.overlay = overlay;
    prhTutState.open = true;
    prhTutState.busy = false;
    window.addEventListener("keydown", prhTutOnKeyDown, true);
    window.addEventListener("keyup", prhTutOnKeyUp, true);
    window.addEventListener("keypress", prhTutOnKeyUp, true);
    window.addEventListener("resize", prhTutOnResize);
    prhTutRender();
    try {
      var nextBtn = overlay.querySelector("#prh-tut-next");
      if (nextBtn && nextBtn.focus) nextBtn.focus({ preventScroll: true });
    } catch (e) {
    }
  } catch (e) {
    prhTutState.busy = false;
  }
}

function prhTutorialBoot() {
  try {
    if (safeStorageGet(PRH_TUT_SEEN_KEY)) return;
    var tries = 0;
    var iv = window.setInterval(function () {
      tries += 1;
      var loading = document.getElementById("loading-screen");
      var menu = document.getElementById("main-menu-overlay");
      if ((!loading && menu) || tries > 200) {
        window.clearInterval(iv);
        if (!menu) return;
        window.setTimeout(function () {
          try {
            if (!safeStorageGet(PRH_TUT_SEEN_KEY) && !prhTutState.open) prhTutorialOpen("first-visit");
          } catch (e) {
          }
        }, 380);
      }
    }, 150);
  } catch (e) {
  }
}

if (typeof window !== "undefined") {
  window.__prhTutorial = {
    open: function (src) {
      prhTutorialOpen(src || "menu");
    },
    close: function () {
      prhTutorialClose();
    },
    isOpen: function () {
      return prhTutState.open;
    },
    page: function () {
      return prhTutState.page;
    }
  };
  window.setTimeout(prhTutorialBoot, 300);
}
