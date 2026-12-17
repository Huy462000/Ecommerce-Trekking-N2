const PAGE = document.body.dataset.page;
const query = key => new URLSearchParams(location.search).get(key);
if (PAGE === "tour") tourPage();
if (PAGE === "news") newsPage();

function tourPage() {
  const id = query("t"), box = $("#pg");
  let tour = TOURS.find(item => slug(item.name) === id);
  if (!tour) {
    const level = Object.keys(LEVELS).find(key => LEVELS[key].list.some(name => slug(name) === id));
    if (level) tour = {name:LEVELS[level].list.find(name => slug(name) === id), lv:level, days:level === "Trekking" ? "3N2D" : "2N1D", price:0, txt:LEVELS[level].desc};
  }
  if (!tour) {
    box.innerHTML = '<h2>Không tìm thấy tour</h2><a class="btn" href="index.html#tours">Xem tất cả tour</a>';
    return;
  }
  document.title = tour.name + " – Trekkaholic Adventure";
  $("#phero").innerHTML = `<img src="${LEVELS[tour.lv].img}" alt=""><div class="wrap"><small>${tour.lv} · ${tour.days}</small><h1>${tour.name}</h1></div>`;
  const related = LEVELS[tour.lv].list.filter(name => name !== tour.name).map(name => `<a href="tour.html?t=${slug(name)}">${name}</a>`).join("");
  box.innerHTML = `<div class="tour-grid"><div><p class="lead">${tour.txt}</p>
    <h2>Điểm nổi bật</h2><ul class="ticks">${(HL[tour.name] || HL.default).map(highlight => `<li>${highlight}</li>`).join("")}</ul>
    <h2>Lịch trình tham khảo</h2><ol class="it">${(ITIN[tour.days] || ITIN["2N1D"]).map((day, index) => `<li><b>Ngày ${index + 1}</b> ${day}</li>`).join("")}</ol>
    <h2>Tour cùng cấp độ</h2><div class="chips links">${related}</div></div>
    <aside class="book"><strong>${tour.price ? vnd(tour.price) : "Liên hệ báo giá"}</strong><span>mỗi khách · ${tour.days}</span>
    <ul><li>Cấp độ: ${tour.lv}</li><li>Tối đa 25 khách</li><li>Hỗ trợ guide 1:3 hoặc 1:5</li></ul>
    <a class="btn" href="index.html?tour=${encodeURIComponent(tour.name)}#contact">Đặt tour</a></aside></div>`;
}

function newsPage() {
  const post = POSTS.find(item => item.id === query("p"));
  const box = $("#pg"), images = Object.values(LEVELS).map(level => level.img);
  if (post) {
    document.title = post.title + " – Trekkaholic Adventure";
    $("#ph").textContent = post.title;
    box.innerHTML = `<article class="art"><small>${post.tag} · ${post.date}</small>${post.body.map(paragraph => `<p>${paragraph}</p>`).join("")}<a class="btn" href="news.html">Tất cả bài viết</a></article>`;
    return;
  }
  box.innerHTML = `<div class="posts">${POSTS.map((item, index) => `<a class="post" href="news.html?p=${item.id}"><img src="${images[index % 3]}" alt="" loading="lazy"><div><small>${item.tag} · ${item.date}</small><h3>${item.title}</h3><p>${item.excerpt}</p></div></a>`).join("")}</div>`;
}
