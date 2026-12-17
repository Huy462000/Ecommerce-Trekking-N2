const tabs = $("#tabs");
Object.keys(LEVELS).forEach((key, index) => {
  const button = document.createElement("button");
  button.textContent = key;
  button.setAttribute("role", "tab");
  button.setAttribute("aria-selected", String(index === 0));
  button.onclick = () => showLevel(key);
  tabs.append(button);
});

function showLevel(key) {
  [...tabs.children].forEach(button => button.setAttribute("aria-selected", String(button.textContent === key)));
  $("#levelDesc").textContent = LEVELS[key].desc;
  $("#chips").innerHTML = LEVELS[key].list.map(name => `<span>${name}</span>`).join("");
}
showLevel("Nature Walking");

$("#car").innerHTML = TOURS.map(tour => `
  <article class="card">
    <img src="${LEVELS[tour.lv].img}" alt="Minh họa tour ${tour.name}" loading="lazy">
    <div><small>${tour.days} · ${tour.lv}</small><h3>${tour.name}</h3><p>${tour.txt}</p>
    <strong>${vnd(tour.price)}</strong><a class="btn" href="tour.html?t=${slug(tour.name)}">Xem chi tiết</a></div>
  </article>`).join("");
const step = () => $("#car").clientWidth * .8;
$("#prev").onclick = () => $("#car").scrollBy({left:-step(), behavior:"smooth"});
$("#next").onclick = () => $("#car").scrollBy({left:step(), behavior:"smooth"});

$("#tourSel").innerHTML = [...new Set(Object.values(LEVELS).flatMap(level => level.list))].map(name => `<option>${name}</option>`).join("");
const requestedTour = new URLSearchParams(location.search).get("tour");
if (requestedTour) $("#tourSel").value = requestedTour;
document.addEventListener("click", event => {
  const target = event.target.closest("[data-tour]");
  if (target) $("#tourSel").value = target.dataset.tour;
});
$("#form").addEventListener("submit", event => {
  event.preventDefault();
  const form = event.target;
  const valid = form.elements.name.value.trim() && /^[0-9 +]{9,14}$/.test(form.elements.phone.value.trim());
  form.querySelectorAll("input").forEach(input => input.classList.add("touched"));
  $("#msg").textContent = valid ? "Đã nhận yêu cầu. Chúng tôi sẽ liên hệ sớm. (Demo: chưa gửi về server)" : "Vui lòng nhập họ tên và số điện thoại hợp lệ.";
  if (valid) form.reset();
});
