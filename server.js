require("dotenv").config();
const express = require("express");
const session = require("express-session");
const fs = require("fs");
const path = require("path");

const app = express();
const DATA = path.join(__dirname, "products.json");
const PORT = process.env.PORT || 3000;

if (!process.env.ADMIN_PASSWORD || !process.env.SESSION_SECRET) {
  console.error("Once .env.example dosyasini .env olarak kopyalayip degerleri doldur.");
  process.exit(1);
}

app.use(express.json({ limit: "100kb" }));
app.use(session({
  name: "emrezci.sid",
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "strict", secure: false, maxAge: 2 * 60 * 60 * 1000 }
}));
app.use(express.static(path.join(__dirname, "public")));

function readProducts() {
  try { return JSON.parse(fs.readFileSync(DATA, "utf8")); }
  catch { return []; }
}
function writeProducts(items) {
  fs.writeFileSync(DATA, JSON.stringify(items, null, 2), "utf8");
}
function adminOnly(req, res, next) {
  if (req.session && req.session.admin) return next();
  return res.status(401).json({ error: "Yonetici girisi gerekli." });
}

app.get("/api/products", (req, res) => res.json(readProducts()));
app.post("/api/login", (req, res) => {
  const password = String(req.body.password || "");
  if (password !== process.env.ADMIN_PASSWORD) return res.status(401).json({ error: "Sifre hatali." });
  req.session.admin = true;
  res.json({ ok: true });
});
app.post("/api/logout", adminOnly, (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});
app.post("/api/products", adminOnly, (req, res) => {
  const { title, category, price, description, image } = req.body || {};
  if (![title, category, description].every(v => typeof v === "string" && v.trim()) ||
      !Number.isFinite(Number(price)) || Number(price) <= 0) {
    return res.status(400).json({ error: "Baslik, kategori, aciklama ve gecerli fiyat gerekli." });
  }
  const items = readProducts();
  const product = {
    id: Date.now().toString(36),
    title: title.trim().slice(0, 80),
    category: category.trim().slice(0, 40),
    price: Number(price),
    description: description.trim().slice(0, 1000),
    image: typeof image === "string" ? image.trim().slice(0, 500) : "",
    createdAt: new Date().toISOString()
  };
  items.unshift(product);
  writeProducts(items);
  res.status(201).json(product);
});
app.delete("/api/products/:id", adminOnly, (req, res) => {
  const items = readProducts();
  const next = items.filter(p => p.id !== req.params.id);
  if (next.length === items.length) return res.status(404).json({ error: "Urun bulunamadi." });
  writeProducts(next);
  res.json({ ok: true });
});

app.listen(PORT, () => console.log(`EMREZCI hazir: http://localhost:${PORT}`));