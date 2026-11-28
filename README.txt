EMREZCI - YEREL BASLANGIC PROJESI

1) Node.js LTS kurulu olmali.
2) Bu klasoru bilgisayarina cikart.
3) Klasorun icinde CMD ac.
4) .env.example dosyasinin kopyasini olustur ve adini .env yap.
5) .env icindeki ADMIN_PASSWORD ve SESSION_SECRET degerlerini kendin belirle.
6) CMD'de:
   npm install
   npm start
7) Tarayicida http://localhost:3000 adresini ac.
8) Yonetici paneli: http://localhost:3000/admin.html

NOTLAR:
- Bu surum yerel gelistirme prototipidir.
- Gercek kart odemesi/IBAN tahsilati bagli degildir.
- Canli yayina almadan once HTTPS, guvenli session/cookie ayarlari,
  CSRF korumasi, hiz siniri, guvenli veritabani/yedekleme ve odeme
  kurulusunun resmi entegrasyonu gerekir.
- Gercek odeme hesabi ve odeme kurulusu icin veli/yasal temsilci
  destegi ve ilgili kurulusun yas/uygunluk sartlari kontrol edilmelidir.
- Oyun hesaplarinin satisi ilgili oyun platformlarinin kurallarina
  aykiri olabilir; urun eklemeden once platform sartlarini kontrol et.
