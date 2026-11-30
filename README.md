# Konya Anadolu İmam Hatip Lisesi — 360° Sanal Tur (2012 Arşivi)

Konya Anadolu İmam Hatip Lisesi'nin 2012 yılında Flash (SWF) tabanlı olarak hazırlanan 360 derece sanal turunun, günümüz masaüstü ve mobil tarayıcılarında eklentisiz çalışabilmesi amacıyla orijinal görsel kalitesi ve arayüz bileşenleri korunarak HTML5/WebGL formatına dönüştürülmüş dijital arşiv sürümüdür.

🌐 **Canlı Önizleme:** [https://muallimun.github.io/konya-ihl-sanaltur-2012/](https://muallimun.github.io/konya-ihl-sanaltur-2012/)

---

## Özellikler

- **20 Panoramik Sahne ve 50 Geçiş Noktası:** Okul bahçesi, bloklar, idari odalar, laboratuvarlar, konferans salonu, sınıf, mescit ve pansiyon bölümleri arasında kesintisiz geçiş.
- **Çoklu Çözünürlüklü (Multires) Küp Karoları:** 2.520 adet WebP karo sayesinde mobil ve masaüstü cihazlarda yüksek netlik ve düşük veri tüketimi.
- **Orijinal 2012 Arayüz Unsurları:** Animasyonlu geçiş ikonları (`spot0.png`), alt kontrol çubuğu, açılır küçük resim paneli ve fon müziği korunmuştur.
- **Doğrudan Sahne Bağlantısı:** URL sonuna sahne kodu eklenerek belirli bir bölüm doğrudan açılabilir (ör. `#sanaltur13` ile Mescit sahnesi).
- **Tamamen Statik Mimari:** Sunucu taraflı betik veya veritabanı gerektirmez; herhangi bir statik sunucuda veya GitHub Pages üzerinde barındırılabilir.

## Klavye Kısayolları

| Tuş | İşlev |
| :--- | :--- |
| **Yön Tuşları** | Sahne içinde gezinme |
| **`+` / `-`** veya **Fare Tekerleği** | Yakınlaşma / uzaklaşma |
| **`M`** | Sol bölüm listesini açma / kapatma |
| **`Esc`** | Açık bölüm listesini kapatma |

## Yerelde Çalıştırma

Tarayıcıların güvenlik (CORS) kuralları gereği `index.html` dosyasının yerel bir HTTP sunucusu üzerinden açılması gerekir:

```bash
python -m http.server 8080
```

Ardından tarayıcıda `http://127.0.0.1:8080` adresi açılır.

## Web Sitesine Gömme (Iframe)

Mevcut bir web sayfasının içine yerleştirmek için:

```html
<iframe
  src="[https://muallimun.github.io/konya-ihl-sanaltur-2012/](https://muallimun.github.io/konya-ihl-sanaltur-2012/)"
  width="100%"
  height="600"
  style="border:0; border-radius:10px;"
  allowfullscreen
  loading="lazy"
  title="Konya Anadolu İmam Hatip Lisesi 360° Sanal Tur">
</iframe>
```

## Teknik Altyapı ve Teşekkür

- **Görüntüleme Motoru:** [Pannellum 2.5.6](https://pannellum.org/) (MIT Lisansı)
- **Arşiv Kaynağı:** 2012 tarihli Kolor Panotour / krpano SWF sanal tur paketi

## Vefa ve Teşekkür

Bu 360° sanal tur çalışması, 2012 yılında dönemin Konya Anadolu İmam Hatip Lisesi Müdürü **Hüseyin Avni ERDEMİR**'in vizyonu ve öncülüğünde hayata geçirilmiştir. Okulun tarihî dokusunu ve hafızasını gelecek nesillere taşıyan bu kıymetli eserin ortaya çıkmasındaki değerli katkıları için **Hüseyin Avni ERDEMİR** hocamıza teşekkürlerimizi sunarız.
