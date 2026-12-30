# FROSTLINE: The Hollow Run

Tarayıcıda çalışan, dikey (9:16) öncelikli, birinci şahıs hız treni / korku-macera oyunu. Ön koltuktasın; tek çelik ray 12 biyomun içinden tırmanır, düşer, yatar ve takla atar. Three.js (WebGL 2) üzerine özel gölgelendiriciler, prosedürel modeller ve sentezlenen sesle yazıldı. Derleme adımı yok.

| Aurora | Buz mağarası | Şelale | The Hollow |
|---|---|---|---|
| ![Aurora](docs/img/aurora.jpg) | ![Mağara](docs/img/magara.jpg) | ![Şelale](docs/img/selale.jpg) | ![Kovalama](docs/img/kovalama.jpg) |

| Volkan | Tesis | Katedral | Hollow Diyarı |
|---|---|---|---|
| ![Volkan](docs/img/volkan.jpg) | ![Tesis](docs/img/tesis.jpg) | ![Katedral](docs/img/katedral.jpg) | ![Hollow](docs/img/hollow.jpg) |

**[Tarayıcıda oyna](https://hejanburo.github.io/Frostline/)** (telefon ve bilgisayar)

## Çalıştırma

ES modülleri `file://` üzerinden açılmaz; klasörde basit bir sunucu yeterli:

```
python -m http.server 8080
```

Sonra `http://localhost:8080` adresini açın. Windows'ta `oyna.bat` ikisini birden yapar (Python gerekir).

## Kontroller

| Eylem | Dokunma | Klavye | Kumanda |
|---|---|---|---|
| Yana yat (engel yanda) | Yana kaydır | ← → / A D | D-pad / sol çubuk |
| Eğil (alçak geçit) | Aşağı kaydır | ↓ / S | B |
| Işıkla kır (nişanlı engel) | Dokun | ↑ / W / Boşluk | A / RT |
| Feneri parlat (The Hollow'u uzaklaştır) | Düğme | F / E | X |
| Duraklat | Düğme | Esc / P | Start |

## İçerik

- 12 biyom (17 sahne), kesintisiz tek ray. İlk biyom altı sahnelidir: aurora, buz mağarası, şelale, buz denizi, gayzer, karanlık geçit.
- Tepe, düşüş, yatık viraj ve namlu taklası; tren tepede yavaşlar, dipte hızlanır.
- **Seyir** modu: engelsiz, yaratıksız, 12 biyomda sonsuz yolculuk.
- Bölgelere özel engeller. Altın halka tehlikeyi, camgöbeği nişan ışıkla kırılabilen engeli gösterir.
- **60 yaratık, her bölgede beş kendine özgü tür**: takipçi, tazı, sürüngen, uçan ve dev (örneğin Volkan: Lav Golemi, Kül Tazısı, Magma Akrebi, Kor İblisi, Magma Solucanı). Adların tam listesi `src/game/lore.js`, bedenleri `src/gen/bestiary.js` içindedir; ayrı iş parçacığında, yalnız gereken bölgeler için yontulur.
- Bölgenin takipçisi uzaktan izler, rayın yanında koşar; ilk çarpmada kovalar, kovalarken ikinci çarpmada yakalar. Yakalanınca saldırganın türüne ve bölgeye göre değişen kısa bir sinematik sahne oynar; dokununca geçilir.
- **Her bölgenin kendi parçası**: 12 özgün melodi. Bölge değişirken yeni parça, eskisi bitmeden altından girer (5 sn geçiş). Notalar `tools/compose.js`, dosyalar `assets/music`.
- Hikâye (12 bölüm; son bölgeden sonra ray kesilmeden başa döner, yakalanınca yeniden binen baştan başlar), sonsuz hat, biyom seçimi, 156 görev (bölge başına 13), 6 güç, yükseltmeler, TR/EN.
- Para birimleri: **Kor Kırığı** (turuncu taş) ve **Kadim Anahtar**. İkisi de sürüşte toplanır. Gerçek parayla paketler `src/core/store.js` içindedir; yalnız Google Play sürümünde satışa açılır, web'de satış yoktur. Play Console'daki ürün kimlikleri: `kor_1000`, `kor_3500`, `kor_9000`, `anahtar_3`, `anahtar_10`, `anahtar_25`.
- Ayarlar > **Serbest keşif** tüm biyomları kilitsiz açar.

## Yapı

```
src/core    matematik, girdi, kayıt
src/world   yol omurgası, biyom tablosu, 40 m'lik parça akışı
src/gen     prosedürel modelleme, SDF yontucu, iskelet, yaratıklar
src/render  render hattı, gölgelendiriciler, su / hava / parçacık
src/game    yönetmen, oyuncu, engeller, yaratıklar, ana döngü, hikâye
src/audio   ses sentezi, bölge parçaları ve geçişleri
tools       parçaların notaları ve üreticisi (oyun yüklemez)
src/ui      menüler ve HUD
android     Android uygulaması: WebView kabuğu, AdMob, Play Billing
tests       geçilebilirlik benzetimi, tam oyun botu, ses ve kare hızı testleri
```

Ayrıntılar: [Teknik rapor](docs/TEKNIK_RAPOR.md) · [Üçüncü taraf lisansları](LICENSES.md)
