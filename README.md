# FROSTLINE: The Hollow Run

Tarayıcıda çalışan, dikey (9:16) öncelikli 3B sonsuz koşu / korku-macera oyunu. Three.js (WebGL 2) üzerine özel gölgelendiriciler, prosedürel modeller ve sentezlenen sesle yazıldı. Derleme adımı yok.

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
| Şerit değiştir | Yana kaydır | ← → / A D | D-pad / sol çubuk |
| Zıpla | Yukarı kaydır | ↑ / W / Boşluk | A |
| Kay | Aşağı kaydır | ↓ / S | B |
| Fener parlat | Çift dokun ya da düğme | F / E | X |
| Duraklat | Düğme | Esc / P | Start |

## İçerik

- 12 biyom (17 sahne), tek kesintisiz parkur. İlk biyom altı sahnelidir: aurora, buz mağarası, şelale, buz denizi (kızak), gayzer, karanlık geçit.
- 61 engel ve yaratık türü. Altın halka yaklaşan tehlikeyi gösterir.
- The Hollow: uzaktan izler, yandan koşar, hata yapınca kovalar, ikinci hatada yakalar.
- Hikâye (12 bölüm ve final), sonsuz koşu, biyom seçimi, 36 görev, 6 güç, yükseltmeler, 5 kıyafet, TR/EN.
- Ayarlar > **Serbest keşif** tüm biyomları kilitsiz açar.

## Yapı

```
src/core    matematik, girdi, kayıt
src/world   yol omurgası, biyom tablosu, 40 m'lik parça akışı
src/gen     prosedürel modelleme, SDF yontucu, iskelet, karakterler
src/render  render hattı, gölgelendiriciler, su / hava / parçacık
src/game    yönetmen, oyuncu, engeller, yaratıklar, ana döngü, hikâye
src/audio   ses sentezi ve uyarlanabilir müzik
src/ui      menüler ve HUD
tests       geçilebilirlik benzetimi, tam oyun botu, ses ve kare hızı testleri
```

Ayrıntılar: [Teknik rapor](docs/TEKNIK_RAPOR.md) · [Üçüncü taraf lisansları](LICENSES.md)
