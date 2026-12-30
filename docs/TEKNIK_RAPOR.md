# Teknik rapor

## Motor seçimi

Geliştirme makinesi: Intel Iris Pro 5200, 8 GB RAM; Unity, Unreal, Godot, Blender ve Node kurulu değil. Unreal 5 veya Unity 6 projesi burada derlenip **test edilemezdi**. Three.js r188 + WebGL 2 seçildi: telefonda ve PC'de aynı kod, kurulum yok, her aşama gerçekten çalıştırılarak denendi. Bedeli: Nanite, Lumen, donanım ışın izleme ve DLSS kullanılamaz.

## Referans videodan alınanlar

Çelik raylı üç şerit, perde biçimli yeşil/mor aurora, camgöbeği mağara, gün batımında şelale, buz denizi, gayzer ve karanlık geçitten auroraya dönüş. Video depoya eklenmedi.

## Uygulanan teknikler

| Alan | Uygulanan |
|---|---|
| Işık | HDR, ACES, göğe bağlı ortam ışığı (IBL), PCF güneş gölgesi, en çok 6 nokta ışık, ışık huzmesi, SSAO |
| Malzeme | 16 katmanlı doku dizisi, üç düzlemli izdüşüm, normal/pürüzlülük, buzda paralaks ve yüzey altı ışık yaklaşımı, ıslaklık, ışıyan çatlak |
| Atmosfer | Yükseklik sisi, prosedürel bulut ve aurora, yağış, fırtına ve şimşek |
| Su | Dalga, Fresnel, gök yansıması, köpük, donmuş deniz, lav, bataklık, şelale |
| Son işlem | Bloom, radyal hareket bulanıklığı, renk ayarı, vinyet, ısı dalgası, lens damlası, gren, FXAA |
| Geometri | Parça akışı, iki kademeli LOD, instancing, havuzlama, SDF'den organik model, IK iskelet |
| Parçacık | GPU'da hesaplanan duman, kıvılcım, kıymık, su |

**Uygulanmayanlar:** ışın izleme, yol izleme, DLSS/FSR, Nanite/Lumen, gerçek akışkan ve kumaş benzetimi, hacimsel ışık yürütme, ekran uzayı yansıması, TAA. Kırılma parçaları parçacıktır; rijit cisim fiziği değildir.

## Adil parkur

Yönetmen her satırda ulaşılabilir şerit kümesini izler; küme boşalırsa satırı yeniden üretir. Üretim tohumludur (`?seed=4`). Oyun sahnesi ve bot aynı kuralları kullanır.

## Test sonuçları

| Test | Sonuç |
|---|---|
| `tests/sim.html`: 40 tohum × 6 km | 9.160 satır, ulaşılamayan 0, bot çarpması 0, düşme 0 |
| Tam hikâye, bot | 10.560 m, 12 bölüm, final açıldı, geçersiz konum 0 |
| Biyom başına bot koşusu | 12/12, çarpma 0 |
| Kaydırma, klavye, dirilme, kayıt | Çalışıyor |
| `tests/audio.html` | 56 ses, hata yok; tepe değerleri sınırlayıcı öncesi 0,03-1,56 |

Kare hızı (Iris Pro 5200, 450×800 görünüm, 75 Hz ekran, dinamik çözünürlük açık):

| Profil / biyom | FPS | %95 kare | İç çözünürlük |
|---|---|---|---|
| Orta / Aurora | 60 | 27 ms | 281×499 |
| Orta / Volkan | 59 | 27 ms | 353×627 |
| Orta / Katedral | 64 | 27 ms | 245×435 |
| Orta / Gökyüzü | 74 | 14 ms | 360×640 |
| Orta / Hollow | 75 | 14 ms | 353×627 |
| Yüksek / Aurora | 50 | 27 ms | 270×480 |

Bu kart 2013 modelidir; hız, iç çözünürlük düşürülerek tutuluyor.

## Bilinen sınırlar

- Gerçek telefonda denenmedi; dokunma, tarayıcıda benzetilen olaylarla sınandı.
- Sesler teknik olarak ölçüldü, kulakla dinlenip dengelenmedi. Seslendirme yok.
- Karakterler prosedüreldir; elle modellenmiş ya da taranmış varlık kalitesinde değildir, yüz animasyonu yoktur.
- Tek oynanabilir karakter var (Runa); çeşitlilik kıyafet rengiyle sağlanır.
- Zorluk botla doğrulandı, gerçek oyuncularla dengelenmedi.
