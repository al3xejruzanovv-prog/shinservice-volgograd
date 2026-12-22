/* ШинСервис — общий скрипт (ES5, без зависимостей) */
(function () {
  'use strict';

  function ready(fn) {
    if (document.readyState !== 'loading') { fn(); }
    else { document.addEventListener('DOMContentLoaded', fn); }
  }

  /* Год в футере */
  function initYear() {
    var nodes = document.querySelectorAll('.js-year');
    var y = String(new Date().getFullYear());
    for (var i = 0; i < nodes.length; i++) { nodes[i].textContent = y; }
  }

  /* Мобильное меню */
  function initNav() {
    var toggle = document.querySelector('.js-nav-toggle');
    var nav = document.querySelector('.js-nav');
    if (!toggle || !nav) { return; }

    function closeNav() {
      nav.classList.remove('nav-open');
      toggle.setAttribute('aria-expanded', 'false');
    }

    toggle.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = nav.classList.toggle('nav-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    document.addEventListener('click', function (e) {
      if (nav.classList.contains('nav-open') &&
          !nav.contains(e.target) &&
          !toggle.contains(e.target)) {
        closeNav();
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' || e.keyCode === 27) { closeNav(); }
    });
  }

  /* Модальное окно: запись */
  function openModal(id) {
    var modal = document.getElementById(id);
    if (!modal || !modal.classList.contains('modal-overlay')) { return; }
    modal.classList.add('on');
    document.body.style.overflow = 'hidden';
    var x = modal.querySelector('.modal-x');
    if (x) { x.focus(); }
  }

  function closeModal(modal) {
    if (!modal) { return; }
    modal.classList.remove('on');
    document.body.style.overflow = '';
  }

  function closeAllModals() {
    var open = document.querySelectorAll('.modal-overlay.on');
    for (var i = 0; i < open.length; i++) { closeModal(open[i]); }
  }

  /* Публичный хук */
  window.__openModal = function (id) { openModal(id); };

  function initModals() {
    /* Открытие по .js-book */
    document.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('.js-book')) {
        e.preventDefault();
        openModal('modal-book');
        return;
      }
      /* Крестик */
      if (e.target.closest && e.target.closest('.modal-x')) {
        closeModal(e.target.closest('.modal-overlay'));
        return;
      }
      /* Клик по фону */
      if (e.target.classList && e.target.classList.contains('modal-overlay')) {
        closeModal(e.target);
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' || e.keyCode === 27) { closeAllModals(); }
    });
  }

  ready(function () {
    initNav();
    initYear();
    initModals();
  });
})();
