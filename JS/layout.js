const mega = Object.entries(LEVELS).map(([k, v]) => `<div><img src="${v.img}" alt="" loading="lazy"><h4>${k}</h4>${v.list.map(n => `<a href="tour.html?t=${slug(n)}">${n}</a>`).join("")}</div>`).join("");
$("#site-header").outerHTML = `<header class="hd" id="hd"><a class="brand" href="index.html"><img class="header-logo" src="images/Trekkalogo.png" alt="" width="48" height="48"><span>Trekkaholic<small>Adventure</small></span></a>
<button class="burger" id="burger" aria-label="Mở menu" aria-expanded="false"><i></i><i></i><i></i></button>
<nav class="nav" id="nav"><div class="mega-wrap" id="mw"><button class="mega-btn" id="megaBtn" aria-expanded="false" aria-controls="mega">Tour ▾</button><div class="mega" id="mega">${mega}</div></div>
<a href="index.html#tours">Cấp độ</a><a href="tour.html">Danh sách tour</a><a href="news.html">Tin tức</a><a href="about.html">Về chúng tôi</a><a href="index.html#contact">Liên hệ</a><a class="tel" href="tel:+84900000000">0900 888 999</a></nav></header>`;
$("#site-footer").outerHTML = `<footer class="ft"><div class="wrap"><strong>Công ty TNHH CHUYẾN ĐI ĐÁNG NHỚ Adventure</strong>
<nav><a href="tour.html">Tour</a><a href="news.html">Tin tức</a><a href="about.html">Về chúng tôi</a></nav>
<p>278, Nguyễn Tri Phương, Diên Hồng, TP.HCM · trekkaholic.ad@gmail.com · 0900 888 999</p><small>© 2026 Trekkaholic Adventure.</small></div></footer>`;

const hd = $("#hd"), nav = $("#nav"), burger = $("#burger"), mw = $("#mw"), mb = $("#megaBtn");
const solid = () => hd.classList.toggle("solid", scrollY > 40 || "solid" in document.body.dataset);
solid(); addEventListener("scroll", solid, {passive:true});
const setMega = open => { mw.classList.toggle("open", open); mb.setAttribute("aria-expanded", String(open)); };
mb.onclick = () => setMega(!mw.classList.contains("open"));
document.addEventListener("click", event => { if (!mw.contains(event.target)) setMega(false); });
document.addEventListener("keydown", event => { if (event.key === "Escape") setMega(false); });
burger.onclick = () => burger.setAttribute("aria-expanded", String(nav.classList.toggle("open")));
nav.addEventListener("click", event => {
  if (event.target.closest("a")) {
    nav.classList.remove("open");
    setMega(false);
    burger.setAttribute("aria-expanded", "false");
  }
});
