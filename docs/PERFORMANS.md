# Performans raporu (sürüm 7)

**Ölçüm yeri:** geliştirme bilgisayarı, oyunun telefon yolu, "Düşük" profil, 375x812 dikey ekran. Aynı parkurda, her sahnede üç noktanın ortalaması.
Bu süreler telefonun süreleri değildir; yalnız önce/sonra farkı anlamlıdır.

## Oyunun yapısı

- Motor: Three.js (WebGL 2), tarayıcı oyunu. Android uygulaması aynı oyunu WebView içinde açar. Ayrı bir iOS uygulaması yoktur.
- Unity, Unreal, Burst, IL2CPP, Adaptive Performance ve benzeri araçlar bu projede geçerli değildir; karşılıkları oyunun kendi içinde yazıldı.
- Tek kamera, tek güneş gölgesi, telefonda tek geçişli görüntü işleme. Fizik motoru yoktur: vagon ray eğrisi üzerinde hesapla yürür.

## Bulunan sorunlar

1. Dekorlar (ağaç, kaya, ev, sütun, travers) kamera görmese de her karede çiziliyordu.
2. Uzaktaki dekorlar için ayrı, daha sade model yoktu.
3. Tek bir yaratık yaklaşık 14 bin üçgendi ve ekran dışındayken de çiziliyordu.
4. Her yeni sürüşte yaratık iskeletlerinin dokuları bellekte kalıyordu (sızıntı).
5. Ekran kartı süresinin yaklaşık %60'ı çözünürlükten bağımsızdı. Kalite ayarı bu yüzden kasmayı az etkiliyordu.

## Önce ve sonra

| Alan | Önce | Sonra | Fark |
|---|---|---|---|
| Üçgen (17 sahne ortalaması) | 104 bin | 51 bin | %50 az |
| Çizim çağrısı | 57 | 53 | %7 az |
| Ekran kartı süresi | 4,59 ms | 3,58 ms | %22 az |
| Bunun çözünürlükten bağımsız kısmı | 2,78 ms | 1,98 ms | %29 az |
| 12 başlatma sonrası doku sayısı | 56 | 14 | sızıntı kapandı |
| 15 dk oyunda JS belleği | ölçülmedi | 97-163 MB, artış eğilimi yok | |
| 15 dk oyunda oyun hesabı | ölçülmedi | ortalama 0,2 ms, en uzun 12 ms | |
| Telefonda ortalama FPS, 1% low, sıcaklık, açılış süresi | ölçülmedi | ölçülmedi | gerçek telefon gerekli |

| Sahne | Üçgen (bin) | Çizim | Ekran kartı (ms) |
|---|---|---|---|
| Zirveler | 97 → 39 | 56 → 50 | 4,1 → 3,1 |
| Buz mağarası | 95 → 47 | 61 → 50 | 4,56 → 3,53 |
| Şelale | 104 → 46 | 52 → 47 | 4,76 → 3,47 |
| Buz denizi | 99 → 42 | 50 → 43 | 5,13 → 3,8 |
| Gayzer | 93 → 60 | 55 → 50 | 3,98 → 3,73 |
| Geçit | 120 → 61 | 63 → 58 | 4,91 → 3,76 |
| Orman | 123 → 63 | 63 → 64 | 4,46 → 3,63 |
| Volkan | 109 → 55 | 55 → 52 | 4,9 → 3,92 |
| Araştırma tesisi | 74 → 36 | 58 → 55 | 3,7 → 2,83 |
| Maden | 86 → 40 | 59 → 48 | 3,94 → 3,05 |
| Köy | 91 → 50 | 67 → 63 | 4,3 → 3,55 |
| Katedral | 135 → 74 | 62 → 66 | 5,44 → 3,79 |
| Batık | 117 → 56 | 60 → 55 | 5,53 → 4,05 |
| Bataklık | 148 → 69 | 64 → 62 | 5,62 → 4,38 |
| Çöl | 105 → 49 | 59 → 56 | 4,67 → 3,48 |
| Gökyüzü | 83 → 40 | 42 → 39 | 4,03 → 3,38 |
| Hollow | 81 → 46 | 45 → 44 | 3,92 → 3,42 |

## Yapılanlar

- **Ekran dışı eleme:** her dekor ve parkur parçası kameranın görüş alanına göre denetlenir. Veri yalnız görünen küme değişince ekran kartına gider.
- **Duvar arkası eleme:** mağara, maden, tesis ve katedralde tünel kesitlerinden görüş açıklığı hesaplanır. Parkur anlık üretildiği için önceden hesaplanmış veri kullanılmaz. Bu parkurda katkısı küçüktür, ayrıca ölçülmedi.
- **Uzaklık eleme:** ekranda birkaç pikselden küçük kalan dekor çizilmez. Raylar, traversler ve ayaklar hiçbir zaman bu yolla elenmez.
- **Ayrıntı kademeleri:** yakın, orta, uzak (otomatik sadeleştirme) ve çizilmeyen. Geçişte titremeyi önleyen pay vardır. Yumuşak karışarak geçiş (dither) yoktur.
- **Gölge:** yalnız yakındaki dekor gölge verir.
- **Efektler:** canlı parçacık yoksa katman çizilmez; kar sayısı havanın yoğunluğuna uyar.
- **Yaratıklar:** ekran dışındayken çizilmez; yol yaratıkları telefonda daha seyrek örülür. Oyun mantıkları değişmedi.
- **Bellek:** geride kalan bölgelerin modelleri bırakılır; Android bellek uyarısında temizlik yapılır.
- **Isı:** Android 10 ve üstünde telefonun ısı uyarısı dinlenir, kalite kademeli iner ve soğuyunca geri çıkar.
- **Ayarlar:** dört kalite profiline ek olarak kare hızı seçimi (Otomatik, 30, 60).
- **Ölçüm:** hız testi son gerçek sürüşün FPS, 1% low, en uzun kare ve en çok takılan bölgelerini de yazar. Test sürümünde "Görünürlük ekranı" vardır.

## Doğrulama

- Eleme açık ve kapalıyken aynı kareler karşılaştırıldı: 17 sahnenin her birinde 12 nokta, en büyük fark piksellerin %0,001'i. Ayrıntı kademesi ve gölge bu karşılaştırmada eşitlendi.
- 15 dakikalık kesintisiz oyun hızlandırılmış olarak oynatıldı (54 bin kare); hata yok.

## Yapılmayanlar

- Gerçek telefonda ölçüm: elde cihaz yok. "Hız testi" sonucu ile tamamlanacak.
- iPhone: tarayıcı ısı bilgisini vermez, yalnız kare hızına göre uyum çalışır. Denenmedi.
- Dokuların ASTC/ETC2'ye çevrilmesi ve uzak bölge birleştirme (HLOD): kazancı ölçülmeden eklenmedi.

Geri dönüş noktası: `yedek-optimizasyon-oncesi` git etiketi.
