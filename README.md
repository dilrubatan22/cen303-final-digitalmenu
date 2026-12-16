# KaloriMenü

- **Canlı site:** https://dilrubatan22.github.io/cen303-final-digitalmenu/
- **GitHub deposu:** https://github.com/dilrubatan22/cen303-final-digitalmenu

CEN303 Web Mobil Programlama dersi final projesi. Çerçeve veya kütüphane kullanılmadan HTML, CSS ve JavaScript ile yazıldı.

## Sitenin amacı

Restoranda bir yemeğin içinde ne olduğunu ya da kaç kalori olduğunu çoğu zaman bilemiyoruz. KaloriMenü, her yemeği malzemesi, gramı ve kalorisiyle gösteren bir dijital menüdür. Kullanıcı istemediği malzemeyi çıkarabilir veya kalori sınırına göre kendi tabağını oluşturabilir. Diyet ve spor yapanlar, alerjisi olanlar, vegan ve vejetaryenler için filtreler bulunur.

## Sayfalar

| Sayfa | Açıklama |
|---|---|
| `index.html` | Malzemeleri çıkarılıp denenebilen lazanya tabağı, fotoğraflı kategoriler ve Fit Tabak tanıtımı |
| `menu.html` | 53 yemeklik ana menü: arama, filtre, sıralama, favoriler ve yemek ayrıntısı |
| `fit-tabak.html` | 25 diyet yemeği, aynı arama ve filtrelerle |
| `tabagini-tasarla.html` | Kalori sınırı, ana malzeme ve ekleme seçimi, gramaj ayarı |
| `iletisim.html` | Doğrulamalı iletişim formu ve sık sorulanlar |

## Gereksinimler nerede karşılandı?

| Gereksinim | Yer |
|---|---|
| En az 3 sayfa | 5 sayfa: `index.html`, `menu.html`, `fit-tabak.html`, `tabagini-tasarla.html`, `iletisim.html` |
| Ortak gezinme menüsü | `index.html`, 33. satır (tüm sayfalarda aynı) |
| Anlamsal etiketler | `header`, `nav`, `main`, `section`, `article`, `footer`: örneğin `index.html`, 46. satır; `index.html`, 57. satır |
| Meta viewport | `index.html`, 5. satır |
| Doğrulama nitelikleri olan form | `iletisim.html`, 55. satır (`required`, `type="email"`, `minlength`) |
| Görsellerde alt metni | Kategori görselleri: `js/home.js`, 56. satır. Metinler `data.json` içinde. Logo, yanında site adı yazdığı için boş `alt` alır. |
| Tek harici stil dosyası | `css/style.css` |
| CSS değişkenleri | `css/style.css`, 9. satır |
| Flexbox | `css/style.css`, 89. satır; `css/style.css`, 221. satır |
| CSS Grid | `css/style.css`, 873. satır; `css/style.css`, 1010. satır |
| Medya sorguları | Tablet: `css/style.css`, 1466. satır; masaüstü: `css/style.css`, 1542. satır. Telefon temel görünümdür. |
| Mobilde açılıp kapanan menü | `css/style.css`, 305. satır; `js/common.js`, 64. satır |
| Geçiş ve animasyon | `css/style.css`, 694. satır; `css/style.css`, 310. satır |
| `:hover` ve `:focus` | `css/style.css`, 448. satır; `css/style.css`, 537. satır; `css/style.css`, 172. satır |
| Harici JavaScript, satır içi olay yok | `js/` klasörü |
| En az 3 farklı olay | `click`: `js/common.js`, 56. satır; `input`: `js/menu.js`, 266. satır; `submit`: `js/contact.js`, 82. satır. Ayrıca `change`, `keydown`, `blur`, `reset`. |
| `createElement` ile dinamik öğe | `js/common.js`, 38. satır; `js/menu.js`, 115. satır |
| Arama ve filtreleme | `js/menu.js`, 45. satır |
| `classList` ile görünüm değiştirme | Karanlık mod: `js/common.js`, 57. satır; menü: `js/common.js`, 69. satır |
| `fetch` ve `async/await` | `js/nutrition.js`, 5. satır |
| Yükleniyor ve hata durumu | `js/nutrition.js`, 14. satır |
| `localStorage` | `js/common.js`, 3. satır (tema, favoriler, alerjenler, tasarlanan tabak, form taslağı) |
| Gönderimde doğrulama (`preventDefault`) | `js/contact.js`, 83. satır |
| Alan yanında hata mesajı | `js/contact.js`, 32. satır |
| Başarılı gönderimde geri bildirim | `js/contact.js`, 59. satır |
| Güvenli kodlama | `js/common.js`, 40. satır. Kullanıcı girdisi `textContent` ile yazılır, `innerHTML` hiç kullanılmaz. API anahtarı yoktur. |

## Kullanılan veri

Harici bir API kullanılmadı. Veriler projedeki `data.json` dosyasından `fetch` ile okunur. Dosyada malzemelerin 100 gramdaki kalori, protein, karbonhidrat ve yağ değerleri, alerjenleri ve yemeklerin gramajları vardır. Yemek toplamları bu değerlerden JavaScript ile hesaplanır. Değerler yaklaşıktır, tıbbi öneri yerine geçmez.

Yazı tipi: Archivo (Google Fonts).

Fotoğraflar Wikimedia Commons'tan alındı (CC BY ve CC0). Fotoğrafçılar ve lisanslar `iletisim.html` sayfasındaki "Fotoğraflar kime ait?" bölümünde listelenir.

## Yerelde çalıştırma

`fetch`, dosya doğrudan açıldığında `data.json` dosyasını okuyamaz. Klasörü VS Code ile açıp `index.html` üzerinde **Open with Live Server** seçeneğini kullanın.

## Ekran görüntüleri

| Sayfa | Masaüstü | Telefon |
|---|---|---|
| Ana sayfa | <img src="img/ekran-goruntuleri/index-masaustu.png" alt="Ana sayfa, masaüstü görünümü" width="520"> | <img src="img/ekran-goruntuleri/index-telefon.png" alt="Ana sayfa, telefon görünümü" width="180"> |
| Menü | <img src="img/ekran-goruntuleri/menu-masaustu.png" alt="Menü, masaüstü görünümü" width="520"> | <img src="img/ekran-goruntuleri/menu-telefon.png" alt="Menü, telefon görünümü" width="180"> |
| Fit Tabak | <img src="img/ekran-goruntuleri/fit-tabak-masaustu.png" alt="Fit Tabak, masaüstü görünümü" width="520"> | <img src="img/ekran-goruntuleri/fit-tabak-telefon.png" alt="Fit Tabak, telefon görünümü" width="180"> |
| Tabağını Tasarla | <img src="img/ekran-goruntuleri/tabagini-tasarla-masaustu.png" alt="Tabağını Tasarla, masaüstü görünümü" width="520"> | <img src="img/ekran-goruntuleri/tabagini-tasarla-telefon.png" alt="Tabağını Tasarla, telefon görünümü" width="180"> |
| İletişim | <img src="img/ekran-goruntuleri/iletisim-masaustu.png" alt="İletişim, masaüstü görünümü" width="520"> | <img src="img/ekran-goruntuleri/iletisim-telefon.png" alt="İletişim, telefon görünümü" width="180"> |

## Yapay zekâ kullanımı beyanı

Proje fikri, menü içeriği, örnek lazanya tarifi, Fit Tabak kalorileri ve özelliklerin tanımı bana aittir. Uygulama aşamasında Claude Code (Anthropic) kullanıldı:

- HTML, CSS ve JavaScript kodları, logo ve sayfa tasarımı Claude Code ile hazırlandı. Fotoğraflar Claude Code ile seçildi.
- `data.json` içindeki 100 gramlık besin değerleri ve örnek lazanya dışındaki gramajlar Claude Code tarafından yaklaşık olarak hazırlandı.
- Sayfaların tarayıcı testleri, ekran görüntüleri ve bu README Claude Code ile hazırlandı.

Hazır şablon kullanılmadı.
