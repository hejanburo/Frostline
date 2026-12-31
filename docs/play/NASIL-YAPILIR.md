# Frostline'ı telefona ve Google Play'e koyma

## Şimdi: telefonda dene
1. Android telefonda şu adresi aç: https://github.com/hejanburo/Frostline/releases/download/android-test/Frostline-test.apk
2. İnen dosyaya dokun. Telefon "bilinmeyen kaynak" izni sorarsa yalnız bu kurulum için aç.
3. "Frostline Test" adıyla kurulur. Reklamların üstünde "Test Ad" yazar; tıklamak serbesttir.
4. Satın alma bu sürümde çalışmaz: Google yalnız Play'den kurulan uygulamada satışa izin verir.

## Sonra: AdMob kimlikleri (admob.google.com)
1. Uygulamalar > Uygulama ekle > Android > "Mağazada yayında mı?" sorusuna **Hayır** > ad: Frostline.
2. Reklam birimi ekle > **Ödüllü**. Ad: Devam et.
3. Reklam birimi ekle > **Geçiş reklamı**. Ad: Sürüş sonu.
4. Üç kimliği sohbete yapıştır: uygulama kimliği (`~` işaretli) ve iki birim kimliği (`/` işaretli). Bunlar gizli değildir.
5. Kendi yayınlanmış oyunundaki gerçek reklamlara tıklama; AdMob hesabı kapatabilir.

## En son: Google Play Console
- Geliştirici hesabı ücretlidir ve kimlik doğrulaması ister; bunu yalnız sen yapabilirsin.
- Ürün kimlikleri birebir şöyle olmalı: `kor_1000`, `kor_3500`, `kor_9000`, `anahtar_3`, `anahtar_10`, `anahtar_25`. Fiyatlarını orada sen yazarsın.
- `gizlilik.html` taslaktır: geliştirici adı, tarih ve iletişim e-postası doldurulup yayınlanmalı.
- Uygulama kimliği `com.hejanburo.frostline`. İlk yüklemeden sonra değiştirilemez.
