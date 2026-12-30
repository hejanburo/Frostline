# Teknik rapor

## Motor seçimi

Geliştirme makinesi: Intel Iris Pro 5200, 8 GB RAM; Unity, Unreal, Godot, Blender ve Node kurulu değil. Unreal 5 veya Unity 6 projesi burada derlenip **test edilemezdi**. Three.js r188 + WebGL 2 seçildi: telefonda ve PC'de aynı kod, kurulum yok, her aşama gerçekten çalıştırılarak denendi. Bedeli: Nanite, Lumen, donanım ışın izleme ve DLSS kullanılamaz.

## Referans videodan alınanlar

Ön koltuk kamerası, tek çelik ray (iki parlak ray, koyu omurga, A ayaklar), dik tepe ve düşüşler, yatık virajlar, perde biçimli yeşil/mor aurora, camgöbeği mağara, gün batımında şelale, buz denizi, gayzer ve karanlık geçitten auroraya dönüş. Video depoya eklenmedi.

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

## Ray

`src/world/path.js` zemin çizgisini ve tepe profilini ayrı üretir; arazi zemine, ray profile oturur. Viraj yatışı eğrilikten hesaplanır, taklalar yalnız açık alanda ve yeterli yükseklikte eklenir. Tünel ağızlarında ray zemine iner. Hız, yüksekliğe bağlı basit bir enerji yaklaşımıdır; tam fizik benzetimi değildir.

## Adil parkur

Yönetmen her satırda ulaşılabilir konum kümesini izler; küme boşalırsa satırı yeniden üretir. Kör tepe arkasına ve takla içine engel konmaz. Üretim tohumludur (`?seed=4`). Oyun ve bot aynı kuralları kullanır.

## Test sonuçları

| Test | Sonuç |
|---|---|
| `tests/sim.html`: 40 tohum × 6 km | 3.387 satır; ulaşılamayan 0, kör tepe arkasında 0, takla içinde 0, bot çarpması 0 |
| Aynı testte ray | En yüksek 27,8 m, en dik 50°, 296 takla, hız 10-33 m/sn, zemine girme 0 |
| Tam hikâye, bot | 2 tohum, ikisi de 10.560 m ve final; çarpma 0 |
| Biyom başına bot koşusu | 12/12, çarpma 0 |
| Kaydırma, dokunma, klavye, yakalanma, dirilme, Seyir modu | Çalışıyor |
| `tests/audio.html` | 58 ses, hata yok; tepe değerleri sınırlayıcı öncesi 0,03-1,75 |
| Bellek | Art arda 8 sürüşte geometri sayısı sabit |

Kare hızı (Iris Pro 5200, 390×844 görünüm, 3× piksel yoğunluğu benzetimi, 75 Hz ekran, Düşük = telefon profili):

| Biyom | FPS | %95 kare | İç çözünürlük |
|---|---|---|---|
| Hollow | 75 | 13 ms | 367×794 |
| Katedral (en ağır) | 56 | 27 ms | 367×794 |

Gerçek telefonda ölçüm yapılmadı; değerler masaüstü tarayıcıda telefon koşulları taklit edilerek alındı.

## Görüntü bozulmaları ve kararlılık

| Sorun | Neden | Çözüm |
|---|---|---|
| Tırtıklı, noktalı kenarlar | Düşük profilde kenar yumuşatma yoktu, 2,3× büyütülüyordu | MSAA 2× + FXAA iç çözünürlükte, ayrı Catmull-Rom büyütme |
| Raylarda renkli benek | Cilalı çelik, çatlak ışıması dalına giriyordu | Dal çelik için kapatıldı |
| Uzakta kopuk ray ve ayaklar | 1 pikselden ince geometri | Köşe gölgelendiricide en az piksel kalınlığı |
| Kırmızı/mavi çift kenar | Renk sapması efekti | Kaldırıldı |
| Olası siyah/titrek piksel | Ters kenarlı `smoothstep`, NaN | Güvenli sürüm, NaN temizliği |
| Sürüşte takılma | Çözünürlük değişince tüm tamponların yeniden kurulması, tek karede parça ve model üretimi | Sabit tampon + alt görüş alanı, dilimli kurulum, önceden üretim |
| Oyundan atma | Bellek tepe noktası, bağlam kaybı | Sıralı doku çözme, 256² doku, R11G11B10F tampon, bağlam kaybında otomatik devam, çökme sonrası hafif profil |

`tests/harness.js` `hitch()`: 10,5 km hikâyede 4 ms'yi aşan güncelleme 45'ten 10'a, en uzunu 14,9'dan 8,9 ms'ye indi.

## Bilinen sınırlar

- Gerçek telefonda denenmedi; dokunma, tarayıcıda benzetilen olaylarla sınandı.
- Sesler teknik olarak ölçüldü, kulakla dinlenip dengelenmedi. Seslendirme yok.
- Yaratıklar prosedüreldir; elle modellenmiş ya da taranmış varlık kalitesinde değildir, yüz animasyonu yoktur.
- Hızlı yatış ve taklalar hareket tutması yapabilir; Ayarlar'daki sarsıntı seçeneği yalnız titreşimi azaltır.
- Zorluk botla doğrulandı, gerçek oyuncularla dengelenmedi.
