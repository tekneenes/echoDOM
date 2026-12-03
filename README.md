# EchoDOM.js

**Tek satır kod ile herhangi bir web sitesini konuşan, erişilebilir bir web sitesine dönüştüren sıfır bağımlılıklı JavaScript kütüphanesi.**

EchoDOM, harici bir ses kaydına, sunucuya veya ücretli API'ye ihtiyaç duymadan ziyaretçinin kendi cihazındaki yerleşik ses motorunu (**Web Speech API**) kullanır. Özellikle görme engelli, okuma güçlüğü çeken ve yaşlı kullanıcılar düşünülerek **ekran odaklı (viewport-first)** tasarlanmıştır.

---

## Hızlı Başlangıç

HTML sayfanıza yalnızca şu satırı ekleyin:

```html
<script src="echodom.min.js" defer></script>
```

NPM üzerinden kurulum (TypeScript `echodom.d.ts` tipleri dahildir):

```bash
npm install echodom
```

---

## Öne Çıkan Özellikler

- **Ekran Odaklı Akıllı Okuma (`playVisible`):** Tüm siteyi baştan sona körü körüne okumak yerine yalnızca o an ekranda görünen öğeleri okur.
- **Kaydırdıkça Devam Etme:** Sayfa aşağı kaydırıldıkça daha önce okunmuş öğeleri atlar, yalnızca ekrana yeni giren öğeleri otomatik olarak seslendirir.
- **Pasif Başlangıç & Aktivasyon Kapısı:** Normal ziyaretçileri rahatsız etmemek için pasif başlar; `Alt + R`, ardışık `2x Tab`, `🔊 Dinle` veya `data-echodom-toggle` ile aktifleşir.
- **İki Aşamalı Erişilebilir Form Rehberi (`Tab`):** Aktif modda formlarda ilk `Tab` alanın etiketini okur (*"E-posta Adresi"*), bir sonraki `Tab` kutunun içine odaklanıp 48 dilde nasıl doldurulacağını söyler (*"E-posta Adresi kutusuna yazabilirsiniz"*). Şifre, açılır liste (`select`), onay kutusu (`checkbox`) ve radyo butonlarının durumlarını sesli bildirir.
- **48 Dilde Tam Arayüz, Tür Anonsu & Telaffuz Düzeltici:** Türkçe, İngilizce, Almanca, Fransızca, İspanyolca, İtalyanca, Portekizce, Rusça, Arapça, Felemenkçe, Japonca, Korece, Çince, Hintçe ve daha fazlası dahil 48 dilde tüm arayüz metinlerini, *"Başlık / Bağlantı / Düğme"* ön eklerini, matematik sembollerini (`=`, `<`, `>`, `<=`, `>=`, `%`, `°C`, `₺`, `€`, `$` vb.) ve kısaltmaları doğal dile çevirir.
- **URL ve E-posta Koruması:** Linklerin içindeki `?id=5&lang=tr` gibi parametreleri matematiksel sembol sanıp bozmaz; temiz alan adı ve e-posta okunuşu sağlar.
- **Sekme Kapatma & Arka Plan Koruması:** Sayfa kapatıldığında (`pagehide` / `beforeunload`) "hayalet ses" kalmasını önler; başka sekmeye geçildiğinde (`visibilitychange`) otomatik duraklatır.
- **Tarayıcı Çevirisi & Satır İçi Dil Geçişi:** Tarayıcı çevirisiyle `<html lang="...">` değiştiğinde dili, sesi ve sözlüğü otomatik günceller. `<p lang="en">` gibi blokları kendi dilinde okur.
- **Dinamik İçerik Takibi (`MutationObserver`) & Shadow DOM İzolasyonu:** Sonradan yüklenen içerikleri otomatik algılar; sitenin CSS'i ile asla çakışmaz.

---

## Aktivasyon Kapısı (Normal Kullanıcıyı Koruma)

EchoDOM, normal (görme engelli olmayan) ziyaretçilerin yanlışlıkla bir tuşa basıp sesli okumayı tetiklememesi için **pasif modda** başlar:
- **`Alt + R`**, **ardışık 2 kez `Tab`** veya köşedeki **`🔊 Dinle`** / özel **`data-echodom-toggle`** butonuna basıldığında aktifleşir.
- Aktifleştiğinde widget üzerinde **"Esc: Kapat"** ipucu görünür; **`Esc`** veya **`⏹`** ile kapatıldığında tekrar pasif moda döner ve tercih `localStorage` üzerinden hatırlanır.

---

## Klavye Kısayolları

Yazı alanları (`<input>`, `<textarea>`, `select`, `contenteditable`) içindeyken kısayollar otomatik olarak devre dışı kalır.

| Tuş | İşlev |
| :--- | :--- |
| **`Alt + R`** | EchoDOM'u her zaman açar / kapatır |
| **`Tab` (2 kez)** | Klavye kullanıcısını algılayıp EchoDOM'u aktif eder |
| **`R`** *(aktifken)* | Ekranda görünen öğeleri en baştan okur (tekrar basılırsa mevcut ekranı en üstten yeniden okur) |
| **`P`** *(aktifken)* | Okumayı duraklatır / devam ettirir |
| **`Esc`** *(aktifken)* | Okumayı durdurur ve pasif moda döner |
| **`N`** | Sonraki öğeye geçer |
| **`B`** | Önceki öğeye döner |
| **`H`** / **`Shift + H`** | Sonraki / Önceki başlığa (`h1–h6`) atlar |
| **`+`** / **`-`** | Okuma hızını artırır / azaltır ve yeni hızı sesli bildirir |
| **`V`** | Mevcut dildeki ses motorları arasında geçiş yapar |

---

## HTML Nitelikleri (Sıfır JS ile Kontrol)

### 1. Öğe Hariç Tutma (`data-echodom-ignore`)
Okunmasını istemediğiniz tek bir öğeye veya kapsayıcıya ekleyin:

```html
<p data-echodom-ignore>Bu paragraf sesli okunmayacaktır.</p>
```

### 2. Özel Okuma Butonu (`data-echodom-read`)
JavaScript yazmadan sayfanın istediğiniz yerine özel dinleme butonları ekleyin:

```html
<button data-echodom-read="#makale">Sadece Makaleyi Dinle</button>
<button data-echodom-read="this">Bu Butonun Metnini Oku</button>
```

### 3. Sayfa İçi Özel Aç/Kapat Butonu (`data-echodom-toggle`)
Köşedeki yüzen çubuğu gizleyip (`data-auto-widget="false"`) kendi sitenizin tasarımına uygun bir butonu EchoDOM'a bağlayabilirsiniz:

```html
<button data-echodom-toggle>🔊 Sesli Dinle</button>
```

### 4. Widget Konumunu Kaydırma (`data-offset-x`, `data-offset-y`)
Canlı destek veya sepet ikonlarıyla çakışmaması için köşe boşluklarını ayarlayabilirsiniz:

```html
<script src="echodom.js" data-position="bottom-right" data-offset-x="20px" data-offset-y="80px" defer></script>
```

---

## `<script>` Üzerinden Yapılandırma (`data-*`)

```html
<script
  src="echodom.js"
  data-lang="tr-TR"
  data-rate="1.1"
  data-position="bottom-right"
  data-theme="auto"
  data-auto-start="true"
  data-hover-to-read="true"
  data-focus-to-read="true"
  data-announce-types="true"
  defer>
</script>
```

| Öznitelik | Varsayılan | Açıklama |
| :--- | :--- | :--- |
| `data-lang` | `<html lang>` / `navigator.language` | Varsayılan okuma ve arayüz dili |
| `data-rate` | `1.0` | Okuma hızı (`0.5` – `2.0`) |
| `data-pitch` | `1.0` | Ses tonu (`0.5` – `2.0`) |
| `data-position` | `bottom-right` | Widget konumu (`bottom-right`, `bottom-left`, `top-right`, `top-left`) |
| `data-theme` | `auto` | Tema (`auto`, `light`, `dark`) |
| `data-auto-widget` | `true` | `false` yapılırsa yüzen çubuk gizlenir (headless mod) |
| `data-auto-start` | `true` | İlk tıklamada ekrandakini otomatik okumaya başlar |
| `data-hover-to-read` | `true` | Fare ile üzerine gelince okuma |
| `data-focus-to-read` | `true` | `Tab` ile odaklanınca okuma |
| `data-hover-delay` | `300` | Hover okuma gecikmesi (ms) |
| `data-auto-observe` | `true` | Dinamik DOM değişikliklerini otomatik tarama |
| `data-smart-pronunciation` | `true` | 48 dilli sembol/kısaltma telaffuz düzeltici |
| `data-announce-types` | `true` | *"Başlık:"*, *"Bağlantı:"*, *"Düğme:"* ön eklerini okur |
| `data-auto-scroll` | `true` | Okunan öğeye otomatik kaydırma |
| `data-highlight` | `true` | Okunan öğeyi görsel olarak vurgular |
| `data-keyboard-shortcuts` | `true` | Klavye kısayollarını aktif eder |
| `data-selector` | `h1..h6, p, li, ...` | Okunacak özel CSS seçicisi |
| `data-ignore` | `nav, script, ...` | Hariç tutulacak CSS seçicisi |
| `data-voice` | `null` | Tercih edilen ses adı |
| `data-manual` | `false` | `true` ise otomatik başlamaz, `EchoDOM.init()` bekler |

---

## JavaScript API (`window.EchoDOM`)

### Kurulum ve Tarama
- `EchoDOM.init(config?)` — Kütüphaneyi manuel başlatır.
- `EchoDOM.scan(rootElement?)` — Sayfayı veya belirli bir kapsayıcıyı yeniden tarar.
- `EchoDOM.configure(config)` — Çalışma anında ayarları günceller.
- `EchoDOM.setModes(modes)` / `EchoDOM.getModes()` — Modları toplu veya seçici olarak sınırlar (`'all'`, `'none'`, `false`, `['viewport', 'forms']`, `{ hover: false }`) veya `<script data-modes="viewport,forms">`.
- `EchoDOM.destroy()` — Widget'ı, stilleri ve tüm olay dinleyicilerini DOM'dan kaldırır.

### Oynatma Kontrolleri
- `EchoDOM.playVisible()` — Ekranda görünen öğeleri en baştan okur.
- `EchoDOM.play(startIndex?)` — Belirtilen indeksten (veya baştan) okumayı başlatır.
- `EchoDOM.pause()` / `EchoDOM.resume()` — Duraklatır / devam ettirir.
- `EchoDOM.stop()` — Okumayı durdurur ve vurguyu temizler.
- `EchoDOM.next()` / `EchoDOM.prev()` — Sonraki / önceki öğeye geçer.
- `EchoDOM.nextHeading()` / `EchoDOM.prevHeading()` — Sonraki / önceki başlığa atlar.
- `EchoDOM.speak(textOrElement, options?)` — Özel bir metni veya DOM elemanını tek seferlik okur (`options.onEnd`, `options.scroll`).
- `EchoDOM.speakItem(index)` — Taranmış listedeki belirli indeksteki öğeyi okur.

### Ses, Metin Büyütme ve Telaffuz Ayarları
- `EchoDOM.setRate(rate, announce?)` — Hızı `0.5–2.0` arasında ayarlar.
- `EchoDOM.setPitch(pitch)` — Ses tonunu `0.5–2.0` arasında ayarlar.
- `EchoDOM.setTextScale(scale)` — Sayfa yazı boyutunu `1.0–1.5` arasında ölçekler (`A+ / A-` widget düğmeleri ve `zoom` modu).
- `EchoDOM.setVoice(nameOrLang)` — İsme veya dil koduna göre ses seçer.
- `EchoDOM.nextVoice()` — Mevcut dildeki sesler arasında geçiş yapar.
- `EchoDOM.getVoices(langFilter?)` — Cihazdaki sesleri listeler.
- `EchoDOM.setPronunciations(customMap)` — Özel telaffuz sözlüğü ekler (ör. `{ "API": "ey pi ay" }`).

### Durum ve Olaylar (Events)
- `EchoDOM.getState()` — Anlık durumu (`supported`, `unlocked`, `viewportMode`, `speaking`, `paused`, `activeIndex`, `totalItems`, `rate`, `pitch`, `lang`, `selectedVoice`, `characterShortcuts`, `textScale`) döndürür.
- `EchoDOM.on(event, callback)` / `EchoDOM.off(event, callback)`
  - Olaylar: `'unlocked'`, `'start'`, `'pause'`, `'resume'`, `'stop'`, `'end'`, `'viewportDone'`, `'change'`, `'scanned'`, `'voiceChanged'`, `'langChanged'`, `'zoomChanged'`, `'audit'`, `'error'`.

```js
EchoDOM.on('change', (data) => {
  console.log(`Okunan (${data.index + 1}/${data.total}):`, data.text);
});

EchoDOM.setPronunciations({
  'EchoDOM': 'Eko Dom',
  'JS': 'Cava Skript'
});
```

---

## Hazır Entegrasyonlar (`integrations/`)

- **Chrome Eklentisi (Manifest V3) — `integrations/chrome-extension/`:** EchoDOM eklenmemiş herhangi bir web sitesinde varsayılan erişilebilirlik katmanı olarak otomatik çalışır. Chrome'da `chrome://extensions` → **Geliştirici Modu** → **Paketsiz öğe yükle** ile doğrudan yüklenebilir; sayfada zaten EchoDOM varsa çakışma yaşamamak için kendini duraklatır.
- **WordPress Eklentisi — `integrations/echodom-wp.php`:** Tek dosyalık eklenti olarak `wp-content/plugins/` içine veya `.zip` ile yüklenebilir; site dilini otomatik algılar ve `echodom.min.js@v1.8.0` dosyasını `defer` ile yükler.
- **React / Next.js Bileşeni — `integrations/EchoDOM.tsx`:** `npm install github:tekneenes/echoDOM#v1.8.0` sonrası `<EchoDOMProvider lang="tr" />` bileşeni ile App Router (`'use client'`) ve React uygulamalarında yaşam döngüsünü (`init` / `configure` / `destroy`) yönetir.

---

## English Summary

**EchoDOM.js** is a zero-dependency, viewport-aware text-to-speech accessibility library powered by the browser's native **Web Speech API**.

- **One-line setup:** `<script src="echodom.min.js" defer></script>` or `npm install echodom`
- **ES Module & CommonJS:** `import EchoDOM, { playVisible, speak } from 'echodom'`
- **Safe for sighted users:** Starts in passive mode; activates via `Alt + R`, `2x Tab`, the floating **Listen** button, or `[data-echodom-toggle]`.
- **48-language support (`tr`, `en`, `de`, `fr`, `es`, `it`, `pt`, `ru`, `ar`, `nl`, `ja`, `ko`, `zh`, `hi`, `bn`, `ur`, `fa`, `he`, `id`, `ms`, `vi`, `th`, `pl`, `uk`, `cs`, `sk`, `hu`, `ro`, `bg`, `el`, `sv`, `no`, `da`, `fi`, `hr`, `sr`, `sl`, `lt`, `lv`, `et`, `ca`, `gl`, `eu`, `af`, `sw`, `ta`, `te`, `az`):** UI labels, element/table-column/form announcements, and smart symbol/abbreviation normalization with URL & email protection.
- **Mobile ready:** Touch devices disable fake `mouseover` triggers, use `44x44px+` touch targets with `safe-area-inset` padding, and hide desktop shortcut hints.

---

## Lisans / License

**CC BY 4.0 (Creative Commons Attribution 4.0 International)** — Ticari veya ticari olmayan tüm projelerde ücretsiz kullanılabilir; sitenin görünür bir yerinde (ör. alt bilgi/footer veya erişilebilirlik sayfasında) atıf verilmesi gereklidir:

```html
Powered by <a href="https://github.com/tekneenes/echoDOM">EchoDOM.js</a>
```
