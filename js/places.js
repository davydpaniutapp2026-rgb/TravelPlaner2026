// Екран «Місця»: карусель міст + акордеон «Культура / Активний відпочинок / Гастрономія».
// Місця, рейтинги й ціни беруться з window.TRAVEL_DATA (data.js).
(function () {
  var root = document.getElementById('placesRoot');
  var data = window.TRAVEL_DATA;
  if (!root || !data || !data.cities) return;

  var CATS = [
    { key: 'culture', label: 'Культура',
      icon: '<path d="M12 2 2 7v2h20V7L12 2zm-7 9v7H3v2h18v-2h-2v-7h-2v7h-4v-7h-2v7H7v-7H5z"/>' },
    { key: 'active', label: 'Активний відпочинок',
      icon: '<path d="M13.49 5.48c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm-3.6 13.9 1-4.4 2.1 2v6h2v-7.5l-2.1-2 .6-3c1.3 1.5 3.3 2.5 5.5 2.5v-2c-1.9 0-3.5-1-4.3-2.4l-1-1.6c-.4-.6-1-1-1.7-1-.3 0-.5.1-.8.1l-5.2 2.2v4.7h2v-3.4l1.8-.7-1.6 8.1-4.9-1-.4 2 7 1.4z"/>' },
    { key: 'food', label: 'Гастрономія',
      icon: '<path d="M11 9H9V2H7v7H5V2H3v7c0 2.12 1.66 3.84 3.75 3.97V22h2.5v-9.03C11.34 12.84 13 11.12 13 9V2h-2v7zm5-3v8h2.5v8H21V2c-2.76 0-5 2.24-5 4z"/>' }
  ];

  // side — з якого боку у фреймі стоїть назва міста. Для Риму фрейму немає — сторона й опис умовні.
  var META = [
    { name: 'Барселона', side: 'left',  desc: 'Сонячне місто з неймовірною архітектурою, пляжами та атмосферою Іспанії' },
    { name: 'Париж',     side: 'right', desc: 'Місто кохання з неповторним шармом та вишуканими вуличками і кав’ярнями' },
    { name: 'Лісабон',   side: 'right', desc: 'Сонячне місце з багатою історією та неймовірними краєвидами' },
    { name: 'Стамбул',   side: 'left',  desc: 'Місто двох континентів із багатовіковою історією, величними мечетями та східною атмосферою' },
    { name: 'Відень',    side: 'left',  desc: 'Імперська столиця музики та кав’ярень, де розкішні палаци поєднуються з атмосферою класичної Європи' },
    { name: 'Будапешт',  side: 'right', desc: 'Перлина Дунаю з красивою архітектурою, історичними мостами та затишними вуличками' },
    { name: 'Амстердам', side: 'right', desc: 'Столиця каналів із барвистими будинками, світовими музеями та невимушеною атмосферою' },
    { name: 'Рим',       side: 'right', desc: 'Вічне місто, де античні руїни, площі та затишні тратторії стоять поруч на кожному кроці' }
  ].filter(function (m) { return data.cities[m.name]; });

  if (!META.length) return;

  var ICON_STAR = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';
  var ICON_TICKET = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M22 10V6a2 2 0 0 0-2-2H4c-1.1 0-1.99.9-1.99 2v4c1.1 0 1.99.9 1.99 2s-.89 2-2 2v4c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2v-4c-1.1 0-2-.9-2-2s.9-2 2-2z"/></svg>';
  function arrow(dir) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="' + (dir === 'prev' ? '15 5 8 12 15 19' : '9 5 16 12 9 19') + '"/></svg>';
  }

  // «Безкоштовно», «12 €» або діапазон «26-40 €» (економ–комфорт)
  function priceLabel(p) {
    var a = p.price_econ, b = p.price_comf;
    if (!a && !b) return 'Безкоштовно';
    if (a === b) return a + ' €';
    return a + '-' + b + ' €';
  }

  var idx = 0;
  var openKey = null;

  function placeHTML(cityName, p) {
    var src = window.TravelImages ? window.TravelImages.placeImage(cityName, p) : '';
    return '<li class="place">' +
      '<div class="place__img">' + (src ? '<img src="' + src + '" alt="" loading="lazy" onerror="this.remove()">' : '') + '</div>' +
      '<div class="place__body">' +
        '<span class="place__name">' + p.name + '</span>' +
        '<div class="place__meta">' +
          '<span class="place__rate">' + ICON_STAR + '<b>' + p.rating + '</b></span>' +
          '<span class="place__price">' + ICON_TICKET + '<b>' + priceLabel(p) + '</b></span>' +
        '</div>' +
      '</div></li>';
  }

  function sectionHTML(cityName, cat) {
    var open = openKey === cat.key;
    var items = data.cities[cityName].places.filter(function (p) { return p.type === cat.key; });
    return '<div class="acc' + (open ? ' is-open' : '') + '">' +
      '<button type="button" class="acc__head" data-cat="' + cat.key + '" aria-expanded="' + open + '">' +
        '<svg class="acc__icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' + cat.icon + '</svg>' +
        '<span>' + cat.label + '</span><i class="acc__chev" aria-hidden="true"></i>' +
      '</button>' +
      (open
        ? '<div class="acc__body"><ul class="place-row">' + items.map(function (p) { return placeHTML(cityName, p); }).join('') + '</ul>' +
            (items.length > 4 ? '<button type="button" class="place-more" aria-label="Далі">' + arrow('next') + '</button>' : '') +
          '</div>'
        : '') +
    '</div>';
  }

  function render() {
    var c = META[idx];
    var hero = window.TravelImages ? window.TravelImages.cityImage(c.name) : '';
    root.innerHTML =
      '<button type="button" class="place-arrow" data-dir="prev" aria-label="Попереднє місто">' + arrow('prev') + '</button>' +
      '<article class="place-card" data-side="' + c.side + '">' +
        '<div class="place-hero" style="--hero:url(\'' + hero + '\')">' +
          '<div class="place-hero__text"><h2>' + c.name + '</h2><p>' + c.desc + '</p></div>' +
        '</div>' +
        '<div class="place-panel">' + CATS.map(function (cat) { return sectionHTML(c.name, cat); }).join('') + '</div>' +
      '</article>' +
      '<button type="button" class="place-arrow" data-dir="next" aria-label="Наступне місто">' + arrow('next') + '</button>';
  }

  root.addEventListener('click', function (e) {
    var arr = e.target.closest('.place-arrow');
    if (arr) {
      idx = (idx + (arr.dataset.dir === 'next' ? 1 : META.length - 1)) % META.length;
      openKey = null;
      render();
      return;
    }
    var head = e.target.closest('.acc__head');
    if (head) {
      openKey = openKey === head.dataset.cat ? null : head.dataset.cat;
      render();
      return;
    }
    if (e.target.closest('.place-more')) {
      var row = root.querySelector('.place-row');
      if (row) row.scrollBy({ left: row.clientWidth * 0.8, behavior: 'smooth' });
    }
  });

  render();
})();
