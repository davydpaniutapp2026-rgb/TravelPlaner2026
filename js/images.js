// images.js — відповідність «місто / місце → файл фото».
// Експортує window.TravelImages.cityImage(місто) і placeImage(місто, місце).
//
// Схема файлів:
//   img/cities/<slug>.jpg                — фото міста (hero на екрані «Місця», банер плану)
//   img/places/<slug>/<type>-<N>.jpg     — фото місця; N — порядковий номер (з 1)
//                                          серед місць цього типу в data.js
//                                          (culture / active / food), у порядку масиву.
// Якщо файлу немає, <img> прибирається через onerror, і лишається сірий фрейм.
(function () {
  var SLUG = {
    'Лісабон': 'lisbon', 'Барселона': 'barcelona', 'Рим': 'rome', 'Париж': 'paris',
    'Стамбул': 'istanbul', 'Будапешт': 'budapest', 'Відень': 'vienna', 'Амстердам': 'amsterdam'
  };

  function slug(city) { return SLUG[city] || ''; }

  function cityImage(city) {
    var s = slug(city);
    return s ? 'img/cities/' + s + '.jpg' : '';
  }

  function placeImage(city, place) {
    var s = slug(city);
    var data = window.TRAVEL_DATA;
    if (!s || !place || !data || !data.cities[city]) return '';
    var same = data.cities[city].places.filter(function (p) { return p.type === place.type; });
    var n = -1;
    for (var i = 0; i < same.length; i++) {
      if (same[i] === place || same[i].name === place.name) { n = i + 1; break; }
    }
    return n > 0 ? 'img/places/' + s + '/' + place.type + '-' + n + '.jpg' : '';
  }

  window.TravelImages = { cityImage: cityImage, placeImage: placeImage };
})();
