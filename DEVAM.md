# Kaldığımız yer

Bilgisayar yeniden başlayınca yerel dosyalar silinebiliyor. Kalıcı kopya bu depodur. Devam etmek için depoyu klonla, bu dosyayı oku.

- Kullanıcı Türkçe konuşur; yanıtlar sade ve teknik terimsiz olmalı.
- Site: https://hejanburo.github.io/Frostline/ (`main` dalından kendiliğinden yayınlanır)
- Deneme APK'sı: https://github.com/hejanburo/Frostline/releases/download/android-test/Frostline-test.apk (her gönderimde Actions üretir)
- `app-ads.txt` ayrı depoda: https://github.com/hejanburo/hejanburo.github.io

## Durum (31 Aralık 2026, sürüm 10)

Biten son işler: başarım iyileştirmesi (v7, `docs/PERFORMANS.md`), yavaş kalkış ve fren (v8), Kor Şöleni (v9), tanıtım sürüşü (v10).

Bekleyenler:
1. Telefonda hız testi sonucu (Ayarlar > Hız testi > Başlat > Kopyala) ve hâlâ takılma olup olmadığı. Gerçek telefonda ölçüm henüz yok.
2. AdMob'dan üç kimlik: uygulama, ödüllü reklam, geçiş reklamı. Şu an test reklamları kullanılıyor.
3. Google Play Console hesabı (kullanıcı açacak) ve orada altı ürün; kimlikleri README'de.
4. Gizlilik sayfası (taslak: `docs/play/gizlilik.html`; mağaza simgesi ve yükleme rehberi de `docs/play` içinde): geliştirici adı, tarih, iletişim e-postası ve yayın onayı.
5. Gerçek kimliklerle yayın sürümü ve Play'e yükleme.

## Çalışma notları

- Yerel sunucu: `python tools/dev.py . <geçici klasör>`, sonra http://localhost:8102
- Adres seçenekleri: `?phone&q=low&bot&dev`
- Her sürümde `src/core/perf.js` içindeki `VER` artırılır. `versionCode` Actions çalışma numarasıdır.
- `android/app/debug.keystore` değişmemeli; değişirse yeni APK eskisinin üstüne kurulmaz.
- Dosyalar CRLF satır sonu kullanır.
- Oyuncunun kaydı tarayıcıdadır; localhost'ta test etmeden önce yedekle, sonra geri koy.
- Optimizasyon öncesi yedek: `yedek-optimizasyon-oncesi` etiketi.
