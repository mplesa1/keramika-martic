// Zajedničko ponašanje: povećanje fotografija s listanjem, ulazak pri pomicanju, brojanje brojki.
(function(){
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // --- povećanje fotografije, s listanjem naprijed i nazad ---
  var dlg = document.createElement('dialog');
  dlg.className = 'lb';
  dlg.innerHTML = '<button type="button" class="lb-close">Zatvori</button>' +
    '<button type="button" class="lb-prev" aria-label="Prethodna fotografija">\u2039</button>' +
    '<button type="button" class="lb-next" aria-label="Sljedeća fotografija">\u203A</button>' +
    '<img alt=""><p><span class="lb-cap"></span><span class="lb-count"></span></p>';
  document.body.appendChild(dlg);
  var big = dlg.querySelector('img'), cap = dlg.querySelector('.lb-cap'), count = dlg.querySelector('.lb-count');
  var list = [], at = 0;

  function show(i){
    at = (i + list.length) % list.length;
    var img = list[at].querySelector('img'), c = list[at].querySelector('figcaption');
    big.src = img.getAttribute('src'); // puna veličina, ne manja inačica iz srcset
    big.alt = img.alt;
    cap.textContent = c ? c.textContent : '';
    count.textContent = (at + 1) + ' / ' + list.length;
  }
  document.addEventListener('click', function(e){
    var f = e.target.closest && e.target.closest('.gallery figure');
    if (!f || !dlg.showModal) return;
    // lista se samo kroz fotografije koje su trenutno prikazane (poštuje filtar)
    list = Array.prototype.filter.call(f.parentNode.querySelectorAll('figure'), function(x){ return !x.hidden; });
    show(list.indexOf(f));
    dlg.showModal();
  });
  dlg.addEventListener('click', function(e){
    if (e.target === dlg || e.target.classList.contains('lb-close')) dlg.close();
    else if (e.target.classList.contains('lb-prev')) show(at - 1);
    else if (e.target.classList.contains('lb-next') || e.target === big) show(at + 1);
  });
  dlg.addEventListener('keydown', function(e){
    if (e.key === 'ArrowLeft') show(at - 1);
    if (e.key === 'ArrowRight') show(at + 1);
  });
  var x0 = null;
  dlg.addEventListener('touchstart', function(e){ x0 = e.touches[0].clientX; }, {passive: true});
  dlg.addEventListener('touchend', function(e){
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 40) show(at + (dx < 0 ? 1 : -1));
  });

  if (still || !('IntersectionObserver' in window)) return;

  // --- ulazak pri pomicanju, samo za ono što je ispod prvog zaslona ---
  var io = new IntersectionObserver(function(es){
    es.forEach(function(en){ if (en.isIntersecting){ en.target.classList.add('in'); io.unobserve(en.target); } });
  }, {rootMargin: '0px 0px -8% 0px'});
  document.querySelectorAll('.head, .svc, .steps li, .proc, .build figure, .gallery figure, .swatches figure, .faq details').forEach(function(el, i){
    if (el.getBoundingClientRect().top < innerHeight) return;
    el.classList.add('rv');
    el.style.transitionDelay = (i % 3) * 80 + 'ms';
    io.observe(el);
  });

  // --- animacija gradnje kreće tek kad dođe na ekran, i staje kad ode s njega ---
  var proc = document.querySelector('.proc');
  if (proc) {
    proc.classList.add('wait');
    new IntersectionObserver(function(es){
      es.forEach(function(en){ proc.classList.toggle('wait', !en.isIntersecting); });
    }, {threshold: 0.4}).observe(proc);
  }

  // --- brojke se odbroje kad dođu u vidno polje ---
  var co = new IntersectionObserver(function(es){
    es.forEach(function(en){
      if (!en.isIntersecting) return;
      co.unobserve(en.target);
      var el = en.target, to = +el.dataset.count, t0 = performance.now();
      (function tick(t){
        var k = Math.min(1, (t - t0) / 1100);
        el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(tick);
      })(t0);
    });
  });
  document.querySelectorAll('[data-count]').forEach(function(el){ co.observe(el); });
})();

// izbornik na mobitelu
(function(){
  var b = document.getElementById('menu-btn'), n = document.getElementById('nav');
  if (!b || !n) return;
  b.addEventListener('click', function(){
    var o = n.classList.toggle('open');
    b.setAttribute('aria-expanded', o ? 'true' : 'false');
  });
  n.addEventListener('click', function(e){
    if (e.target.tagName === 'A') { n.classList.remove('open'); b.setAttribute('aria-expanded', 'false'); }
  });
})();
