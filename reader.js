/* ─── Reader ─────────────────────────────────────────────────────────────── */
/*  Shared full-screen reader for the blog (#post/…) and papers (#paper/…).   */

var Reader = (function () {
  "use strict";

  /* ════════════════════════════════════════════════════════════════════════
     COLLECTIONS
     ──────────────────────────────────────────────────────────────────────
     A collection is one kind of readable item, registered with:
       route    URL prefix: "post" → #post/<slug>
       dir      folder holding <slug>.md
       heading  left sidebar heading
       items    metadata array in display order (each has .file)
       header   function (item) → HTML shown above the text
       groups   optional function () → [{ label, indices }] for the sidebar
       render   optional function (md) → HTML, defaults to marked.parse
     ════════════════════════════════════════════════════════════════════ */

  var collections = {};            // route → collection

  function register(col) {
    col.cache = {};                // file → rendered HTML
    collections[col.route] = col;
  }

  function slugOf(item) {
    return item.file.replace(/\.md$/, "");
  }

  function hrefFor(route, slug) {
    return "#" + route + "/" + slug;
  }

  function find(route, slug) {
    var items = collections[route].items;
    for (var i = 0; i < items.length; i++) {
      if (slugOf(items[i]) === slug) return i;
    }
    return -1;
  }

  /* ════════════════════════════════════════════════════════════════════════
     DOM REFERENCES
     ════════════════════════════════════════════════════════════════════ */

  var overlay   = document.getElementById("readerOverlay");
  var contentEl = document.getElementById("readerContent");
  var listEl    = document.getElementById("readerList");
  var tocListEl = document.getElementById("readerTocList");
  var menuBtn   = document.getElementById("readerMenuBtn");
  var prevBtn   = document.getElementById("prevPost");
  var nextBtn   = document.getElementById("nextPost");
  var prevLabel = document.getElementById("prevLabel");
  var nextLabel = document.getElementById("nextLabel");

  var current     = null;          // { col, index } of the open item
  var backdrop    = null;
  var tocObserver = null;          // reused IntersectionObserver

  /* ════════════════════════════════════════════════════════════════════════
     FETCH + PARSE MARKDOWN
     ════════════════════════════════════════════════════════════════════ */

  function load(col, index, cb) {
    var file = col.items[index].file;

    if (col.cache[file]) {
      cb(col.cache[file]);
      return;
    }

    fetch(col.dir + file)
      .then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.text();
      })
      .then(function (md) {
        var html = col.render ? col.render(md) : marked.parse(md);
        col.cache[file] = html;
        cb(html);
      })
      .catch(function () {
        cb('<p style="opacity:.5">Could not load this page.</p>');
      });
  }

  /* ════════════════════════════════════════════════════════════════════════
     OPEN / CLOSE READER
     ════════════════════════════════════════════════════════════════════ */

  function open(route, index, skipPush) {
    var col  = collections[route];
    var item = col.items[index];
    current  = { col: col, index: index };

    /* show loading state immediately */
    overlay.classList.add("open");
    document.body.classList.add("reader-open");
    contentEl.innerHTML = '<p class="reader-loading">Loading…</p>';
    tocListEl.innerHTML = "";

    renderSidebar();
    updateNav();

    /* push browser history so back button works */
    if (!skipPush) {
      history.pushState(null, "", hrefFor(route, slugOf(item)));
    }

    /* fetch and render (ignore it if another item was opened meanwhile) */
    load(col, index, function (html) {
      if (!current || current.col !== col || current.index !== index) return;
      contentEl.innerHTML = col.header(item) + html;
      contentEl.scrollTop = 0;
      buildToc();
    });
  }

  function close(skipPush) {
    if (!overlay.classList.contains("open")) return;
    overlay.classList.remove("open");
    document.body.classList.remove("reader-open");
    closeDrawer();
    current = null;

    if (!skipPush) {
      history.pushState(null, "", window.location.pathname); // back to clean URL
    }
  }

  /* ════════════════════════════════════════════════════════════════════════
     HISTORY (back / forward, direct links, #paper/… links inside notes)
     ════════════════════════════════════════════════════════════════════ */

  function syncToHash() {
    var m = location.hash.match(/^#([\w-]+)\/(.+)$/);
    var index = m && collections[m[1]] ? find(m[1], decodeURIComponent(m[2])) : -1;

    if (index >= 0) {
      open(m[1], index, true);
    } else {
      close(true);
    }
  }

  window.addEventListener("popstate", syncToHash);

  /* runs after every collection has registered */
  document.addEventListener("DOMContentLoaded", syncToHash);

  /* ════════════════════════════════════════════════════════════════════════
     TOPBAR NAV → closes reader
     ════════════════════════════════════════════════════════════════════ */

  document.querySelectorAll(".site-nav a").forEach(function (link) {
    link.addEventListener("click", function () {
      close();
    });
  });

  /* Escape key also closes */
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && overlay.classList.contains("open")) {
      close();
    }
  });

  /* ════════════════════════════════════════════════════════════════════════
     LEFT SIDEBAR (item list)
     ════════════════════════════════════════════════════════════════════ */

  function renderSidebar() {
    var col = current.col;
    var groups = col.groups
      ? col.groups()
      : [{ label: null, indices: col.items.map(function (_, i) { return i; }) }];

    listEl.innerHTML = "";

    var heading = document.createElement("h3");
    heading.className = "reader-list-heading";
    heading.textContent = col.heading;
    listEl.appendChild(heading);

    groups.forEach(function (g) {
      if (g.label) {
        var label = document.createElement("div");
        label.className = "reader-list-group";
        label.textContent = g.label;
        listEl.appendChild(label);
      }

      g.indices.forEach(function (i) {
        var item = col.items[i];
        var a = document.createElement("a");
        a.className = "reader-list-link" + (i === current.index ? " active" : "");
        a.textContent = item.title;
        a.href = hrefFor(col.route, slugOf(item));
        a.addEventListener("click", function (e) {
          e.preventDefault();
          open(col.route, i);
          closeDrawer();
        });
        listEl.appendChild(a);
      });
    });
  }

  /* ════════════════════════════════════════════════════════════════════════
     RIGHT SIDEBAR (table of contents)
     ════════════════════════════════════════════════════════════════════ */

  function buildToc() {
    tocListEl.innerHTML = "";
    if (tocObserver) tocObserver.disconnect();

    var headings = contentEl.querySelectorAll("h2, h3");

    headings.forEach(function (h, i) {
      var id = "s-" + i;
      h.id = id;

      var li = document.createElement("li");
      var a  = document.createElement("a");
      a.className = "reader-toc-link" + (h.tagName === "H3" ? " depth-3" : "");
      a.textContent = h.textContent;
      a.href = "#" + id;
      a.addEventListener("click", function (e) {
        e.preventDefault();
        h.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      li.appendChild(a);
      tocListEl.appendChild(li);
    });

    /* scroll-based highlight */
    if ("IntersectionObserver" in window && headings.length) {
      var links = tocListEl.querySelectorAll(".reader-toc-link");
      tocObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            links.forEach(function (l) { l.classList.remove("active"); });
            var hit = tocListEl.querySelector('a[href="#' + entry.target.id + '"]');
            if (hit) hit.classList.add("active");
          }
        });
      }, { root: contentEl, rootMargin: "-10% 0px -80% 0px" });

      headings.forEach(function (h) { tocObserver.observe(h); });
    }
  }

  /* ════════════════════════════════════════════════════════════════════════
     PREV / NEXT
     ════════════════════════════════════════════════════════════════════ */

  function updateNav() {
    var items   = current.col.items;
    var i       = current.index;
    var hasPrev = i > 0;
    var hasNext = i < items.length - 1;

    prevBtn.disabled = !hasPrev;
    nextBtn.disabled = !hasNext;
    prevLabel.textContent = hasPrev ? items[i - 1].title : "";
    nextLabel.textContent = hasNext ? items[i + 1].title : "";
  }

  prevBtn.addEventListener("click", function () {
    if (current && current.index > 0) open(current.col.route, current.index - 1);
  });

  nextBtn.addEventListener("click", function () {
    if (current && current.index < current.col.items.length - 1) {
      open(current.col.route, current.index + 1);
    }
  });

  /* ════════════════════════════════════════════════════════════════════════
     MOBILE DRAWER
     ════════════════════════════════════════════════════════════════════ */

  function ensureBackdrop() {
    if (!backdrop) {
      backdrop = document.createElement("div");
      backdrop.className = "reader-backdrop";
      overlay.appendChild(backdrop);
      backdrop.addEventListener("click", closeDrawer);
    }
  }

  function openDrawer() {
    ensureBackdrop();
    listEl.classList.add("drawer-open");
    backdrop.classList.add("visible");
  }

  function closeDrawer() {
    listEl.classList.remove("drawer-open");
    if (backdrop) backdrop.classList.remove("visible");
  }

  menuBtn.addEventListener("click", openDrawer);

  /* ════════════════════════════════════════════════════════════════════════
     HELPERS
     ════════════════════════════════════════════════════════════════════ */

  /* safe for both text and attribute values */
  function esc(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function niceDate(iso) {
    var p = iso.split("-");
    var m = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    return m[parseInt(p[1], 10) - 1] + " " + parseInt(p[2], 10) + ", " + p[0];
  }

  return {
    register: register,
    open:     open,
    find:     find,
    slugOf:   slugOf,
    hrefFor:  hrefFor,
    esc:      esc,
    niceDate: niceDate
  };
})();
