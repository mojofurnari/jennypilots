(function () {
  var songs = window.SONGS, lyrics = window.LYRICS || {};
  var $ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var audio = new Audio(); audio.preload = "none";
  var current = 0, wanted = false, dragging = false, list = $(".js-tracks")[0], error = $(".js-error")[0];
  var slug = function (s) { return s.file.replace(/\.mp3$/i, ""); };
  var clock = function (t) { t = Math.floor(t || 0); return Math.floor(t / 60) + ":" + ("0" + t % 60).slice(-2); };
  var el = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

  // Song list
  songs.forEach(function (s, i) {
    var li = el("li"), row = el("div", "row"), play = el("button", "play"), num = el("span", "num");
    li.id = slug(s);
    num.appendChild(el("b", "", String(i + 1)));
    num.insertAdjacentHTML("beforeend", $(".js-toggle")[0].innerHTML);
    play.appendChild(num); play.appendChild(el("span", "", s.title)); play.appendChild(el("span", "len", s.length));
    play.onclick = function () { i === current && audio.src ? toggle() : start(i); };
    var info = el("button", "info", "Info"), box = el("div", "details");
    info.setAttribute("aria-expanded", "false"); info.setAttribute("aria-label", "Info: " + s.title);
    box.hidden = true;
    box.appendChild(el("p", "", "Written by " + s.writers));
    if (lyrics[slug(s)]) box.appendChild(el("p", "words", lyrics[slug(s)]));
    info.onclick = function () { box.hidden = !box.hidden; info.setAttribute("aria-expanded", String(!box.hidden)); };
    row.appendChild(play); row.appendChild(info); li.appendChild(row); li.appendChild(box); list.appendChild(li);
  });

  // Player
  function load(i) {
    current = (i + songs.length) % songs.length;
    audio.src = "music/" + encodeURIComponent(songs[current].file);
    error.hidden = true; draw();
  }
  function start(i) { load(i); play(); }
  function play() {
    if (!audio.src) load(current);
    wanted = true;
    var p = audio.play(); if (p) p.catch(function (e) { if (e.name === "NotAllowedError") { wanted = false; draw(); } });
    if ("mediaSession" in navigator && window.MediaMetadata)
      navigator.mediaSession.metadata = new MediaMetadata({ title: songs[current].title, artist: "The Jenny Pilots", artwork: [{ src: new URL("images/share.jpg", location.href).href }] });
    draw();
  }
  function toggle() { if (audio.paused) play(); else { wanted = false; audio.pause(); } }
  function step(n) { var on = wanted; load(current + n); if (on) play(); }
  function total() { if (isFinite(audio.duration) && audio.duration) return audio.duration; var p = songs[current].length.split(":"); return p[0] * 60 + +p[1]; }
  function draw() {
    var on = !audio.paused, s = songs[current], at = audio.currentTime / total();
    document.body.classList.toggle("has-audio", on);
    $(".js-toggle").forEach(function (b) { b.classList.toggle("playing", on); b.setAttribute("aria-label", on ? "Pause" : "Play"); });
    $(".js-title").forEach(function (t) { t.textContent = s.title; });
    $(".js-time").forEach(function (t) { t.textContent = clock(audio.currentTime) + "/" + clock(total()); });
    $(".js-seek").forEach(function (r) { if (!dragging) r.value = at * 1000; r.style.setProperty("--p", r.value / 10 + "%"); });
    Array.prototype.forEach.call(list.children, function (li, i) {
      li.classList.toggle("current", i === current && !!audio.src); li.classList.toggle("playing", i === current && on);
    });
  }
  ["play", "pause", "timeupdate", "loadedmetadata", "seeked"].forEach(function (e) { audio.addEventListener(e, draw); });
  audio.addEventListener("ended", function () { wanted = true; step(1); });
  audio.addEventListener("error", function () {
    if (!audio.getAttribute("src")) return;
    wanted = false; draw(); error.textContent = "Sorry, “" + songs[current].title + "” could not be played."; error.hidden = false;
  });
  $(".js-toggle").forEach(function (b) { b.onclick = toggle; });
  $(".js-prev").forEach(function (b) { b.onclick = function () { step(-1); }; });
  $(".js-next").forEach(function (b) { b.onclick = function () { step(1); }; });
  $(".js-seek").forEach(function (r) {
    r.oninput = function () { dragging = true; r.style.setProperty("--p", r.value / 10 + "%"); };
    r.onchange = function () {
      dragging = false; if (!audio.src) load(current);
      var to = r.value / 1000 * total();
      if (audio.readyState) audio.currentTime = to;
      else { audio.addEventListener("loadedmetadata", function () { audio.currentTime = to; }, { once: true }); audio.preload = "metadata"; audio.load(); }
    };
  });
  if ("mediaSession" in navigator) try {
    navigator.mediaSession.setActionHandler("previoustrack", function () { step(-1); });
    navigator.mediaSession.setActionHandler("nexttrack", function () { step(1); });
  } catch (e) {}
  draw();

  // Links straight to a song, such as jennypilots.com/#annalyne
  function open() {
    var li = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (li && li.parentNode === list) { li.querySelector(".details").hidden = false; li.querySelector(".info").setAttribute("aria-expanded", "true"); li.scrollIntoView(); }
  }
  addEventListener("hashchange", open); open();

  // Header photos
  var slides = $(".slide"), shown = 0;
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) setInterval(function () {
    slides[shown].classList.remove("on"); shown = (shown + 1) % slides.length; slides[shown].classList.add("on");
  }, 6000);

  // Mailing list
  var form = $(".js-signup")[0], input = form.querySelector("input");
  form.onsubmit = function (e) {
    if (form.dataset.endpoint) { form.method = "post"; form.action = form.dataset.endpoint; form.target = "_blank"; input.name = form.dataset.field; return; }
    e.preventDefault();
    location.href = "mailto:info@jennypilots.com?subject=" + encodeURIComponent("Mailing list") + "&body=" + encodeURIComponent("Please add me to your mailing list: " + input.value);
  };
})();
