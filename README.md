# SongSnip

**Türkçe** | [English](README.en.md)

Bilgisayardaki Spotify uygulaması için bir [Spicetify](https://spicetify.app) eklentisi. Şarkıların sadece istediğin bölümünü dinlersin ve arka planı değiştirirsin.

**[Canlı demo](https://aloosh-code.github.io/songsnip/demo/)**: sahte bir oynatıcıyla tarayıcıda dene, Spotify gerekmez.

> **Denendiği sürümler:** Windows 11, Spotify 1.3.14, Spicetify 2.46.7.

## Özellikler

- **Kesit:** Beyaz işareti sürükleyerek ya da süre yazarak başlangıç ve bitiş seç. O şarkı her çaldığında kesit uygulanır.
- **Atlanacak yerler:** Kesitin içinde duymak istemediğin yerleri seç, örneğin uzun bir konuşma. İlerleme çubuğunda kırmızı görünür.
- **Kesit bitince:** Sonraki şarkıya geç ya da başa dönüp tekrar çal.
- **Arka plan:** Düz renk, çalan şarkının kapağı ya da kendi resmin. Koyuluk ve bulanıklık ayarlanır.
- **Noel teması:** Karlı bir orman, profil fotoğrafına şapka ve alt çubuğa ışıklar. Işıklar şarkı ilerledikçe yanar, kestiğin ve atladığın yerlerde sönük kalır. Seçim yapmazsan sadece aralık ayında açılır.
- **Önizleme:** Kesitin başını ve son 3 saniyesini kaydetmeden dinle.
- **İki dil:** Türkçe ve İngilizce. Spotify'ın dilini izler, istersen menüden seçersin.
- **Yedek:** Kesitlerini bir dosyaya kaydet, başka bir bilgisayarda geri yükle.
- **Yerel:** Kesitler ve ayarlar bilgisayarında kalır.

## Kurulum

### Marketplace'ten

Spotify'da Spicetify **Marketplace**'i aç, **SongSnip** ara ve **Install** düğmesine bas.

### Elle

1. [Spicetify'ı kur](https://spicetify.app/docs/getting-started).
2. `dist/songsnip.js` dosyasını `%APPDATA%\spicetify\Extensions` klasörüne kopyala.
3. Şu komutları çalıştır:

```powershell
spicetify config extensions songsnip.js
spicetify backup apply
```

Kaldırmak için `spicetify config extensions songsnip.js-` ve `spicetify apply` yeterli. `spicetify restore` Spotify'ı ilk hâline döndürür.

Spicetify, Spotify uygulamasını değiştirir. Spotify'ın kullanım kuralları buna izin vermeyebilir, kullanmak senin sorumluluğunda.

### Kesit'ten geçiş

Bu eklentinin eski adı Kesit. Önce `spicetify config extensions kesit.js-` ile eskisini kapat, sonra SongSnip'i kur. İkisi birlikte açık kalmasın. Kayıtlı kesitlerin ve eski yedeklerin çalışmaya devam eder.

## Nasıl çalışıyor

| Dosya | Görevi |
|---|---|
| `src/segment.js` | Konuma bakıp "sar", "geç", "geri dön" ya da "bekle" kararını verir |
| `src/store.js` | Kesitleri ve ayarları saklar, kesitleri yedekler, bozuk veriyi ayıklar |
| `src/background.js` | Ayarlardan arka plan CSS'i üretir |
| `src/christmas.js` | Noel teması |
| `src/scene.js` | Noel temasının orman resmini çizer |
| `src/marker.js` | Kesiti ve atlanacak yerleri Spotify'ın ilerleme çubuğunda gösterir |
| `src/i18n.js` | Türkçe ve İngilizce metinler |
| `src/ui.js` | Menü |
| `src/main.js` | Parçaları Spicetify'a bağlar |

Kesme kararı Spotify'dan bağımsız bir durum makinesidir, bu yüzden Spotify açmadan test edilir. Çözdüğü bazı durumlar:

- **Elle sarma:** Kesitin dışına ya da atlanacak bir yere kendin sararsan eklenti karışmaz. Konum, geçen süreden çok ilerlediyse bunun elle sarma olduğunu anlar.
- **Önceki düğmesi:** Şarkının ortasında basınca şarkı en baştan değil kesitten başlar. Arka arkaya iki kez basınca önceki şarkıya geçer. Eklenti bunu konumun ilk saniyeye dönmesinden anlar, bu yüzden elle ilk saniyeye sarmak da kesite götürür.
- **Eski konum:** Şarkı değişince ilk bildirim önceki şarkının konumunu taşıyabilir. Bu bildirim yanlış sarmaya yol açmaz.
- **Tek şarkı tekrarı:** Spicetify bu durumda "şarkı değişti" olayı göndermez. Eklenti konumun sondan başa dönmesine bakar.
- **Kaybolan düğme:** Spotify alt çubuğu yeniden oluşturunca eklenti düğmesi silinebilir. Eklenti düğmeyi izler ve geri koyar.

## Geliştirme

Node.js 20 veya üstü yeterli, başka paket gerekmez.

```powershell
npm test
npm run build
```

`demo/index.html` sayfası eklentiyi sahte bir oynatıcıyla açar, Spotify gerekmez.

## Lisans

[MIT](LICENSE). Bu proje Spotify ile bağlantılı değildir.
