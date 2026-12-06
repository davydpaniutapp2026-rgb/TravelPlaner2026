// Перемикання екранів за хешем: #home, #planner, #places, #plans
(function () {
  var VIEWS = ['home', 'planner', 'places', 'plans'];

  function show() {
    var hash = location.hash.replace('#', '');
    var view = VIEWS.indexOf(hash) !== -1 ? hash : 'home';

    document.body.setAttribute('data-view', view);
    VIEWS.forEach(function (v) {
      var el = document.getElementById('view-' + v);
      if (el) el.classList.toggle('hidden', v !== view);
    });
    document.querySelectorAll('.nav-link').forEach(function (link) {
      var active = link.getAttribute('data-view') === view;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    window.scrollTo(0, 0);
  }

  window.addEventListener('hashchange', show);
  show();
})();
