---
title: 'İbadet sırası (Liturji)'
description: 'PIANO LouvorJA Liturji ekranında ibadet sırasını hazırlayın: kategoriler, öğeler, saatler, notlar, yansıtma, planlı öğeler, içe aktarma ve kurtarma.'
nav_order: 15
platform: windows
reviewed_at: 2026-12-31
toc: true
translation_review: pending-native
---

# İbadet sırası (Liturji)

**Ayin** ekranı ibadet sırasını düzenler ve her bölümü zamanında çalıştırır. Her şey bilgisayara otomatik kaydedilir.

## İbadet sırası nasıl hazırlanır?

1. Sekmelerden günü veya özel ibadet için **Özel** seçin (**Yeni özel liturji** ile oluşturun).
2. İbadetin bölümlerini sırayla oluşturmak için **Kategori/ayırıcı ekle** düğmesine tıklayın.
3. Her bölümün içinde **Alt öğe ekle** kullanın.
4. Sıralamak için tutamaçtan sürükleyin.

Gün boşsa ve başka bir günde öğe varsa, **Liturjiyi kopyala** o programı kopyalar.

## Hangi öğeleri ekleyebilirim?

| Grup             | Türler                                                                             |
| ---------------- | ---------------------------------------------------------------------------------- |
| Temel            | **Kategori/ayırıcı**, **Müzik**, **Çalma listesi**, **Planlı öğeler**, **Notlar**  |
| Dahili medya     | **Ses**, **Video**, **Görseller**, **PDF**, **PPT sunumlar**, **Diğer**            |
| Bağlantılar      | **YouTube/Vimeo vb.**, **Sitler/ağlar**                                            |
| Dahili kaynaklar | **Fon Müziği**, **Zamanlayıcılar**, **Sebt Günü Okulu**, **Duyurular ve Sunumlar** |

**Müzik** öğesi eklerken veya düzenlerken, öğe penceresindeki **.slja içe aktar** düğmesi bir `.slja` dosyası içe aktarır. Masaüstü uygulamasında dosyaları ekrana sürükleyebilirsiniz.

## Saatler nasıl takip edilir?

- Her kategoride **Başlangıç saati** ve **Bitiş saati** olabilir.
- **Etkinlik özeti** panelinde **Gerçek başlangıç** ve **Planlanan bitiş** belirleyin; uygulama **Tahmini bitiş** bilgisini gösterir.
- Geri sayım için **Geri sayımı başlat** ve **Geri sayımı durdur** kullanın.

## Notlar nereye yazılır?

- Öğede: **Notlar ve ayrıntılar** alanı.
- Gün için: yan paneldeki **Günün genel notları**, ekip içindir.

## Nasıl çalıştırılır ve yansıtılır?

1. Öğenin düğmelerini kullanın. Müzikte: **Sözlü**, **Playback**, **Sessiz** ve **Sözler**.
2. Video, görsel, PDF veya siteleri ek ekranlarda göstermek için öğenin düğmesine tıklayın; kontrol penceresi yansıtmadan açılırsa oradaki turuncu ok düğmesine tıklayın. Sunumlar doğrudan yansıtılarak açılır; başka bir sunum programı seçiliyse o programda açılır. Harici bir video oynatıcı seçiliyse bilgisayardaki videolar, kontrol penceresi olmadan o oynatıcıda açılır.
3. Tamamlanan öğenin (genellikle açılır açılmaz) açma düğmeleri devre dışı kalır. Yeniden kullanmak için **Beklemede işaretle** seçeneğini kullanın.

İbadetten önce ekranları, sesi ve dosyaları deneyin. Çevrimiçi video ve siteler, indirilmiş videolar dışında internet gerektirir.

## Planlı öğeler nasıl kullanılır?

1. **Planlı öğeler** penceresini açın ve **Yeni rotasyon** kullanın.
2. Her tarihin içeriğini girin veya **Üç aylığı yapıştır** kullanın. **«Tadın ve Görün» (üç aylığı indir)** Provai e Vede videolarını indirir (internet gerekir).
3. Liturjiye **Planlı öğeler** türünde öğe ekleyin: tarihin içeriği otomatik seçilir.

## Nasıl içe ve dışa aktarılır?

- **Ayini dışa aktar** haftayı (günler, ek liturjiler ve notlar) bir `.json` dosyasına kaydeder. Bilgisayardaki medya dosyaları dahil edilmez.
- **Ayini içe aktar** bu `.json` dosyasını açar. Öğe varsa **Değiştir** veya **Ekle** seçin.
- **.ja içe aktar** eski LouvorJA liturjisini (`.ja` dosyası) getirir. Yinelenen öğelerde **Günleri değiştir** veya **Korumak ve yenilerini ekle** seçin.
- **Planlı öğeleri içe aktar** eski LouvorJA planlı öğe XML dosyalarını okur: önce kategoriler, sonra öğeler.

## Ekranda nasıl yer açılır?

Yan panel (özet, saatler ve notlar) başlangıçta gizlidir. Yandaki ok düğmesini kullanın: **Özeti ve notları göster** paneli açar, **Özeti ve notları gizle** kapatır. Uygulama seçiminizi hatırlar.

## Bir şeyler ters giderse?

- **Liturji boş** ekranı: seçili günü kontrol edin ve önce bir **Kategori/ayırıcı** ekleyin.
- İbadet sırasında değişikliği önlemek için **Düzenleme ve silmeyi kilitle** kullanın; **Düzenleme ve silme kilidini aç** kilidi açar.
- Öğe silme ve **Liturjiyi temizle** onay ister ve geri alınamaz. Büyük değişikliklerden önce bir kopya dışa aktarın.
- Dosya bulunamadı (başka bilgisayardan gelen liturji): öğeyi düzenleyip dosyayı yeniden seçin.
