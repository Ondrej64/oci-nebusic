// Formulář podnětu: mapa, fotky, kontrola polí a odeslání do Google Tabulky.
(function () {
  "use strict";

  var cfg = window.OCI_CONFIG || {};
  var DEMO = !cfg.endpoint;
  var MAX_PHOTOS = 3;
  var MAX_SIDE = 1600;          // delší strana fotky po zmenšení (px)
  var JPEG_QUALITY = 0.8;
  var startedAt = Date.now();

  var $ = function (id) { return document.getElementById(id); };
  var form = $("podnet");
  var photos = [];              // { dataUrl }
  var point = null;             // { lat, lng }

  if (DEMO) $("demo").hidden = false;

  // ---------- Mapa ----------
  var map = L.map("map", { scrollWheelZoom: false }).setView(cfg.mapCenter || [50.1108, 14.3236], cfg.mapZoom || 15);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">přispěvatelé OpenStreetMap</a>'
  }).addTo(map);
  L.Icon.Default.imagePath = "assets/vendor/images/";
  var marker = null;

  function setPoint(lat, lng, zoom) {
    point = { lat: +lat.toFixed(6), lng: +lng.toFixed(6) };
    if (!marker) {
      marker = L.marker([lat, lng], { draggable: true }).addTo(map);
      marker.on("dragend", function () {
        var p = marker.getLatLng();
        setPoint(p.lat, p.lng);
      });
    } else {
      marker.setLatLng([lat, lng]);
    }
    if (zoom) map.setView([lat, lng], zoom);
    $("map-status").textContent = "Místo je označené. Špendlík můžete přetáhnout.";
    clearError("misto");
  }

  map.on("click", function (e) { setPoint(e.latlng.lat, e.latlng.lng); });

  $("geo").addEventListener("click", function () {
    if (!navigator.geolocation) {
      $("map-status").textContent = "Váš prohlížeč polohu nepodporuje. Klikněte prosím do mapy.";
      return;
    }
    $("map-status").textContent = "Zjišťuji polohu…";
    navigator.geolocation.getCurrentPosition(
      function (pos) { setPoint(pos.coords.latitude, pos.coords.longitude, 17); },
      function () { $("map-status").textContent = "Polohu se nepodařilo zjistit. Klikněte prosím do mapy."; },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  });

  // ---------- Fotky ----------
  // Fotku překreslíme přes canvas: tím se zmenší a zároveň zmizí EXIF (poloha, zařízení).
  function shrink(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
        var w = Math.round(img.naturalWidth * scale);
        var h = Math.round(img.naturalHeight * scale);
        var c = document.createElement("canvas");
        c.width = w; c.height = h;
        c.getContext("2d").drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL("image/jpeg", JPEG_QUALITY));
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(); };
      img.src = url;
    });
  }

  function renderPhotos() {
    var list = $("photo-list");
    list.textContent = "";
    photos.forEach(function (p, i) {
      var li = document.createElement("li");
      var img = document.createElement("img");
      img.src = p.dataUrl;
      img.alt = "Fotka " + (i + 1);
      var del = document.createElement("button");
      del.type = "button";
      del.textContent = "×";
      del.setAttribute("aria-label", "Odebrat fotku " + (i + 1));
      del.addEventListener("click", function () { photos.splice(i, 1); renderPhotos(); });
      li.appendChild(img); li.appendChild(del);
      list.appendChild(li);
    });
    $("fotky").disabled = photos.length >= MAX_PHOTOS;
  }

  $("fotky").addEventListener("change", function (e) {
    clearError("fotky");
    var files = Array.prototype.slice.call(e.target.files || []);
    var room = MAX_PHOTOS - photos.length;
    if (files.length > room) showError("fotky", "Můžete přiložit nejvýše 3 fotky.");
    files.slice(0, room).reduce(function (chain, f) {
      return chain.then(function () {
        if (f.size > 25 * 1024 * 1024) throw new Error("big");
        return shrink(f).then(function (d) { photos.push({ dataUrl: d }); renderPhotos(); });
      }).catch(function () {
        showError("fotky", "Fotka je příliš velká nebo v nepodporovaném formátu (JPG, PNG, HEIC).");
      });
    }, Promise.resolve());
    e.target.value = "";
  });

  // ---------- Naléhavost a souhlas ----------
  form.querySelectorAll('input[name="nalehavost"]').forEach(function (r) {
    r.addEventListener("change", function () {
      $("danger").hidden = form.nalehavost.value !== "Nebezpečné";
    });
  });

  function hasContact() { return $("email").value.trim() !== "" || $("jmeno").value.trim() !== ""; }
  function toggleConsent() { $("souhlas-field").hidden = !hasContact(); if (!hasContact()) clearError("souhlas"); }
  $("email").addEventListener("input", toggleConsent);
  $("jmeno").addEventListener("input", toggleConsent);

  // ---------- Kontrola polí ----------
  var fieldOf = { kategorie: "kategorie", nazev: "nazev", popis: "popis", misto: "adresa", email: "email", souhlas: "souhlas", fotky: "fotky" };

  function showError(key, msg) {
    $(key + "-err").textContent = msg;
    var f = $(fieldOf[key]);
    if (f && key !== "fotky") f.setAttribute("aria-invalid", "true");
  }
  function clearError(key) {
    $(key + "-err").textContent = "";
    var f = $(fieldOf[key]);
    if (f) f.removeAttribute("aria-invalid");
  }
  ["kategorie", "nazev", "popis", "email"].forEach(function (k) {
    $(fieldOf[k]).addEventListener("input", function () { clearError(k); });
  });
  $("adresa").addEventListener("input", function () { clearError("misto"); });
  $("souhlas").addEventListener("change", function () { clearError("souhlas"); });

  function validate() {
    var bad = [];
    var v = function (id) { return $(id).value.trim(); };
    if (!v("kategorie")) { showError("kategorie", "Vyberte prosím kategorii."); bad.push("kategorie"); }
    if (!v("nazev") || v("nazev").length > 80) { showError("nazev", "Napište prosím krátký název (max. 80 znaků)."); bad.push("nazev"); }
    if (v("popis").length < 5) { showError("popis", "Popište prosím podnět alespoň jednou větou."); bad.push("popis"); }
    if (!point && !v("adresa")) { showError("misto", "Označte prosím místo v mapě nebo napište adresu."); bad.push("adresa"); }
    if (v("email") && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v("email"))) { showError("email", "Zkontrolujte prosím e-mailovou adresu."); bad.push("email"); }
    if (hasContact() && !$("souhlas").checked) { showError("souhlas", "Bez souhlasu nemůžeme kontakt uložit. Vymažte ho, nebo souhlas zaškrtněte."); bad.push("souhlas"); }
    if (bad.length) $(bad[0]).focus();
    return bad.length === 0;
  }

  // ---------- Odeslání ----------
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    $("send-err").textContent = "";
    if (!validate()) return;

    var payload = {
      kategorie: $("kategorie").value,
      nazev: $("nazev").value.trim(),
      popis: $("popis").value.trim(),
      lat: point ? point.lat : "",
      lng: point ? point.lng : "",
      adresa: $("adresa").value.trim(),
      nalehavost: form.nalehavost.value,
      email: $("email").value.trim(),
      jmeno: $("jmeno").value.trim(),
      souhlas: hasContact() && $("souhlas").checked,
      fotky: photos.map(function (p) { return p.dataUrl; }),
      web: $("web").value,                          // past na roboty
      sekund: Math.round((Date.now() - startedAt) / 1000)
    };

    var btn = $("send");
    btn.disabled = true;
    btn.textContent = "Odesíláme…";

    var request = DEMO
      ? new Promise(function (r) { setTimeout(function () { r({ ok: true, id: "DEMO-" + new Date().getFullYear() + "-0001" }); }, 800); })
      : fetch(cfg.endpoint, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" }, // bez CORS preflight
          body: JSON.stringify(payload)
        }).then(function (r) { return r.json(); });

    request.then(function (res) {
      if (!res || !res.ok) throw new Error(res && res.error);
      $("podnet-id").textContent = res.id;
      $("form-view").hidden = true;
      $("thanks-view").hidden = false;
      $("thanks-view").focus();
      window.scrollTo(0, 0);
    }).catch(function () {
      $("send-err").textContent = "Podnět se nepodařilo odeslat. Zkontrolujte připojení a zkuste to znovu. Vyplněné údaje zůstaly zachované.";
      btn.disabled = false;
      btn.textContent = "Odeslat podnět";
    });
  });
})();
