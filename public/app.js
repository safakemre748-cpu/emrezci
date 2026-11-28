const root = document.querySelector("#products");
const money = n => new Intl.NumberFormat("tr-TR").format(n) + " TL";
async function load() {
  try {
    const res = await fetch("/api/products");
    const items = await res.json();
    document.querySelector("#count").textContent = `${items.length} ürün`;
    root.innerHTML = "";
    if (!items.length) { root.innerHTML = '<div class="empty">Henüz ilan eklenmedi. Yeni ürünler burada görünecek.</div>'; return; }
    items.forEach(p => {
      const card = document.createElement("article"); card.className = "product-card";
      const media = document.createElement("div"); media.className = "product-image";
      if (p.image) { const img = document.createElement("img"); img.src = p.image; img.alt = p.title; img.loading = "lazy"; media.append(img); }
      else media.textContent = "EMREZCİ";
      const body = document.createElement("div"); body.className = "product-body";
      const cat = document.createElement("div"); cat.className = "eyebrow"; cat.textContent = p.category;
      const title = document.createElement("h3"); title.textContent = p.title;
      const desc = document.createElement("p"); desc.textContent = p.description;
      const price = document.createElement("strong"); price.className = "price"; price.textContent = money(p.price);
      body.append(cat,title,desc,price); card.append(media,body); root.append(card);
    });
  } catch { root.innerHTML = '<div class="empty">Ürünler yüklenemedi.</div>'; }
}
load();