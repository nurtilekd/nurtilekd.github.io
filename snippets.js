/* ─── Snippets ───────────────────────────────────────────────────────────── */

(function () {
  "use strict";

  /* ════════════════════════════════════════════════════════════════════════
     SNIPPET MANIFEST
     ──────────────────────────────────────────────────────────────────────
     Metadata only — actual content lives in  snippets/<file>.md
     To add a snippet: create the .md file, then add an entry here.
       topic   the tool it's about; a new name starts a new group
     Start the .md at the first paragraph or ## heading: the title comes
     from here.
     ════════════════════════════════════════════════════════════════════ */

  var snippets = [
    {
      file: "dataloader-iteration.md",
      title: "DataLoader iteration cheat sheet",
      topic: "PyTorch",
      date: "2026-11-09",
      description: "Three ways to request batches, and what happens to the order."
    }
  ];

  var indexEl  = document.getElementById("snippetIndex");
  var esc      = Reader.esc;
  var niceDate = Reader.niceDate;

  /* ════════════════════════════════════════════════════════════════════════
     ORDER BY TOPIC
     ──────────────────────────────────────────────────────────────────────
     Newest first. `ordered` is the display order (also used for prev / next).
     ════════════════════════════════════════════════════════════════════ */

  var ordered = [];
  var groups  = [];
  var topics  = [];

  var newest = snippets.slice().sort(function (a, b) {
    return b.date.localeCompare(a.date);
  });

  newest.forEach(function (s) {
    if (topics.indexOf(s.topic) === -1) topics.push(s.topic);
  });

  topics.forEach(function (topic) {
    var indices = newest
      .filter(function (s) { return s.topic === topic; })
      .map(function (s) { return ordered.push(s) - 1; });
    groups.push({ label: topic, indices: indices });
  });

  /* ════════════════════════════════════════════════════════════════════════
     RENDER INDEX (grouped list on the main page)
     ════════════════════════════════════════════════════════════════════ */

  function renderRow(i) {
    var s = ordered[i];
    return (
      '<li class="paper-row">' +
        '<a class="paper-row-main" data-index="' + i + '" href="' +
            esc(Reader.hrefFor("snippet", Reader.slugOf(s))) + '">' +
          '<span class="paper-row-title">' + esc(s.title) + '</span>' +
          '<span class="paper-row-meta">' + esc(s.description) + '</span>' +
        '</a>' +
        '<div class="paper-row-side">' +
          '<span class="paper-row-meta">' + niceDate(s.date) + '</span>' +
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
        Reader.open("snippet", parseInt(this.dataset.index, 10));
      });
    });
  }

  /* ════════════════════════════════════════════════════════════════════════
     MARKDOWN → HTML (fenced blocks with a language get colours)
     ════════════════════════════════════════════════════════════════════ */

  function renderSnippet(md) {
    var holder = document.createElement("div");
    holder.innerHTML = marked.parse(md);

    if (window.hljs) {
      holder.querySelectorAll('pre code[class*="language-"]').forEach(function (block) {
        hljs.highlightElement(block);
      });
    }

    return holder.innerHTML;
  }

  /* ════════════════════════════════════════════════════════════════════════
     READER
     ════════════════════════════════════════════════════════════════════ */

  Reader.register({
    route:   "snippet",
    dir:     "snippets/",
    heading: "All Snippets",
    items:   ordered,
    groups:  function () { return groups; },
    render:  renderSnippet,
    header:  function (s) {
      return (
        '<header class="paper-head">' +
          '<div class="paper-head-topic">' + esc(s.topic) + '</div>' +
          '<h1>' + esc(s.title) + '</h1>' +
          '<div class="paper-head-byline">' + niceDate(s.date) + '</div>' +
        '</header>'
      );
    }
  });

  /* ════════════════════════════════════════════════════════════════════════
     INIT
     ════════════════════════════════════════════════════════════════════ */

  renderIndex();
})();
