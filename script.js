/* ============================================================
   SeoHQ — interactions
   ============================================================ */
(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- scroll reveal ---- */
  var revealables = document.querySelectorAll('.reveal');
  if (reduced || !('IntersectionObserver' in window)) {
    revealables.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    revealables.forEach(function (el) { io.observe(el); });
  }

  /* ---- hero background video ---- */
  var hero = document.querySelector('.hero-video');
  if (hero) {
    if (reduced) {
      hero.pause();
      hero.removeAttribute('autoplay');
    } else {
      // iOS low-power mode rejects autoplay; the poster frame stays up, so
      // swallow the rejection rather than letting it surface as an error
      var started = hero.play();
      if (started && typeof started.catch === 'function') started.catch(function () {});

      // don't burn cycles decoding a video nobody is looking at
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              var r = hero.play();
              if (r && typeof r.catch === 'function') r.catch(function () {});
            } else {
              hero.pause();
            }
          });
        }, { threshold: 0 }).observe(hero);
      }
    }
  }

  /* ---- mobile menu ---- */
  var toggle = document.querySelector('.nav-toggle');
  var menu = document.getElementById('mobile-menu');
  if (toggle && menu) {
    var scrollY = 0;

    var setMenu = function (open) {
      menu.classList.toggle('is-open', open);
      toggle.classList.toggle('is-active', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      // inert keeps the closed panel out of the tab order and a11y tree
      if (open) { menu.removeAttribute('inert'); } else { menu.setAttribute('inert', ''); }

      // lock the page behind the overlay without losing scroll position
      if (open) {
        scrollY = window.scrollY;
        document.body.style.position = 'fixed';
        document.body.style.top = -scrollY + 'px';
        document.body.style.width = '100%';
      } else if (document.body.style.position === 'fixed') {
        document.body.style.position = '';
        document.body.style.top = '';
        document.body.style.width = '';
        window.scrollTo(0, scrollY);
      }
    };

    toggle.addEventListener('click', function () {
      setMenu(!menu.classList.contains('is-open'));
    });

    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('is-open')) {
        setMenu(false);
        toggle.focus();
      }
    });

    // a menu left open while rotating/resizing to desktop would strand the lock
    window.addEventListener('resize', function () {
      if (window.innerWidth > 1024 && menu.classList.contains('is-open')) setMenu(false);
    });
  }

  /* ---- testimonial carousel ---- */
  var rail = document.getElementById('quotes');
  if (rail) {
    document.querySelectorAll('.qbtn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var card = rail.querySelector('.quote');
        if (!card) return;
        var step = card.getBoundingClientRect().width + 18;
        rail.scrollBy({
          left: step * Number(btn.dataset.dir),
          behavior: reduced ? 'auto' : 'smooth'
        });
      });
    });
  }

  /* ---- accordion: one open at a time ---- */
  var items = document.querySelectorAll('.faq-list details');
  items.forEach(function (item) {
    item.addEventListener('toggle', function () {
      if (!item.open) return;
      items.forEach(function (other) {
        if (other !== item) other.open = false;
      });
    });
  });
})();
