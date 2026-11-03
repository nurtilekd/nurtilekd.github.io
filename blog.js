/* ─── Blog ───────────────────────────────────────────────────────────────── */

(function () {
  "use strict";

  /* ════════════════════════════════════════════════════════════════════════
     POST MANIFEST
     ──────────────────────────────────────────────────────────────────────
     Metadata only — actual content lives in  blogs/<file>.md
     To add a post: create the .md file, then add a line here.
     ════════════════════════════════════════════════════════════════════ */

  var posts = [
    {
      file: "hello-world.md",
      title: "Hello, World!",
      date: "2026-03-04",
      description: "Why I started this blog and what I plan to write about."
    }
  ];

  var grid = document.getElementById("postGrid");
  var esc  = Reader.esc;

  /* ════════════════════════════════════════════════════════════════════════
     RENDER POST CARDS
     ════════════════════════════════════════════════════════════════════ */

  function renderCards() {
    if (posts.length === 0) {
      grid.innerHTML = '<p class="post-grid-empty">Nothing here yet.</p>';
      return;
    }

    grid.innerHTML = posts.map(function (p, i) {
      return (
        '<div class="post-card" data-index="' + i + '">' +
          '<div class="post-card-title">' + esc(p.title) + '</div>' +
          '<div class="post-card-date">' + niceDate(p.date) + '</div>' +
          '<div class="post-card-desc">' + esc(p.description) + '</div>' +
        '</div>'
      );
    }).join("");

    grid.querySelectorAll(".post-card").forEach(function (card) {
      card.addEventListener("click", function () {
        Reader.open("post", parseInt(this.dataset.index, 10));
      });
    });
  }

  /* ════════════════════════════════════════════════════════════════════════
     READER
     ════════════════════════════════════════════════════════════════════ */

  Reader.register({
    route:   "post",
    dir:     "blogs/",
    heading: "All Posts",
    items:   posts,
    header:  function (p) {
      return '<h1>' + esc(p.title) + '</h1>' +
             '<div class="reader-date">' + niceDate(p.date) + '</div>';
    }
  });

  /* ════════════════════════════════════════════════════════════════════════
     HELPERS
     ════════════════════════════════════════════════════════════════════ */

  function niceDate(iso) {
    var p = iso.split("-");
    var m = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    return m[parseInt(p[1], 10) - 1] + " " + parseInt(p[2], 10) + ", " + p[0];
  }

  /* ════════════════════════════════════════════════════════════════════════
     INIT
     ════════════════════════════════════════════════════════════════════ */

  renderCards();
})();
