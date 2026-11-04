/* ─── Papers ─────────────────────────────────────────────────────────────── */

(function () {
  "use strict";

  /* ════════════════════════════════════════════════════════════════════════
     PAPER MANIFEST
     ──────────────────────────────────────────────────────────────────────
     Metadata only — reading notes live in  papers/<file>.md
     To add a paper: create the .md file, then add an entry here.
       topic   one of the ids in `topics` below
       status  "pass1" | "pass2" | "implemented"
       url     link to the original (arXiv abstract or PDF)
     ════════════════════════════════════════════════════════════════════ */

  var papers = [
    {
      file: "resnet.md",
      title: "Deep Residual Learning for Image Recognition",
      authors: "Kaiming He, Xiangyu Zhang, Shaoqing Ren, Jian Sun",
      year: 2015,
      topic: "basics",
      status: "pass2",
      url: "https://arxiv.org/abs/1512.03385"
    },
    {
      file: "how-to-read-a-paper.md",
      title: "How to Read a Paper",
      authors: "S. Keshav",
      year: 2007,
      topic: "meta",
      status: "pass2",
      url: "https://web.stanford.edu/class/cs114/reading-keshav.pdf"
    }
  ];

  /* Topics, in the order they appear on the page */
  var topics = [
    { id: "meta",       label: "On reading papers" },
    { id: "basics",     label: "Deep learning basics" },
    { id: "sequences",  label: "Sequences & attention" },
    { id: "language",   label: "Language models" },
    { id: "generative", label: "Generative models" },
    { id: "vision",     label: "Vision" }
  ];

  var statuses = {
    pass1:       { label: "Pass 1",      desc: "read for the main idea" },
    pass2:       { label: "Pass 2",      desc: "worked through the details and math" },
    implemented: { label: "Implemented", desc: "reproduced in code" }
  };

  var indexEl  = document.getElementById("paperIndex");
  var legendEl = document.getElementById("paperLegend");
  var esc      = Reader.esc;

  /* ════════════════════════════════════════════════════════════════════════
     ORDER BY TOPIC
     ──────────────────────────────────────────────────────────────────────
     `ordered` is the display order (also used for prev / next).
     Papers with an unknown topic land in "Other" instead of vanishing.
     ════════════════════════════════════════════════════════════════════ */

  var ordered = [];
  var groups  = [];

  function knownTopic(id) {
    return topics.some(function (t) { return t.id === id; });
  }

  topics.concat([{ id: null, label: "Other" }]).forEach(function (t) {
    var indices = [];
    papers.forEach(function (p) {
      var inGroup = t.id === null ? !knownTopic(p.topic) : p.topic === t.id;
      if (inGroup) {
        indices.push(ordered.length);
        ordered.push(p);
      }
    });
    if (indices.length) groups.push({ label: t.label, indices: indices });
  });

  function topicLabel(p) {
    for (var i = 0; i < topics.length; i++) {
      if (topics[i].id === p.topic) return topics[i].label;
    }
    return "Other";
  }

  /* ════════════════════════════════════════════════════════════════════════
     SMALL PIECES
     ════════════════════════════════════════════════════════════════════ */

  function badge(status) {
    var s = statuses[status];
    var key = s ? status : "unknown";
    return '<span class="status-badge status-' + key + '">' +
             esc(s ? s.label : status) +
           '</span>';
  }

  function sourceLink(p, className, text) {
    if (!p.url) return "";
    var label = text || (/arxiv\.org/.test(p.url) ? "arXiv" : "PDF");
    return '<a class="' + className + '" href="' + esc(p.url) + '" target="_blank" rel="noopener">' +
             esc(label) + ' ↗' +
           '</a>';
  }

  /* long author lists → "First Author et al." in the index */
  function shortAuthors(authors) {
    var names = authors.split(",");
    return names.length > 4 ? names[0].trim() + " et al." : authors;
  }

  /* ════════════════════════════════════════════════════════════════════════
     RENDER INDEX (grouped list on the main page)
     ════════════════════════════════════════════════════════════════════ */

  function renderLegend() {
    legendEl.innerHTML = Object.keys(statuses).map(function (key) {
      return '<li>' + badge(key) + '<span>' + esc(statuses[key].desc) + '</span></li>';
    }).join("");
  }

  function renderRow(i) {
    var p = ordered[i];
    return (
      '<li class="paper-row">' +
        '<a class="paper-row-main" data-index="' + i + '" href="' +
            esc(Reader.hrefFor("paper", Reader.slugOf(p))) + '">' +
          '<span class="paper-row-title">' + esc(p.title) + '</span>' +
          '<span class="paper-row-meta">' + esc(shortAuthors(p.authors)) + ' · ' + esc(p.year) + '</span>' +
        '</a>' +
        '<div class="paper-row-side">' +
          badge(p.status) +
          sourceLink(p, "paper-row-source") +
        '</div>' +
      '</li>'
    );
  }

  function renderIndex() {
    if (ordered.length === 0) {
      indexEl.innerHTML = '<p class="post-grid-empty">Nothing here yet.</p>';
      return;
    }

    indexEl.innerHTML = groups.map(function (g) {
      return (
        '<div class="paper-group">' +
          '<h3 class="paper-group-title">' + esc(g.label) +
            '<span class="paper-group-count">' + g.indices.length + '</span>' +
          '</h3>' +
          '<ul class="paper-list">' + g.indices.map(renderRow).join("") + '</ul>' +
        '</div>'
      );
    }).join("");

    indexEl.querySelectorAll(".paper-row-main").forEach(function (a) {
      a.addEventListener("click", function (e) {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // new tab etc.
        e.preventDefault();
        Reader.open("paper", parseInt(this.dataset.index, 10));
      });
    });
  }

  /* ════════════════════════════════════════════════════════════════════════
     NOTES → HTML
     ──────────────────────────────────────────────────────────────────────
     Math and [[links]] are pulled out before marked runs, so marked never
     sees TeX (no _emphasis_ or \escape mangling), then put back after.
     Code spans and fenced blocks are matched first and left untouched.
     ════════════════════════════════════════════════════════════════════ */

  var PROTECT = new RegExp(
    "(```[\\s\\S]*?```|~~~[\\s\\S]*?~~~|`[^`\\n]*`)" + // 1  code
    "|(\\\\\\$)" +                                      // 2  escaped \$
    "|\\$\\$([\\s\\S]+?)\\$\\$" +                       // 3  $$display$$
    "|\\$((?:\\\\.|[^$\\\\\\n])+?)\\$" +                // 4  $inline$
    "|\\[\\[([^\\]|]+)(?:\\|([^\\]]+))?\\]\\]",         // 5  [[slug]]  6 |label
    "g"
  );

  function renderNotes(md) {
    var slots = [];

    function hold(html) {
      slots.push(html);
      return "PAPERSLOT" + (slots.length - 1) + "X";
    }

    var safe = md.replace(PROTECT, function (all, code, escaped, display, inline, slug, label, offset, src) {
      if (code || escaped) return all;
      if (display !== undefined) return hold(math(display, true));
      if (inline !== undefined) {
        /* "$5 and $10" is money, not math */
        var looksLikeMath = !/^\s|\s$/.test(inline) && !/\d/.test(src.charAt(offset + all.length));
        return looksLikeMath ? hold(math(inline, false)) : all;
      }
      return hold(paperLink(slug, label));
    });

    return marked.parse(safe).replace(/PAPERSLOT(\d+)X/g, function (_, n) {
      return slots[+n];
    });
  }

  function math(tex, display) {
    try {
      return katex.renderToString(tex, { displayMode: display, throwOnError: false });
    } catch (e) {
      return '<code>' + esc(tex) + '</code>';   // KaTeX failed to load
    }
  }

  /* [[resnet]] → link to that paper's notes; plain text if it doesn't exist */
  function paperLink(slug, label) {
    slug  = slug.trim();
    label = label && label.trim();
    var i = Reader.find("paper", slug);
    if (i < 0) return esc(label || slug);
    return '<a class="paper-ref" href="' + esc(Reader.hrefFor("paper", slug)) + '">' +
             esc(label || ordered[i].title) +
           '</a>';
  }

  /* ════════════════════════════════════════════════════════════════════════
     READER
     ════════════════════════════════════════════════════════════════════ */

  Reader.register({
    route:   "paper",
    dir:     "papers/",
    heading: "All Papers",
    items:   ordered,
    groups:  function () { return groups; },
    render:  renderNotes,
    header:  function (p) {
      return (
        '<header class="paper-head">' +
          '<div class="paper-head-topic">' + esc(topicLabel(p)) + '</div>' +
          '<h1>' + esc(p.title) + '</h1>' +
          '<div class="paper-head-byline">' + esc(p.authors) + ' · ' + esc(p.year) + '</div>' +
          '<div class="paper-head-actions">' +
            badge(p.status) +
            sourceLink(p, "paper-head-source", "Read the paper") +
          '</div>' +
        '</header>'
      );
    }
  });

  /* ════════════════════════════════════════════════════════════════════════
     INIT
     ════════════════════════════════════════════════════════════════════ */

  renderLegend();
  renderIndex();
})();
