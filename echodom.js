/// <reference path="./echodom.d.ts" />
/**
 * EchoDOM.js — Zero-Dependency Web Accessibility & Text-to-Speech Library
 *
 * WCAG 2.2 AA & TS EN 301 549 Aligned Auxiliary Speech Engine:
 * - Starts in Passive Mode (WCAG 1.4.2 Audio Control: zero auto-play or screen-reader clash).
 * - Activates via Alt+R, floating Listen button, or [data-echodom-toggle].
 * - User-controllable single-key shortcuts toggle in widget & API (WCAG 2.1.4 Character Key Shortcuts).
 * - Non-blocking Escape key (WCAG 2.1.2: never traps host modals/dialogs).
 * - Reads visible viewport items (R) including leaf text <div>s, <nav> links, forms & tables.
 * - Full 10-language UI, form/table guidance, and symbol/URL normalizer (tr, en, de, fr, es, it, pt, ru, ar, nl).
 *
 * @version 1.8.0
 * @license CC-BY-4.0 (https://creativecommons.org/licenses/by/4.0/)
 */
(function (global) {
  'use strict';

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }

  if (global.EchoDOM && global.EchoDOM.__loaded) {
    return;
  }

  const STORAGE_KEY = 'echodom_prefs_v1';
  const HIGHLIGHT_CLASS = 'echodom-active-element';
  const STYLE_ID = 'echodom-page-styles';
  const WIDGET_ID = 'echodom-widget-root';
  const SKIP_LINK_ID = 'echodom-skip-link';

  const DEFAULT_CONFIG = {
    lang: document.documentElement.lang || navigator.language || 'tr-TR',
    rate: 1.0,
    pitch: 1.0,
    volume: 1.0,
    autoWidget: true,
    position: 'bottom-right',
    offsetX: '16px',
    offsetY: '16px',
    theme: 'auto',
    autoActive: false,
    autoStartOnFirstClick: false,
    activateOnDoubleTab: false, // Ekran okuyucularla (NVDA/VoiceOver) çift ses çakışmasını önlemek için varsayılan false
    pauseOnTabHide: true,
    viewportReading: true,
    hoverToRead: true,
    focusToRead: true,
    formGuidance: true,
    hoverDelay: 300,
    autoObserve: true,
    announceTypes: true,
    autoScroll: true,
    highlight: true,
    keyboardShortcuts: true,
    characterShortcuts: true, // WCAG 2.1.4: Tek harfli kısayollar kullanıcı tarafından kapatılabilir
    autoSkipLink: true,       // WCAG 2.4.1: Sayfada yoksa otomatik "Ana içeriğe geç" bağlantısı ekler
    liveAnnouncements: true,  // WCAG 4.1.3: Dinamik [role="alert"], [role="status"], [aria-live] mesajlarını okur
    textZoom: true,           // Az görenler için A+ / A- yazı büyütme kontrolü
    textScale: 1.0,           // Başlangıç yazı ölçeği (1.0 - 1.5)
    autoAudit: false,         // true ise sayfa yüklendiğinde konsola WCAG denetim raporu yazar
    smartPronunciation: true,
    modes: null, // 'all' | 'none' | false | string[] | { hover?: boolean, ... }
    pronunciations: null,
    selector: 'h1, h2, h3, h4, h5, h6, p, li, blockquote, figcaption, td, th, dt, dd, summary, [role="alert"], [role="status"]',
    interactiveSelector: 'a, button, [role="button"], input:not([type="hidden"]), textarea, select',
    ignoreSelector: 'script, style, noscript, svg, pre, code, [aria-hidden="true"], [data-echodom-ignore]',
    includeLeafDivs: true, // Doğrudan metin içeren yaprak <div> (fiyat, uyarı vb.) öğelerini de okur
    root: null,
    voiceName: null,
  };

  // 10 Dilde Tam Arayüz, Tür Anonsu ve Form Rehberliği
  const I18N = {
    tr: {
      listen: 'Dinle', reread: 'Baştan Oku (R)', pause: 'Duraklat (P)', resume: 'Devam Et (P)',
      stop: 'Kapat (Esc)', closeHint: 'Esc: Kapat', prev: 'Önceki (B)', next: 'Sonraki (N)',
      activated: 'Sesli okuma aktif. Ekrandakini okumak için R tuşuna, form ve linkler için Tab tuşuna basın.',
      unsupported: 'Tarayıcınız sesli okumayı desteklemiyor.', open: 'Sesli Okumayı Başlat', speedFeedback: 'Hız',
      typeHeading: 'Başlık', typeLink: 'Bağlantı', typeButton: 'Düğme', typeImage: 'Görsel', typeQuote: 'Alıntı',
      formField: 'Alan', typePrompt: 'kutusuna yazabilirsiniz', passwordPrompt: 'şifre kutusuna yazabilirsiniz',
      selectPrompt: 'açılır liste, ok tuşlarıyla seçebilirsiniz', checkboxLabel: 'onay kutusu', radioLabel: 'seçenek kutusu',
      checked: 'işaretli', unchecked: 'işaretli değil', currentValue: 'mevcut değer', charsEntered: 'karakter girildi',
      shortcutsToggle: 'Tek harf kısayolları Aç/Kapat (WCAG 2.1.4)',
      skipToMain: 'Ana içeriğe geç',
      zoomIn: 'Yazıyı Büyüt (A+)',
      zoomOut: 'Yazıyı Küçült / Sıfırla (A-)',
    },
    en: {
      listen: 'Listen', reread: 'Re-read (R)', pause: 'Pause (P)', resume: 'Resume (P)',
      stop: 'Close (Esc)', closeHint: 'Esc: Close', prev: 'Previous (B)', next: 'Next (N)',
      activated: 'Read aloud active. Press R to read the screen, or Tab to navigate links and forms.',
      unsupported: 'Your browser does not support speech synthesis.', open: 'Start Read Aloud', speedFeedback: 'Speed',
      typeHeading: 'Heading', typeLink: 'Link', typeButton: 'Button', typeImage: 'Image', typeQuote: 'Quote',
      formField: 'Field', typePrompt: 'text box, you can type now', passwordPrompt: 'password box, you can type now',
      selectPrompt: 'dropdown list, use arrow keys to choose', checkboxLabel: 'checkbox', radioLabel: 'radio button',
      checked: 'checked', unchecked: 'not checked', currentValue: 'current value', charsEntered: 'characters entered',
      shortcutsToggle: 'Toggle single-key shortcuts (WCAG 2.1.4)',
      skipToMain: 'Skip to main content',
      zoomIn: 'Increase text size (A+)',
      zoomOut: 'Decrease / Reset text size (A-)',
    },
    de: {
      listen: 'Anhören', reread: 'Neu lesen (R)', pause: 'Pause (P)', resume: 'Weiter (P)',
      stop: 'Schließen (Esc)', closeHint: 'Esc: Schließen', prev: 'Zurück (B)', next: 'Weiter (N)',
      activated: 'Vorlesen aktiv. Drücken Sie R zum Lesen oder Tab für Formulare.',
      unsupported: 'Sprachausgabe wird nicht unterstützt.', open: 'Vorlesen starten', speedFeedback: 'Tempo',
      typeHeading: 'Überschrift', typeLink: 'Link', typeButton: 'Schaltfläche', typeImage: 'Bild', typeQuote: 'Zitat',
      formField: 'Feld', typePrompt: 'Textfeld, jetzt eingeben', passwordPrompt: 'Passwortfeld, jetzt eingeben',
      selectPrompt: 'Auswahlliste, mit Pfeiltasten wählen', checkboxLabel: 'Kontrollkästchen', radioLabel: 'Optionsfeld',
      checked: 'aktiviert', unchecked: 'nicht aktiviert', currentValue: 'aktueller Wert', charsEntered: 'Zeichen eingegeben',
      shortcutsToggle: 'Einzeltasten-Kurzbefehle ein/aus (WCAG 2.1.4)',
      skipToMain: 'Zum Hauptinhalt springen',
    },
    fr: {
      listen: 'Écouter', reread: 'Relire (R)', pause: 'Pause (P)', resume: 'Reprendre (P)',
      stop: 'Fermer (Esc)', closeHint: 'Esc : Fermer', prev: 'Précédent (B)', next: 'Suivant (N)',
      activated: 'Lecture vocale activée. Appuyez sur R pour lire ou Tab pour les formulaires.',
      unsupported: 'Synthèse vocale non prise en charge.', open: 'Démarrer la lecture', speedFeedback: 'Vitesse',
      typeHeading: 'Titre', typeLink: 'Lien', typeButton: 'Bouton', typeImage: 'Image', typeQuote: 'Citation',
      formField: 'Champ', typePrompt: 'zone de texte, vous pouvez écrire', passwordPrompt: 'mot de passe, vous pouvez écrire',
      selectPrompt: 'liste déroulante, utilisez les flèches', checkboxLabel: 'case à cocher', radioLabel: 'bouton radio',
      checked: 'coché', unchecked: 'non coché', currentValue: 'valeur actuelle', charsEntered: 'caractères saisis',
      skipToMain: 'Aller au contenu principal',
    },
    es: {
      listen: 'Escuchar', reread: 'Releer (R)', pause: 'Pausa (P)', resume: 'Reanudar (P)',
      stop: 'Cerrar (Esc)', closeHint: 'Esc: Cerrar', prev: 'Anterior (B)', next: 'Siguiente (N)',
      activated: 'Lectura activada. Pulse R para leer o Tab para formularios.',
      unsupported: 'Síntesis de voz no compatible.', open: 'Iniciar lectura', speedFeedback: 'Velocidad',
      typeHeading: 'Encabezado', typeLink: 'Enlace', typeButton: 'Botón', typeImage: 'Imagen', typeQuote: 'Cita',
      formField: 'Campo', typePrompt: 'cuadro de texto, puede escribir ahora', passwordPrompt: 'contraseña, puede escribir ahora',
      selectPrompt: 'lista desplegable, use las flechas', checkboxLabel: 'casilla', radioLabel: 'opción',
      checked: 'marcado', unchecked: 'no marcado', currentValue: 'valor actual', charsEntered: 'caracteres ingresados',
      skipToMain: 'Saltar al contenido principal',
    },
    it: {
      listen: 'Ascolta', reread: 'Rileggi (R)', pause: 'Pausa (P)', resume: 'Riprendi (P)',
      stop: 'Chiudi (Esc)', closeHint: 'Esc: Chiudi', prev: 'Precedente (B)', next: 'Successivo (N)',
      activated: 'Lettura vocale attiva. Premi R per leggere o Tab per i moduli.',
      unsupported: 'Sintesi vocale non supportata.', open: 'Avvia lettura', speedFeedback: 'Velocità',
      typeHeading: 'Intestazione', typeLink: 'Collegamento', typeButton: 'Pulsante', typeImage: 'Immagine', typeQuote: 'Citazione',
      formField: 'Campo', typePrompt: 'casella di testo, puoi scrivere', passwordPrompt: 'password, puoi scrivere',
      selectPrompt: 'menu a tendina, usa le frecce', checkboxLabel: 'casella di controllo', radioLabel: 'pulsante di opzione',
      checked: 'selezionato', unchecked: 'non selezionato', currentValue: 'valore attuale', charsEntered: 'caratteri inseriti',
      skipToMain: 'Salta al contenuto principale',
    },
    pt: {
      listen: 'Ouvir', reread: 'Reler (R)', pause: 'Pausar (P)', resume: 'Retomar (P)',
      stop: 'Fechar (Esc)', closeHint: 'Esc: Fechar', prev: 'Anterior (B)', next: 'Próximo (N)',
      activated: 'Leitura em voz alta ativa. Pressione R para ler ou Tab para formulários.',
      unsupported: 'Síntese de voz não suportada.', open: 'Iniciar leitura', speedFeedback: 'Velocidade',
      typeHeading: 'Título', typeLink: 'Link', typeButton: 'Botão', typeImage: 'Imagem', typeQuote: 'Citação',
      formField: 'Campo', typePrompt: 'caixa de texto, pode digitar agora', passwordPrompt: 'senha, pode digitar agora',
      selectPrompt: 'lista suspensa, use as setas', checkboxLabel: 'caixa de seleção', radioLabel: 'botão de opção',
      checked: 'marcado', unchecked: 'desmarcado', currentValue: 'valor atual', charsEntered: 'caracteres digitados',
      skipToMain: 'Ir para o conteúdo principal',
    },
    ru: {
      listen: 'Слушать', reread: 'Сначала (R)', pause: 'Пауза (P)', resume: 'Продолжить (P)',
      stop: 'Закрыть (Esc)', closeHint: 'Esc: Закрыть', prev: 'Назад (B)', next: 'Далее (N)',
      activated: 'Озвучивание активно. Нажмите R для чтения или Tab для полей формы.',
      unsupported: 'Синтез речи не поддерживается.', open: 'Начать озвучивание', speedFeedback: 'Скорость',
      typeHeading: 'Заголовок', typeLink: 'Ссылка', typeButton: 'Кнопка', typeImage: 'Изображение', typeQuote: 'Цитата',
      formField: 'Поле', typePrompt: 'текстовое поле, можно вводить текст', passwordPrompt: 'поле пароля, можно вводить',
      selectPrompt: 'выпадающий список, используйте стрелки', checkboxLabel: 'флажок', radioLabel: 'переключатель',
      checked: 'отмечено', unchecked: 'не отмечено', currentValue: 'текущее значение', charsEntered: 'символов введено',
      skipToMain: 'Перейти к основному содержимому',
    },
    ar: {
      listen: 'استماع', reread: 'إعادة القراءة (R)', pause: 'إيقاف مؤقت (P)', resume: 'متابعة (P)',
      stop: 'إغلاق (Esc)', closeHint: 'Esc: إغلاق', prev: 'السابق (B)', next: 'التالي (N)',
      activated: 'القراءة الصوتية مفعلة. اضغط R للقراءة أو Tab للتنقل بين الحقول.',
      unsupported: 'المتصفح لا يدعم النطق الصوتي.', open: 'بدء القراءة الصوتية', speedFeedback: 'السرعة',
      typeHeading: 'عنوان', typeLink: 'رابط', typeButton: 'زر', typeImage: 'صورة', typeQuote: 'اقتباس',
      formField: 'حقل', typePrompt: 'مربع نص، يمكنك الكتابة الآن', passwordPrompt: 'حقل كلمة المرور، يمكنك الكتابة الآن',
      selectPrompt: 'قائمة منسدلة، استخدم الأسهم للاختيار', checkboxLabel: 'مربع اختيار', radioLabel: 'زر خيار',
      checked: 'محدد', unchecked: 'غير محدد', currentValue: 'القيمة الحالية', charsEntered: 'أحرف مدخلة',
      skipToMain: 'تخطي إلى المحتوى الرئيسي',
    },
    nl: {
      listen: 'Luisteren', reread: 'Opnieuw (R)', pause: 'Pauze (P)', resume: 'Hervatten (P)',
      stop: 'Sluiten (Esc)', closeHint: 'Esc: Sluiten', prev: 'Vorige (B)', next: 'Volgende (N)',
      activated: 'Voorlezen actief. Druk op R om te lezen of Tab voor formulieren.',
      unsupported: 'Spraaksynthese niet ondersteund.', open: 'Start voorlezen', speedFeedback: 'Snelheid',
      typeHeading: 'Kop', typeLink: 'Link', typeButton: 'Knop', typeImage: 'Afbeelding', typeQuote: 'Citaat',
      formField: 'Veld', typePrompt: 'tekstvak, u kunt nu typen', passwordPrompt: 'wachtwoordveld, u kunt nu typen',
      selectPrompt: 'keuzelijst, gebruik pijltjestoetsen', checkboxLabel: 'selectievakje', radioLabel: 'keuzerondje',
      checked: 'aangevinkt', unchecked: 'niet aangevinkt', currentValue: 'huidige waarde', charsEntered: 'tekens ingevoerd',
      skipToMain: 'Ga naar hoofdinhoud',
    },
    ja: {
      listen: '聴く', reread: '最初から読む (R)', pause: '一時停止 (P)', resume: '再開 (P)',
      stop: '閉じる (Esc)', closeHint: 'Esc: 閉じる', prev: '前へ (B)', next: '次へ (N)',
      activated: '音声読み上げが有効です。Rキーで読み上げ、Tabキーでフォームやリンクへ移動します。',
      unsupported: 'お使いのブラウザは音声合成に対応していません。', open: '読み上げを開始', speedFeedback: '速度',
      typeHeading: '見出し', typeLink: 'リンク', typeButton: 'ボタン', typeImage: '画像', typeQuote: '引用',
      formField: '項目', typePrompt: 'テキスト欄、入力できます', passwordPrompt: 'パスワード欄、入力できます',
      selectPrompt: 'ドロップダウン、矢印キーで選択', checkboxLabel: 'チェックボックス', radioLabel: 'ラジオボタン',
      checked: '選択済み', unchecked: '未選択', currentValue: '現在の値', charsEntered: '文字入力済み',
      skipToMain: 'メインコンテンツへスキップ',
    },
    ko: {
      listen: '듣기', reread: '다시 읽기 (R)', pause: '일시정지 (P)', resume: '계속 (P)',
      stop: '닫기 (Esc)', closeHint: 'Esc: 닫기', prev: '이전 (B)', next: '다음 (N)',
      activated: '음성 읽기가 활성화되었습니다. R 키로 읽고 Tab 키로 폼과 링크를 탐색하세요.',
      unsupported: '브라우저가 음성 합성을 지원하지 않습니다.', open: '음성 읽기 시작', speedFeedback: '속도',
      typeHeading: '제목', typeLink: '링크', typeButton: '버튼', typeImage: '이미지', typeQuote: '인용',
      formField: '항목', typePrompt: '입력란, 입력할 수 있습니다', passwordPrompt: '비밀번호 입력란, 입력할 수 있습니다',
      selectPrompt: '드롭다운 목록, 방향키로 선택', checkboxLabel: '체크박스', radioLabel: '라디오 버튼',
      checked: '선택됨', unchecked: '선택 안 됨', currentValue: '현재 값', charsEntered: '자 입력됨',
      skipToMain: '본문으로 건너뛰기',
    },
    zh: {
      listen: '朗读', reread: '重新朗读 (R)', pause: '暂停 (P)', resume: '继续 (P)',
      stop: '关闭 (Esc)', closeHint: 'Esc: 关闭', prev: '上一个 (B)', next: '下一个 (N)',
      activated: '语音朗读已启用。按 R 朗读屏幕内容，按 Tab 导航链接和表单。',
      unsupported: '您的浏览器不支持语音合成。', open: '开始朗读', speedFeedback: '语速',
      typeHeading: '标题', typeLink: '链接', typeButton: '按钮', typeImage: '图片', typeQuote: '引用',
      formField: '字段', typePrompt: '文本框，可以输入', passwordPrompt: '密码框，可以输入',
      selectPrompt: '下拉列表，使用方向键选择', checkboxLabel: '复选框', radioLabel: '单选按钮',
      checked: '已选中', unchecked: '未选中', currentValue: '当前值', charsEntered: '已输入字符',
      skipToMain: '跳至主要内容',
    },
    hi: {
      listen: 'सुनें', reread: 'फिर से पढ़ें (R)', pause: 'रोकें (P)', resume: 'जारी रखें (P)',
      stop: 'बंद करें (Esc)', closeHint: 'Esc: बंद करें', prev: 'पिछला (B)', next: 'अगला (N)',
      activated: 'वॉइस रीडर सक्रिय है। पढ़ने के लिए R या फ़ॉर्म और लिंक के लिए Tab दबाएं।',
      unsupported: 'आपका ब्राउज़र वाक् संश्लेषण का समर्थन नहीं करता।', open: 'पढ़ना शुरू करें', speedFeedback: 'गति',
      typeHeading: 'शीर्षक', typeLink: 'लिंक', typeButton: 'बटन', typeImage: 'चित्र', typeQuote: 'उद्धरण',
      formField: 'फ़ील्ड', typePrompt: 'टेक्स्ट बॉक्स, अब टाइप करें', passwordPrompt: 'पासवर्ड बॉक्स, अब टाइप करें',
      selectPrompt: 'ड्रॉपडाउन सूची, तीर कुंजियों से चुनें', checkboxLabel: 'चेकबॉक्स', radioLabel: 'रेडियो बटन',
      checked: 'चयनित', unchecked: 'अचयनित', currentValue: 'वर्तमान मान', charsEntered: 'अक्षर दर्ज',
      skipToMain: 'मुख्य सामग्री पर जाएं',
    },
    bn: {
      listen: 'শুনুন', reread: 'আবার পড়ুন (R)', pause: 'বিরতি (P)', resume: 'চালিয়ে যান (P)',
      stop: 'বন্ধ করুন (Esc)', closeHint: 'Esc: বন্ধ', prev: 'আগের (B)', next: 'পরের (N)',
      activated: 'ভয়েস রিডার সক্রিয়। পড়তে R এবং ফর্ম ও লিংকের জন্য Tab চাপুন।',
      unsupported: 'আপনার ব্রাউজার ভয়েস সিন্থেসিস সমর্থন করে না।', open: 'পড়া শুরু করুন', speedFeedback: 'গতি',
      typeHeading: 'শিরোনাম', typeLink: 'লিংক', typeButton: 'বোতাম', typeImage: 'ছবি', typeQuote: 'উদ্ধৃতি',
      formField: 'ঘর', typePrompt: 'টেক্সট বক্স, লিখতে পারেন', passwordPrompt: 'পাসওয়ার্ড বক্স, লিখতে পারেন',
      selectPrompt: 'তালিকা, তীর কী দিয়ে নির্বাচন করুন', checkboxLabel: 'চেকবক্স', radioLabel: 'রেডিও বোতাম',
      checked: 'নির্বাচিত', unchecked: 'অনির্বাচিত', currentValue: 'বর্তমান মান', charsEntered: 'অক্ষর লেখা হয়েছে',
      skipToMain: 'মূল বিষয়বস্তুতে যান',
    },
    ur: {
      listen: 'سنیں', reread: 'دوبارہ پڑھیں (R)', pause: 'روکیں (P)', resume: 'جاری رکھیں (P)',
      stop: 'بند کریں (Esc)', closeHint: 'Esc: بند', prev: 'پچھلا (B)', next: 'اگلا (N)',
      activated: 'آواز سے پڑھنا فعال ہے۔ پڑھنے کے لیے R یا فارم کے لیے Tab دبائیں۔',
      unsupported: 'آپ کا براؤزر آواز کی سہولت کی حمایت نہیں کرتا۔', open: 'پڑھنا شروع کریں', speedFeedback: 'رفتار',
      typeHeading: 'عنوان', typeLink: 'ربط', typeButton: 'بٹن', typeImage: 'تصویر', typeQuote: 'اقتباس',
      formField: 'خانہ', typePrompt: 'ٹیکسٹ باکس، لکھ سکتے ہیں', passwordPrompt: 'پاس ورڈ باکس، لکھ سکتے ہیں',
      selectPrompt: 'فہرست، تیر کی کلیدوں سے منتخب کریں', checkboxLabel: 'چیک باکس', radioLabel: 'ریڈیو بٹن',
      checked: 'منتخب', unchecked: 'غیر منتخب', currentValue: 'موجودہ قدر', charsEntered: 'حروف درج',
      skipToMain: 'مرکزی مواد پر جائیں',
    },
    fa: {
      listen: 'شنیدن', reread: 'بازخوانی (R)', pause: 'توقف (P)', resume: 'ادامه (P)',
      stop: 'بستن (Esc)', closeHint: 'Esc: بستن', prev: 'قبلی (B)', next: 'بعدی (N)',
      activated: 'خواندن صوتی فعال شد. برای خواندن R و برای فرم‌ها Tab را بزنید.',
      unsupported: 'مرورگر شما از تبدیل متن به گفتار پشتیبانی نمی‌کند.', open: 'شروع خواندن', speedFeedback: 'سرعت',
      typeHeading: 'سربرگ', typeLink: 'پیوند', typeButton: 'دکمه', typeImage: 'تصویر', typeQuote: 'نقل‌قول',
      formField: 'فیلد', typePrompt: 'کادر متن، می‌توانید بنویسید', passwordPrompt: 'کادر رمز عبور، می‌توانید بنویسید',
      selectPrompt: 'فهرست کشویی، با کلیدهای جهت انتخاب کنید', checkboxLabel: 'کادر انتخاب', radioLabel: 'دکمه رادیویی',
      checked: 'انتخاب‌شده', unchecked: 'انتخاب‌نشده', currentValue: 'مقدار فعلی', charsEntered: 'نویسه وارد شد',
      skipToMain: 'پرش به محتوای اصلی',
    },
    he: {
      listen: 'האזן', reread: 'קרא שוב (R)', pause: 'השהה (P)', resume: 'המשך (P)',
      stop: 'סגור (Esc)', closeHint: 'Esc: סגור', prev: 'הקודם (B)', next: 'הבא (N)',
      activated: 'הקראה פעילה. לחץ R לקריאה או Tab לניווט בטפסים וקישורים.',
      unsupported: 'הדפדפן אינו תומך בהקראת טקסט.', open: 'התחל הקראה', speedFeedback: 'מהירות',
      typeHeading: 'כותרת', typeLink: 'קישור', typeButton: 'כפתור', typeImage: 'תמונה', typeQuote: 'ציטוט',
      formField: 'שדה', typePrompt: 'תיבת טקסט, ניתן להקליד', passwordPrompt: 'תיבת סיסמה, ניתן להקליד',
      selectPrompt: 'רשימה נפתחת, בחר עם החצים', checkboxLabel: 'תיבת סימון', radioLabel: 'לחצן בחירה',
      checked: 'מסומן', unchecked: 'לא מסומן', currentValue: 'ערך נוכחי', charsEntered: 'תווים הוזנו',
      skipToMain: 'דלג לתוכן הראשי',
    },
    id: {
      listen: 'Dengar', reread: 'Baca Ulang (R)', pause: 'Jeda (P)', resume: 'Lanjut (P)',
      stop: 'Tutup (Esc)', closeHint: 'Esc: Tutup', prev: 'Sebelumnya (B)', next: 'Berikutnya (N)',
      activated: 'Pembaca suara aktif. Tekan R untuk membaca atau Tab untuk formulir.',
      unsupported: 'Browser Anda tidak mendukung sintesis suara.', open: 'Mulai Baca', speedFeedback: 'Kecepatan',
      typeHeading: 'Judul', typeLink: 'Tautan', typeButton: 'Tombol', typeImage: 'Gambar', typeQuote: 'Kutipan',
      formField: 'Bidang', typePrompt: 'kotak teks, silakan ketik', passwordPrompt: 'kotak kata sandi, silakan ketik',
      selectPrompt: 'daftar pilihan, gunakan tombol panah', checkboxLabel: 'kotak centang', radioLabel: 'tombol radio',
      checked: 'dicentang', unchecked: 'tidak dicentang', currentValue: 'nilai saat ini', charsEntered: 'karakter dimasukkan',
      skipToMain: 'Lewati ke konten utama',
    },
    ms: {
      listen: 'Dengar', reread: 'Baca Semula (R)', pause: 'Jeda (P)', resume: 'Sambung (P)',
      stop: 'Tutup (Esc)', closeHint: 'Esc: Tutup', prev: 'Sebelumnya (B)', next: 'Seterusnya (N)',
      activated: 'Pembaca suara aktif. Tekan R untuk membaca atau Tab untuk borang.',
      unsupported: 'Pelayar anda tidak menyokong sintesis pertuturan.', open: 'Mula Membaca', speedFeedback: 'Kelajuan',
      typeHeading: 'Tajuk', typeLink: 'Pautan', typeButton: 'Butang', typeImage: 'Imej', typeQuote: 'Petikan',
      formField: 'Medan', typePrompt: 'kotak teks, boleh taip sekarang', passwordPrompt: 'kotak kata laluan, boleh taip sekarang',
      selectPrompt: 'senarai pilihan, guna kekunci anak panah', checkboxLabel: 'kotak semak', radioLabel: 'butang radio',
      checked: 'ditanda', unchecked: 'tidak ditanda', currentValue: 'nilai semasa', charsEntered: 'aksara dimasukkan',
      skipToMain: 'Langkau ke kandungan utama',
    },
    vi: {
      listen: 'Nghe', reread: 'Đọc lại (R)', pause: 'Tạm dừng (P)', resume: 'Tiếp tục (P)',
      stop: 'Đóng (Esc)', closeHint: 'Esc: Đóng', prev: 'Trước (B)', next: 'Tiếp (N)',
      activated: 'Trình đọc đã bật. Nhấn R để đọc hoặc Tab để di chuyển qua biểu mẫu.',
      unsupported: 'Trình duyệt không hỗ trợ tổng hợp giọng nói.', open: 'Bắt đầu đọc', speedFeedback: 'Tốc độ',
      typeHeading: 'Tiêu đề', typeLink: 'Liên kết', typeButton: 'Nút', typeImage: 'Hình ảnh', typeQuote: 'Trích dẫn',
      formField: 'Trường', typePrompt: 'ô văn bản, có thể nhập ngay', passwordPrompt: 'ô mật khẩu, có thể nhập ngay',
      selectPrompt: 'danh sách thả xuống, dùng phím mũi tên', checkboxLabel: 'hộp kiểm', radioLabel: 'nút chọn',
      checked: 'đã chọn', unchecked: 'chưa chọn', currentValue: 'giá trị hiện tại', charsEntered: 'ký tự đã nhập',
      skipToMain: 'Chuyển đến nội dung chính',
    },
    th: {
      listen: 'ฟัง', reread: 'อ่านใหม่ (R)', pause: 'พัก (P)', resume: 'อ่านต่อ (P)',
      stop: 'ปิด (Esc)', closeHint: 'Esc: ปิด', prev: 'ก่อนหน้า (B)', next: 'ถัดไป (N)',
      activated: 'เปิดการอ่านออกเสียงแล้ว กด R เพื่ออ่าน หรือ Tab เพื่อไปยังฟอร์มและลิงก์',
      unsupported: 'เบราว์เซอร์ของคุณไม่รองรับการสังเคราะห์เสียง', open: 'เริ่มอ่านออกเสียง', speedFeedback: 'ความเร็ว',
      typeHeading: 'หัวข้อ', typeLink: 'ลิงก์', typeButton: 'ปุ่ม', typeImage: 'รูปภาพ', typeQuote: 'คำพูดอ้างอิง',
      formField: 'ช่องข้อมูล', typePrompt: 'ช่องข้อความ สามารถพิมพ์ได้', passwordPrompt: 'ช่องรหัสผ่าน สามารถพิมพ์ได้',
      selectPrompt: 'รายการเลือก ใช้ปุ่มลูกศรเพื่อเลือก', checkboxLabel: 'ช่องทำเครื่องหมาย', radioLabel: 'ปุ่มตัวเลือก',
      checked: 'เลือกแล้ว', unchecked: 'ยังไม่เลือก', currentValue: 'ค่าปัจจุบัน', charsEntered: 'อักขระที่ป้อน',
      skipToMain: 'ข้ามไปยังเนื้อหาหลัก',
    },
    pl: {
      listen: 'Słuchaj', reread: 'Czytaj od nowa (R)', pause: 'Pauza (P)', resume: 'Wznów (P)',
      stop: 'Zamknij (Esc)', closeHint: 'Esc: Zamknij', prev: 'Poprzedni (B)', next: 'Następny (N)',
      activated: 'Czytanie głosowe aktywne. Naciśnij R, aby czytać, lub Tab dla formularzy.',
      unsupported: 'Przeglądarka nie obsługuje syntezy mowy.', open: 'Rozpocznij czytanie', speedFeedback: 'Prędkość',
      typeHeading: 'Nagłówek', typeLink: 'Link', typeButton: 'Przycisk', typeImage: 'Obraz', typeQuote: 'Cytat',
      formField: 'Pole', typePrompt: 'pole tekstowe, możesz pisać', passwordPrompt: 'pole hasła, możesz pisać',
      selectPrompt: 'lista rozwijana, użyj strzałek', checkboxLabel: 'pole wyboru', radioLabel: 'przycisk opcji',
      checked: 'zaznaczone', unchecked: 'niezaznaczone', currentValue: 'bieżąca wartość', charsEntered: 'znaków wpisano',
      skipToMain: 'Przejdź do głównej treści',
    },
    uk: {
      listen: 'Слухати', reread: 'Спочатку (R)', pause: 'Пауза (P)', resume: 'Продовжити (P)',
      stop: 'Закрити (Esc)', closeHint: 'Esc: Закрити', prev: 'Назад (B)', next: 'Далі (N)',
      activated: 'Озвучення активне. Натисніть R для читання або Tab для форм і посилань.',
      unsupported: 'Браузер не підтримує синтез мовлення.', open: 'Почати озвучення', speedFeedback: 'Швидкість',
      typeHeading: 'Заголовок', typeLink: 'Посилання', typeButton: 'Кнопка', typeImage: 'Зображення', typeQuote: 'Цитата',
      formField: 'Поле', typePrompt: 'текстове поле, можна вводити', passwordPrompt: 'поле пароля, можна вводити',
      selectPrompt: 'випадний список, використовуйте стрілки', checkboxLabel: 'прапорець', radioLabel: 'перемикач',
      checked: 'позначено', unchecked: 'не позначено', currentValue: 'поточне значення', charsEntered: 'символів введено',
      skipToMain: 'Перейти до основного вмісту',
    },
    cs: {
      listen: 'Poslouchat', reread: 'Znovu (R)', pause: 'Pozastavit (P)', resume: 'Pokračovat (P)',
      stop: 'Zavřít (Esc)', closeHint: 'Esc: Zavřít', prev: 'Předchozí (B)', next: 'Další (N)',
      activated: 'Čtení aktivní. Stiskněte R pro čtení nebo Tab pro formuláře.',
      unsupported: 'Prohlížeč nepodporuje syntézu řeči.', open: 'Spustit čtení', speedFeedback: 'Rychlost',
      typeHeading: 'Nadpis', typeLink: 'Odkaz', typeButton: 'Tlačítko', typeImage: 'Obrázek', typeQuote: 'Citace',
      formField: 'Pole', typePrompt: 'textové pole, můžete psát', passwordPrompt: 'pole hesla, můžete psát',
      selectPrompt: 'rozbalovací seznam, použijte šipky', checkboxLabel: 'zaškrtávací políčko', radioLabel: 'přepínač',
      checked: 'zaškrtnuto', unchecked: 'nezaškrtnuto', currentValue: 'aktuální hodnota', charsEntered: 'znaků zadáno',
      skipToMain: 'Přejít na hlavní obsah',
    },
    sk: {
      listen: 'Počúvať', reread: 'Znova (R)', pause: 'Pozastaviť (P)', resume: 'Pokračovať (P)',
      stop: 'Zavrieť (Esc)', closeHint: 'Esc: Zavrieť', prev: 'Predchádzajúci (B)', next: 'Ďalší (N)',
      activated: 'Čítanie aktívne. Stlačte R na čítanie alebo Tab pre formuláre.',
      unsupported: 'Prehliadač nepodporuje syntézu reči.', open: 'Spustiť čítanie', speedFeedback: 'Rýchlosť',
      typeHeading: 'Nadpis', typeLink: 'Odkaz', typeButton: 'Tlačidlo', typeImage: 'Obrázok', typeQuote: 'Citát',
      formField: 'Pole', typePrompt: 'textové pole, môžete písať', passwordPrompt: 'pole hesla, môžete písať',
      selectPrompt: 'rozbaľovací zoznam, použite šípky', checkboxLabel: 'začiarkavacie políčko', radioLabel: 'prepínač',
      checked: 'začiarknuté', unchecked: 'nezačiarknuté', currentValue: 'aktuálna hodnota', charsEntered: 'znakov zadaných',
      skipToMain: 'Prejsť na hlavný obsah',
    },
    hu: {
      listen: 'Hallgatás', reread: 'Újra (R)', pause: 'Szünet (P)', resume: 'Folytatás (P)',
      stop: 'Bezárás (Esc)', closeHint: 'Esc: Bezárás', prev: 'Előző (B)', next: 'Következő (N)',
      activated: 'Felolvasás aktív. Nyomja meg az R billentyűt az olvasáshoz vagy a Tabot az űrlapokhoz.',
      unsupported: 'A böngésző nem támogatja a beszédszintézist.', open: 'Felolvasás indítása', speedFeedback: 'Sebesség',
      typeHeading: 'Címsor', typeLink: 'Hivatkozás', typeButton: 'Gomb', typeImage: 'Kép', typeQuote: 'Idézet',
      formField: 'Mező', typePrompt: 'szövegmező, írhat bele', passwordPrompt: 'jelszómező, írhat bele',
      selectPrompt: 'legördülő lista, használja a nyilakat', checkboxLabel: 'jelölőnégyzet', radioLabel: 'választógomb',
      checked: 'bejelölve', unchecked: 'nincs bejelölve', currentValue: 'aktuális érték', charsEntered: 'karakter megadva',
      skipToMain: 'Ugrás a fő tartalomra',
    },
    ro: {
      listen: 'Ascultă', reread: 'Recitește (R)', pause: 'Pauză (P)', resume: 'Continuă (P)',
      stop: 'Închide (Esc)', closeHint: 'Esc: Închide', prev: 'Anterior (B)', next: 'Următor (N)',
      activated: 'Citirea vocală este activă. Apăsați R pentru citire sau Tab pentru formulare.',
      unsupported: 'Browserul nu suportă sinteza vocală.', open: 'Pornește citirea', speedFeedback: 'Viteză',
      typeHeading: 'Titlu', typeLink: 'Link', typeButton: 'Buton', typeImage: 'Imagine', typeQuote: 'Citat',
      formField: 'Câmp', typePrompt: 'casetă de text, puteți tasta', passwordPrompt: 'casetă parolă, puteți tasta',
      selectPrompt: 'listă derulantă, folosiți săgețile', checkboxLabel: 'casetă de selectare', radioLabel: 'buton radio',
      checked: 'bifat', unchecked: 'nebifat', currentValue: 'valoare curentă', charsEntered: 'caractere introduse',
      skipToMain: 'Sari la conținutul principal',
    },
    bg: {
      listen: 'Слушай', reread: 'Отначало (R)', pause: 'Пауза (P)', resume: 'Продължи (P)',
      stop: 'Затвори (Esc)', closeHint: 'Esc: Затвори', prev: 'Предишен (B)', next: 'Следващ (N)',
      activated: 'Гласовото четене е активно. Натиснете R за четене или Tab за формуляри.',
      unsupported: 'Браузърът не поддържа синтез на реч.', open: 'Започни четене', speedFeedback: 'Скорост',
      typeHeading: 'Заглавие', typeLink: 'Връзка', typeButton: 'Бутон', typeImage: 'Изображение', typeQuote: 'Цитат',
      formField: 'Поле', typePrompt: 'текстово поле, може да пишете', passwordPrompt: 'поле за парола, може да пишете',
      selectPrompt: 'падащ списък, използвайте стрелките', checkboxLabel: 'отметка', radioLabel: 'радио бутон',
      checked: 'отметнато', unchecked: 'неотметнато', currentValue: 'текуща стойност', charsEntered: 'въведени знака',
      skipToMain: 'Към основното съдържание',
    },
    el: {
      listen: 'Ακρόαση', reread: 'Επανάληψη (R)', pause: 'Παύση (P)', resume: 'Συνέχεια (P)',
      stop: 'Κλείσιμο (Esc)', closeHint: 'Esc: Κλείσιμο', prev: 'Προηγούμενο (B)', next: 'Επόμενο (N)',
      activated: 'Η φωνητική ανάγνωση είναι ενεργή. Πατήστε R για ανάγνωση ή Tab για φόρμες.',
      unsupported: 'Το πρόγραμμα περιήγησης δεν υποστηρίζει σύνθεση ομιλίας.', open: 'Έναρξη ανάγνωσης', speedFeedback: 'Ταχύτητα',
      typeHeading: 'Επικεφαλίδα', typeLink: 'Σύνδεσμος', typeButton: 'Κουμπί', typeImage: 'Εικόνα', typeQuote: 'Παράθεση',
      formField: 'Πεδίο', typePrompt: 'πλαίσιο κειμένου, μπορείτε να πληκτρολογήσετε', passwordPrompt: 'πλαίσιο κωδικού, μπορείτε να πληκτρολογήσετε',
      selectPrompt: 'αναπτυσσόμενη λίστα, χρησιμοποιήστε βέλη', checkboxLabel: 'πλαίσιο ελέγχου', radioLabel: 'κουμπί επιλογής',
      checked: 'επιλεγμένο', unchecked: 'μη επιλεγμένο', currentValue: 'τρέχουσα τιμή', charsEntered: 'χαρακτήρες εισήχθησαν',
      skipToMain: 'Μετάβαση στο κύριο περιεχόμενο',
    },
    sv: {
      listen: 'Lyssna', reread: 'Läs igen (R)', pause: 'Paus (P)', resume: 'Fortsätt (P)',
      stop: 'Stäng (Esc)', closeHint: 'Esc: Stäng', prev: 'Föregående (B)', next: 'Nästa (N)',
      activated: 'Uppläsning aktiv. Tryck R för att läsa eller Tab för formulär.',
      unsupported: 'Webbläsaren stöder inte talsyntes.', open: 'Starta uppläsning', speedFeedback: 'Hastighet',
      typeHeading: 'Rubrik', typeLink: 'Länk', typeButton: 'Knapp', typeImage: 'Bild', typeQuote: 'Citat',
      formField: 'Fält', typePrompt: 'textruta, du kan skriva nu', passwordPrompt: 'lösenordsruta, du kan skriva nu',
      selectPrompt: 'rullgardinsmeny, använd piltangenterna', checkboxLabel: 'kryssruta', radioLabel: 'radioknapp',
      checked: 'markerad', unchecked: 'avmarkerad', currentValue: 'aktuellt värde', charsEntered: 'tecken angivna',
      skipToMain: 'Hoppa till huvudinnehåll',
    },
    no: {
      listen: 'Lytt', reread: 'Les igjen (R)', pause: 'Pause (P)', resume: 'Fortsett (P)',
      stop: 'Lukk (Esc)', closeHint: 'Esc: Lukk', prev: 'Forrige (B)', next: 'Neste (N)',
      activated: 'Opplesing aktiv. Trykk R for å lese eller Tab for skjemaer.',
      unsupported: 'Nettleseren støtter ikke talesyntese.', open: 'Start opplesing', speedFeedback: 'Hastighet',
      typeHeading: 'Overskrift', typeLink: 'Lenke', typeButton: 'Knapp', typeImage: 'Bilde', typeQuote: 'Sitat',
      formField: 'Felt', typePrompt: 'tekstfelt, du kan skrive nå', passwordPrompt: 'passordfelt, du kan skrive nå',
      selectPrompt: 'rullegardinliste, bruk piltastene', checkboxLabel: 'avkrysningsboks', radioLabel: 'radioknapp',
      checked: 'avkrysset', unchecked: 'ikke avkrysset', currentValue: 'nåværende verdi', charsEntered: 'tegn skrevet',
      skipToMain: 'Hopp til hovedinnhold',
    },
    da: {
      listen: 'Lyt', reread: 'Læs igen (R)', pause: 'Pause (P)', resume: 'Fortsæt (P)',
      stop: 'Luk (Esc)', closeHint: 'Esc: Luk', prev: 'Forrige (B)', next: 'Næste (N)',
      activated: 'Oplæsning aktiv. Tryk R for at læse eller Tab for formularer.',
      unsupported: 'Browseren understøtter ikke talesyntese.', open: 'Start oplæsning', speedFeedback: 'Hastighed',
      typeHeading: 'Overskrift', typeLink: 'Link', typeButton: 'Knap', typeImage: 'Billede', typeQuote: 'Citat',
      formField: 'Felt', typePrompt: 'tekstfelt, du kan skrive nu', passwordPrompt: 'adgangskodefelt, du kan skrive nu',
      selectPrompt: 'rulleliste, brug piletasterne', checkboxLabel: 'afkrydsningsfelt', radioLabel: 'radioknap',
      checked: 'markeret', unchecked: 'ikke markeret', currentValue: 'aktuel værdi', charsEntered: 'tegn indtastet',
      skipToMain: 'Spring til hovedindhold',
    },
    fi: {
      listen: 'Kuuntele', reread: 'Lue uudelleen (R)', pause: 'Tauko (P)', resume: 'Jatka (P)',
      stop: 'Sulje (Esc)', closeHint: 'Esc: Sulje', prev: 'Edellinen (B)', next: 'Seuraava (N)',
      activated: 'Ääneenluku käytössä. Paina R lukeaksesi tai Tab lomakkeille.',
      unsupported: 'Selain ei tue puhesynteesiä.', open: 'Aloita luku', speedFeedback: 'Nopeus',
      typeHeading: 'Otsikko', typeLink: 'Linkki', typeButton: 'Painike', typeImage: 'Kuva', typeQuote: 'Lainaus',
      formField: 'Kenttä', typePrompt: 'tekstikenttä, voit kirjoittaa', passwordPrompt: 'salasanakenttä, voit kirjoittaa',
      selectPrompt: 'pudotusvalikko, valitse nuolinäppäimillä', checkboxLabel: 'valintaruutu', radioLabel: 'valintanappi',
      checked: 'valittu', unchecked: 'ei valittu', currentValue: 'nykyinen arvo', charsEntered: 'merkkiä syötetty',
      skipToMain: 'Siirry pääsisältöön',
    },
    hr: {
      listen: 'Slušaj', reread: 'Ponovo (R)', pause: 'Pauza (P)', resume: 'Nastavi (P)',
      stop: 'Zatvori (Esc)', closeHint: 'Esc: Zatvori', prev: 'Prethodni (B)', next: 'Sljedeći (N)',
      activated: 'Čitanje je aktivno. Pritisnite R za čitanje ili Tab za obrasce.',
      unsupported: 'Preglednik ne podržava sintezu govora.', open: 'Pokreni čitanje', speedFeedback: 'Brzina',
      typeHeading: 'Naslov', typeLink: 'Poveznica', typeButton: 'Gumb', typeImage: 'Slika', typeQuote: 'Citat',
      formField: 'Polje', typePrompt: 'tekstualni okvir, možete pisati', passwordPrompt: 'okvir lozinke, možete pisati',
      selectPrompt: 'padajući izbornik, koristite strelice', checkboxLabel: 'potvrdni okvir', radioLabel: 'izborni gumb',
      checked: 'označeno', unchecked: 'neoznačeno', currentValue: 'trenutna vrijednost', charsEntered: 'znakova uneseno',
      skipToMain: 'Preskoči na glavni sadržaj',
    },
    sr: {
      listen: 'Слушај', reread: 'Поново (R)', pause: 'Пауза (P)', resume: 'Настави (P)',
      stop: 'Затвори (Esc)', closeHint: 'Esc: Затвори', prev: 'Претходно (B)', next: 'Следеће (N)',
      activated: 'Читање је активно. Притисните R за читање или Tab за обрасце.',
      unsupported: 'Прегледач не подржава синтезу говора.', open: 'Покрени читање', speedFeedback: 'Брзина',
      typeHeading: 'Наслов', typeLink: 'Линк', typeButton: 'Дугме', typeImage: 'Слика', typeQuote: 'Цитат',
      formField: 'Поље', typePrompt: 'поље за текст, можете куцати', passwordPrompt: 'поље за лозинку, можете куцати',
      selectPrompt: 'падајућа листа, користите стрелице', checkboxLabel: 'поље за потврду', radioLabel: 'радио дугме',
      checked: 'означено', unchecked: 'није означено', currentValue: 'тренутна вредност', charsEntered: 'знакова унето',
      skipToMain: 'Пређи на главни садржај',
    },
    sl: {
      listen: 'Poslušaj', reread: 'Znova (R)', pause: 'Premor (P)', resume: 'Nadaljuj (P)',
      stop: 'Zapri (Esc)', closeHint: 'Esc: Zapri', prev: 'Prejšnji (B)', next: 'Naslednji (N)',
      activated: 'Branje je aktivno. Pritisnite R za branje ali Tab za obrazce.',
      unsupported: 'Brskalnik ne podpira sinteze govora.', open: 'Začni branje', speedFeedback: 'Hitrost',
      typeHeading: 'Naslov', typeLink: 'Povezava', typeButton: 'Gumb', typeImage: 'Slika', typeQuote: 'Navedek',
      formField: 'Polje', typePrompt: 'besedilno polje, lahko pišete', passwordPrompt: 'polje za geslo, lahko pišete',
      selectPrompt: 'spustni seznam, uporabite puščice', checkboxLabel: 'potrditveno polje', radioLabel: 'izbirni gumb',
      checked: 'označeno', unchecked: 'ni označeno', currentValue: 'trenutna vrednost', charsEntered: 'znakov vnesenih',
      skipToMain: 'Preskoči na glavno vsebino',
    },
    lt: {
      listen: 'Klausyti', reread: 'Iš naujo (R)', pause: 'Pauzė (P)', resume: 'Tęsti (P)',
      stop: 'Uždaryti (Esc)', closeHint: 'Esc: Uždaryti', prev: 'Ankstesnis (B)', next: 'Kitas (N)',
      activated: 'Skaitymas aktyvus. Paspauskite R skaitymui arba Tab formoms.',
      unsupported: 'Naršyklė nepalaiko kalbos sintezės.', open: 'Pradėti skaitymą', speedFeedback: 'Greitis',
      typeHeading: 'Antraštė', typeLink: 'Nuoroda', typeButton: 'Mygtukas', typeImage: 'Vaizdas', typeQuote: 'Citata',
      formField: 'Laukas', typePrompt: 'teksto laukas, galite rašyti', passwordPrompt: 'slaptažodžio laukas, galite rašyti',
      selectPrompt: 'išskleidžiamas sąrašas, naudokite rodykles', checkboxLabel: 'žymimasis langelis', radioLabel: 'akutė',
      checked: 'pažymėta', unchecked: 'nepažymėta', currentValue: 'dabartinė reikšmė', charsEntered: 'simbolių įvesta',
      skipToMain: 'Pereiti prie pagrindinio turinio',
    },
    lv: {
      listen: 'Klausīties', reread: 'Atkārtot (R)', pause: 'Pauze (P)', resume: 'Turpināt (P)',
      stop: 'Aizvērt (Esc)', closeHint: 'Esc: Aizvērt', prev: 'Iepriekšējais (B)', next: 'Nākamais (N)',
      activated: 'Lasīšana aktīva. Nospiediet R lasīšanai vai Tab veidlapām.',
      unsupported: 'Pārlūks neatbalsta runas sintēzi.', open: 'Sākt lasīšanu', speedFeedback: 'Ātrums',
      typeHeading: 'Virsraksts', typeLink: 'Saite', typeButton: 'Poga', typeImage: 'Attēls', typeQuote: 'Citāts',
      formField: 'Lauks', typePrompt: 'teksta lauks, varat rakstīt', passwordPrompt: 'paroles lauks, varat rakstīt',
      selectPrompt: 'nolaižamais saraksts, izmantojiet bultiņas', checkboxLabel: 'izvēles rūtiņa', radioLabel: 'radio poga',
      checked: 'atzīmēts', unchecked: 'nav atzīmēts', currentValue: 'pašreizējā vērtība', charsEntered: 'rakstzīmes ievadītas',
      skipToMain: 'Pāriet uz galveno saturu',
    },
    et: {
      listen: 'Kuula', reread: 'Loe uuesti (R)', pause: 'Paus (P)', resume: 'Jätka (P)',
      stop: 'Sulge (Esc)', closeHint: 'Esc: Sulge', prev: 'Eelmine (B)', next: 'Järgmine (N)',
      activated: 'Ettelugemine on aktiivne. Vajuta R lugemiseks või Tab vormidele.',
      unsupported: 'Brauser ei toeta kõnesünteesi.', open: 'Alusta lugemist', speedFeedback: 'Kiirus',
      typeHeading: 'Pealkiri', typeLink: 'Link', typeButton: 'Nupp', typeImage: 'Pilt', typeQuote: 'Tsitaat',
      formField: 'Väli', typePrompt: 'tekstikast, saate kirjutada', passwordPrompt: 'paroolikast, saate kirjutada',
      selectPrompt: 'ripploend, kasutage nooleklahve', checkboxLabel: 'märkeruut', radioLabel: 'valikunupp',
      checked: 'märgitud', unchecked: 'märkimata', currentValue: 'praegune väärtus', charsEntered: 'märki sisestatud',
      skipToMain: 'Liigu põhisisu juurde',
    },
    ca: {
      listen: 'Escolta', reread: 'Rellegeix (R)', pause: 'Pausa (P)', resume: 'Reprèn (P)',
      stop: 'Tanca (Esc)', closeHint: 'Esc: Tanca', prev: 'Anterior (B)', next: 'Següent (N)',
      activated: 'Lectura activa. Premeu R per llegir o Tab per als formularis.',
      unsupported: 'El navegador no admet síntesi de veu.', open: 'Inicia lectura', speedFeedback: 'Velocitat',
      typeHeading: 'Encapçalament', typeLink: 'Enllaç', typeButton: 'Botó', typeImage: 'Imatge', typeQuote: 'Cita',
      formField: 'Camp', typePrompt: 'quadre de text, podeu escriure', passwordPrompt: 'contrasenya, podeu escriure',
      selectPrompt: 'llista desplegable, useu les fletxes', checkboxLabel: 'casella', radioLabel: 'botó d’opció',
      checked: 'marcat', unchecked: 'no marcat', currentValue: 'valor actual', charsEntered: 'caràcters introduïts',
      skipToMain: 'Vés al contingut principal',
    },
    gl: {
      listen: 'Escoitar', reread: 'Reler (R)', pause: 'Pausa (P)', resume: 'Continuar (P)',
      stop: 'Pechar (Esc)', closeHint: 'Esc: Pechar', prev: 'Anterior (B)', next: 'Seguinte (N)',
      activated: 'Lectura activa. Preme R para ler ou Tab para os formularios.',
      unsupported: 'O navegador non admite síntese de voz.', open: 'Iniciar lectura', speedFeedback: 'Velocidade',
      typeHeading: 'Cabeceira', typeLink: 'Ligazón', typeButton: 'Botón', typeImage: 'Imaxe', typeQuote: 'Cita',
      formField: 'Campo', typePrompt: 'caixa de texto, podes escribir', passwordPrompt: 'contrasinal, podes escribir',
      selectPrompt: 'lista despregable, usa as frechas', checkboxLabel: 'caixa de verificación', radioLabel: 'botón de opción',
      checked: 'marcado', unchecked: 'sen marcar', currentValue: 'valor actual', charsEntered: 'caracteres introducidos',
      skipToMain: 'Ir ao contido principal',
    },
    eu: {
      listen: 'Entzun', reread: 'Berriz irakurri (R)', pause: 'Pausatu (P)', resume: 'Jarraitu (P)',
      stop: 'Itxi (Esc)', closeHint: 'Esc: Itxi', prev: 'Aurrekoa (B)', next: 'Hurrengoa (N)',
      activated: 'Irakurketa aktibo dago. Sakatu R irakurtzeko edo Tab formularioetarako.',
      unsupported: 'Nabigatzaileak ez du ahots-sintesia onartzen.', open: 'Hasi irakurtzen', speedFeedback: 'Abiadura',
      typeHeading: 'Goiburua', typeLink: 'Esteka', typeButton: 'Botoia', typeImage: 'Irudia', typeQuote: 'Aipua',
      formField: 'Eremua', typePrompt: 'testu-kutxa, idatz dezakezu', passwordPrompt: 'pasahitza, idatz dezakezu',
      selectPrompt: 'goitibeherako zerrenda, erabili geziak', checkboxLabel: 'kontrol-laukia', radioLabel: 'aukera-botoia',
      checked: 'markatuta', unchecked: 'markatu gabe', currentValue: 'uneko balioa', charsEntered: 'karaktere sartuta',
      skipToMain: 'Joan eduki nagusira',
    },
    af: {
      listen: 'Luister', reread: 'Herlees (R)', pause: 'Pouse (P)', resume: 'Hervat (P)',
      stop: 'Sluit (Esc)', closeHint: 'Esc: Sluit', prev: 'Vorige (B)', next: 'Volgende (N)',
      activated: 'Voorlesing aktief. Druk R om te lees of Tab vir vorms.',
      unsupported: 'Blaaier ondersteun nie spraaksintese nie.', open: 'Begin lees', speedFeedback: 'Spoed',
      typeHeading: 'Opskrif', typeLink: 'Skakel', typeButton: 'Knoppie', typeImage: 'Prent', typeQuote: 'Aanhaling',
      formField: 'Veld', typePrompt: 'teksboks, jy kan tik', passwordPrompt: 'wagwoordboks, jy kan tik',
      selectPrompt: 'aftreklys, gebruik pyltjiesleutels', checkboxLabel: 'merkblokkie', radioLabel: 'radioknoppie',
      checked: 'gemerk', unchecked: 'nie gemerk nie', currentValue: 'huidige waarde', charsEntered: 'karakters ingevoer',
      skipToMain: 'Gaan na hoofinhoud',
    },
    sw: {
      listen: 'Sikiliza', reread: 'Soma tena (R)', pause: 'Sitisha (P)', resume: 'Endelea (P)',
      stop: 'Funga (Esc)', closeHint: 'Esc: Funga', prev: 'Iliyotangulia (B)', next: 'Inayofuata (N)',
      activated: 'Usomaji wa sauti umewashwa. Bonyeza R kusoma au Tab kwa fomu.',
      unsupported: 'Kivinjari hakitumii usanisi wa sauti.', open: 'Anza kusoma', speedFeedback: 'Kasi',
      typeHeading: 'Kichwa', typeLink: 'Kiungo', typeButton: 'Kitufe', typeImage: 'Picha', typeQuote: 'Nukuu',
      formField: 'Sehemu', typePrompt: 'kisanduku cha maandishi, unaweza kuandika', passwordPrompt: 'kisanduku cha nenosiri, unaweza kuandika',
      selectPrompt: 'orodha kunjuzi, tumia mishale', checkboxLabel: 'kisanduku tiki', radioLabel: 'kitufe cha chaguo',
      checked: 'imechaguliwa', unchecked: 'haijachaguliwa', currentValue: 'thamani ya sasa', charsEntered: 'herufi zimeingizwa',
      skipToMain: 'Ruka hadi maudhui makuu',
    },
    ta: {
      listen: 'கேள்', reread: 'மீண்டும் படி (R)', pause: 'நிறுத்து (P)', resume: 'தொடர் (P)',
      stop: 'மூடு (Esc)', closeHint: 'Esc: மூடு', prev: 'முந்தைய (B)', next: 'அடுத்த (N)',
      activated: 'குரல் வாசிப்பு செயலில் உள்ளது. படிக்க R அல்லது படிவங்களுக்கு Tab அழுத்தவும்.',
      unsupported: 'உங்கள் உலாவி பேச்சு தொகுப்பை ஆதரிக்கவில்லை.', open: 'வாசிக்கத் தொடங்கு', speedFeedback: 'வேகம்',
      typeHeading: 'தலைப்பு', typeLink: 'இணைப்பு', typeButton: 'பொத்தான்', typeImage: 'படம்', typeQuote: 'மேற்கோள்',
      formField: 'புலம்', typePrompt: 'உரைப் பெட்டி, தட்டச்சு செய்யலாம்', passwordPrompt: 'கடவுச்சொல் பெட்டி, தட்டச்சு செய்யலாம்',
      selectPrompt: 'கீழிறங்கு பட்டியல், அம்பு விசைகளைப் பயன்படுத்தவும்', checkboxLabel: 'தேர்வுப்பெட்டி', radioLabel: 'ரேடியோ பொத்தான்',
      checked: 'தேர்ந்தெடுக்கப்பட்டது', unchecked: 'தேர்ந்தெடுக்கப்படவில்லை', currentValue: 'தற்போதைய மதிப்பு', charsEntered: 'எழுத்துகள் உள்ளிடப்பட்டன',
      skipToMain: 'முதன்மை உள்ளடக்கத்திற்குச் செல்',
    },
    te: {
      listen: 'వినండి', reread: 'మళ్లీ చదవండి (R)', pause: 'ఆపు (P)', resume: 'కొనసాగించు (P)',
      stop: 'మూసివేయి (Esc)', closeHint: 'Esc: మూసివేయి', prev: 'మునుపటి (B)', next: 'తదుపరి (N)',
      activated: 'వాయిస్ రీడర్ సక్రియంగా ఉంది. చదవడానికి R లేదా ఫారమ్‌ల కోసం Tab నొక్కండి.',
      unsupported: 'మీ బ్రౌజర్ స్పీచ్ సింథసిస్‌కు మద్దతు ఇవ్వదు.', open: 'చదవడం ప్రారంభించు', speedFeedback: 'వేగం',
      typeHeading: 'శీర్షిక', typeLink: 'లింక్', typeButton: 'బటన్', typeImage: 'చిత్రం', typeQuote: 'ఉల్లేఖన',
      formField: 'ఫీల్డ్', typePrompt: 'టెక్స్ట్ బాక్స్, టైప్ చేయవచ్చు', passwordPrompt: 'పాస్‌వర్డ్ బాక్స్, టైప్ చేయవచ్చు',
      selectPrompt: 'డ్రాప్‌డౌన్ జాబితా, బాణం కీలను ఉపయోగించండి', checkboxLabel: 'చెక్‌బాక్స్', radioLabel: 'రేడియో బటన్',
      checked: 'ఎంచుకోబడింది', unchecked: 'ఎంచుకోబడలేదు', currentValue: 'ప్రస్తుత విలువ', charsEntered: 'అక్షరాలు నమోదయ్యాయి',
      skipToMain: 'ప్రధాన కంటెంట్‌కు వెళ్లండి',
    },
    az: {
      listen: 'Dinlə', reread: 'Yenidən oxu (R)', pause: 'Fasilə (P)', resume: 'Davam et (P)',
      stop: 'Bağla (Esc)', closeHint: 'Esc: Bağla', prev: 'Əvvəlki (B)', next: 'Növbəti (N)',
      activated: 'Səsli oxuma aktivdir. Oxumaq üçün R, formalar üçün Tab düyməsinə basın.',
      unsupported: 'Brauzeriniz səs sintezini dəstəkləmir.', open: 'Oxumanı başlat', speedFeedback: 'Sürət',
      typeHeading: 'Başlıq', typeLink: 'Keçid', typeButton: 'Düymə', typeImage: 'Şəkil', typeQuote: 'Sitat',
      formField: 'Sahə', typePrompt: 'mətn qutusu, yaza bilərsiniz', passwordPrompt: 'şifrə qutusu, yaza bilərsiniz',
      selectPrompt: 'açılan siyahı, ox düymələri ilə seçin', checkboxLabel: 'seçim qutusu', radioLabel: 'radio düyməsi',
      checked: 'seçilib', unchecked: 'seçilməyib', currentValue: 'cari dəyər', charsEntered: 'simvol daxil edildi',
      skipToMain: 'Əsas məzmuna keç',
    },
  };

  // 10 Dilde Akıllı Sembol, Matematik & Kısaltma Telaffuz Sözlüğü
  const PRONUNCIATIONS = {
    tr: {
      symbols: {
        '<=': ' küçük veya eşittir ', '>=': ' büyük veya eşittir ', '!=': ' eşit değildir ',
        '<>': ' farklıdır ', '==': ' eşittir ', '===': ' denktir ',
        '<': ' küçüktür ', '>': ' büyüktür ', '=': ' eşittir ',
        '≤': ' küçük veya eşittir ', '≥': ' büyük veya eşittir ', '≠': ' eşit değildir ', '≈': ' yaklaşık ',
        '+': ' artı ', '×': ' çarpı ', '÷': ' bölü ', '±': ' artı eksi ', '∞': ' sonsuz ',
        '√': ' karekök ', '²': ' kare ', '³': ' küp ',
        '%': ' yüzde ', '‰': ' binde ', '°C': ' derece santigrat ', '°F': ' derece fahrenhayt ', '°': ' derece ',
        '₺': ' Türk lirası ', '€': ' avro ', '$': ' dolar ', '£': ' sterlin ', '¥': ' yen ',
        '&': ' ve ', '@': ' et ', '#': ' diyez ', '→': ' sağ ok ', '←': ' sol ok ', '↔': ' çift yönlü ok ',
      },
      abbr: {
        'TL': 'Türk lirası', 'Dr.': 'Doktor', 'Prof.': 'Profesör', 'Doç.': 'Doçent',
        'Av.': 'Avukat', 'vb.': 've benzeri', 'vs.': 'vesaire', 'vd.': 've diğerleri',
        'yy.': 'yüzyıl', 'dk.': 'dakika', 'sn.': 'saniye', 'sa.': 'saat',
        'km': 'kilometre', 'cm': 'santimetre', 'mm': 'milimetre', 'kg': 'kilogram',
      },
    },
    en: {
      symbols: {
        '<=': ' less than or equal to ', '>=': ' greater than or equal to ', '!=': ' not equal to ',
        '<>': ' not equal to ', '==': ' equals ', '===': ' strictly equals ',
        '<': ' less than ', '>': ' greater than ', '=': ' equals ',
        '≤': ' less than or equal to ', '≥': ' greater than or equal to ', '≠': ' not equal to ', '≈': ' approximately ',
        '+': ' plus ', '×': ' times ', '÷': ' divided by ', '±': ' plus or minus ', '∞': ' infinity ',
        '√': ' square root of ', '²': ' squared ', '³': ' cubed ',
        '%': ' percent ', '‰': ' per mille ', '°C': ' degrees Celsius ', '°F': ' degrees Fahrenheit ', '°': ' degrees ',
        '₺': ' Turkish lira ', '€': ' euros ', '$': ' dollars ', '£': ' pounds ', '¥': ' yen ',
        '&': ' and ', '@': ' at ', '#': ' hash ', '→': ' arrow right ', '←': ' arrow left ', '↔': ' double arrow ',
      },
      abbr: {
        'Dr.': 'Doctor', 'Prof.': 'Professor', 'e.g.': 'for example', 'i.e.': 'that is',
        'etc.': 'et cetera', 'vs.': 'versus', 'approx.': 'approximately',
        'km': 'kilometers', 'cm': 'centimeters', 'mm': 'millimeters', 'kg': 'kilograms',
      },
    },
    de: {
      symbols: {
        '<=': ' kleiner oder gleich ', '>=': ' größer oder gleich ', '!=': ' ungleich ',
        '<': ' kleiner als ', '>': ' größer als ', '=': ' gleich ',
        '≤': ' kleiner oder gleich ', '≥': ' größer oder gleich ', '≠': ' ungleich ', '≈': ' ungefähr ',
        '+': ' plus ', '×': ' mal ', '÷': ' geteilt durch ', '±': ' plus minus ', '∞': ' unendlich ',
        '²': ' Quadrat ', '³': ' hoch drei ', '%': ' Prozent ', '°C': ' Grad Celsius ', '°': ' Grad ',
        '€': ' Euro ', '$': ' Dollar ', '£': ' Pfund ', '₺': ' Türkische Lira ', '&': ' und ', '@': ' at ', '#': ' Raute ',
      },
      abbr: { 'Dr.': 'Doktor', 'Prof.': 'Professor', 'z.B.': 'zum Beispiel', 'usw.': 'und so weiter', 'ca.': 'circa', 'km': 'Kilometer', 'kg': 'Kilogramm' },
    },
    fr: {
      symbols: {
        '<=': ' inférieur ou égal à ', '>=': ' supérieur ou égal à ', '!=': ' différent de ',
        '<': ' inférieur à ', '>': ' supérieur à ', '=': ' égal ',
        '≤': ' inférieur ou égal à ', '≥': ' supérieur ou égal à ', '≠': ' différent de ', '≈': ' environ ',
        '+': ' plus ', '×': ' fois ', '÷': ' divisé par ', '±': ' plus ou moins ', '∞': ' infini ',
        '²': ' au carré ', '³': ' au cube ', '%': ' pour cent ', '°C': ' degrés Celsius ', '°': ' degrés ',
        '€': ' euros ', '$': ' dollars ', '£': ' livres ', '₺': ' livres turques ', '&': ' et ', '@': ' arobase ', '#': ' dièse ',
      },
      abbr: { 'Dr.': 'Docteur', 'Prof.': 'Professeur', 'etc.': 'et cetera', 'env.': 'environ', 'km': 'kilomètres', 'kg': 'kilogrammes' },
    },
    es: {
      symbols: {
        '<=': ' menor o igual que ', '>=': ' mayor o igual que ', '!=': ' distinto de ',
        '<': ' menor que ', '>': ' mayor que ', '=': ' igual a ',
        '≤': ' menor o igual que ', '≥': ' mayor o igual que ', '≠': ' distinto de ', '≈': ' aproximadamente ',
        '+': ' más ', '×': ' por ', '÷': ' dividido por ', '±': ' más o menos ', '∞': ' infinito ',
        '²': ' al cuadrado ', '³': ' al cubo ', '%': ' por ciento ', '°C': ' grados Celsius ', '°': ' grados ',
        '€': ' euros ', '$': ' dólares ', '£': ' libras ', '&': ' y ', '@': ' arroba ', '#': ' almohadilla ',
      },
      abbr: { 'Dr.': 'Doctor', 'Prof.': 'Profesor', 'etc.': 'etcétera', 'aprox.': 'aproximadamente', 'km': 'kilómetros', 'kg': 'kilogramos' },
    },
    it: {
      symbols: {
        '<=': ' minore o uguale a ', '>=': ' maggiore o uguale a ', '!=': ' diverso da ',
        '<': ' minore di ', '>': ' maggiore di ', '=': ' uguale a ',
        '≤': ' minore o uguale a ', '≥': ' maggiore o uguale a ', '≠': ' diverso da ', '≈': ' circa ',
        '+': ' più ', '×': ' per ', '÷': ' diviso ', '±': ' più o meno ', '∞': ' infinito ',
        '²': ' al quadrato ', '³': ' al cubo ', '%': ' per cento ', '°C': ' gradi Celsius ', '°': ' gradi ',
        '€': ' euro ', '$': ' dollari ', '£': ' sterline ', '&': ' e ', '@': ' chiocciola ', '#': ' cancelletto ',
      },
      abbr: { 'Dr.': 'Dottore', 'Prof.': 'Professore', 'ecc.': 'eccetera', 'km': 'chilometri', 'kg': 'chilogrammi' },
    },
    pt: {
      symbols: {
        '<=': ' menor ou igual a ', '>=': ' maior ou igual a ', '!=': ' diferente de ',
        '<': ' menor que ', '>': ' maior que ', '=': ' igual a ',
        '≤': ' menor ou igual a ', '≥': ' maior ou igual a ', '≠': ' diferente de ', '≈': ' aproximadamente ',
        '+': ' mais ', '×': ' vezes ', '÷': ' dividido por ', '±': ' mais ou menos ', '∞': ' infinito ',
        '²': ' ao quadrado ', '³': ' ao cubo ', '%': ' por cento ', '°C': ' graus Celsius ', '°': ' graus ',
        '€': ' euros ', '$': ' dólares ', '£': ' libras ', '&': ' e ', '@': ' arroba ', '#': ' cerquilha ',
      },
      abbr: { 'Dr.': 'Doutor', 'Prof.': 'Professor', 'etc.': 'et cetera', 'aprox.': 'aproximadamente', 'km': 'quilômetros', 'kg': 'quilogramas' },
    },
    ru: {
      symbols: {
        '<=': ' меньше или равно ', '>=': ' больше или равно ', '!=': ' не равно ',
        '<': ' меньше ', '>': ' больше ', '=': ' равно ',
        '≤': ' меньше или равно ', '≥': ' больше или равно ', '≠': ' не равно ', '≈': ' приблизительно ',
        '+': ' плюс ', '×': ' умножить на ', '÷': ' разделить на ', '±': ' плюс-минус ', '∞': ' бесконечность ',
        '²': ' в квадрате ', '³': ' в кубе ', '%': ' процентов ', '°C': ' градусов Цельсия ', '°': ' градусов ',
        '€': ' евро ', '$': ' долларов ', '£': ' фунтов ', '&': ' и ', '@': ' собака ', '#': ' решётка ',
      },
      abbr: { 'Др.': 'Доктор', 'Проф.': 'Профессор', 'и т.д.': 'и так далее', 'км': 'километров', 'кг': 'килограммов' },
    },
    ar: {
      symbols: {
        '<=': ' أصغر من أو يساوي ', '>=': ' أكبر من أو يساوي ', '!=': ' لا يساوي ',
        '<': ' أصغر من ', '>': ' أكبر من ', '=': ' يساوي ',
        '≤': ' أصغر من أو يساوي ', '≥': ' أكبر من أو يساوي ', '≠': ' لا يساوي ', '≈': ' تقريباً ',
        '+': ' زائد ', '×': ' ضرب ', '÷': ' تقسيم ', '±': ' زائد أو ناقص ', '∞': ' ما لا نهاية ',
        '%': ' بالمئة ', '°C': ' درجة مئوية ', '°': ' درجة ',
        '€': ' يورو ', '$': ' دولار ', '£': ' جنيه ', '&': ' و ', '@': ' آت ', '#': ' هاشتاق ',
      },
      abbr: { 'د.': 'دكتور', 'أ.د.': 'أستاذ دكتور', 'كم': 'كيلومتر', 'كجم': 'كيلوغرام' },
    },
    nl: {
      symbols: {
        '<=': ' kleiner dan of gelijk aan ', '>=': ' groter dan of gelijk aan ', '!=': ' niet gelijk aan ',
        '<': ' kleiner dan ', '>': ' groter dan ', '=': ' is gelijk aan ',
        '≤': ' kleiner dan of gelijk aan ', '≥': ' groter dan of gelijk aan ', '≠': ' niet gelijk aan ', '≈': ' ongeveer ',
        '+': ' plus ', '×': ' keer ', '÷': ' gedeeld door ', '±': ' plusminus ', '∞': ' oneindig ',
        '²': ' kwadraat ', '³': ' tot de derde ', '%': ' procent ', '°C': ' graden Celsius ', '°': ' graden ',
        '€': ' euro ', '$': ' dollar ', '£': ' pond ', '&': ' en ', '@': ' apenstaartje ', '#': ' hekje ',
      },
      abbr: { 'Dr.': 'Dokter', 'Prof.': 'Professor', 'enz.': 'enzovoort', 'bijv.': 'bijvoorbeeld', 'km': 'kilometer', 'kg': 'kilogram' },
    },
    ja: {
      symbols: { '<=': ' 以下 ', '>=': ' 以上 ', '!=': ' 等しくない ', '<': ' 未満 ', '>': ' より大きい ', '=': ' イコール ', '≤': ' 以下 ', '≥': ' 以上 ', '≠': ' 等しくない ', '≈': ' およそ ', '+': ' プラス ', '×': ' かける ', '÷': ' わる ', '%': ' パーセント ', '°C': ' 摂氏度 ', '°': ' 度 ', '€': ' ユーロ ', '$': ' ドル ', '¥': ' 円 ', '&': ' アンド ' },
      abbr: { 'km': 'キロメートル', 'kg': 'キログラム' },
    },
    ko: {
      symbols: { '<=': ' 이하 ', '>=': ' 이상 ', '!=': ' 같지 않음 ', '<': ' 미만 ', '>': ' 초과 ', '=': ' 는 ', '≤': ' 이하 ', '≥': ' 이상 ', '≠': ' 같지 않음 ', '≈': ' 약 ', '+': ' 더하기 ', '×': ' 곱하기 ', '÷': ' 나누기 ', '%': ' 퍼센트 ', '°C': ' 섭씨 도 ', '°': ' 도 ', '€': ' 유로 ', '$': ' 달러 ', '¥': ' 엔 ', '&': ' 및 ' },
      abbr: { 'km': '킬로미터', 'kg': '킬로그램' },
    },
    zh: {
      symbols: { '<=': ' 小于等于 ', '>=': ' 大于等于 ', '!=': ' 不等于 ', '<': ' 小于 ', '>': ' 大于 ', '=': ' 等于 ', '≤': ' 小于等于 ', '≥': ' 大于等于 ', '≠': ' 不等于 ', '≈': ' 约等于 ', '+': ' 加 ', '×': ' 乘 ', '÷': ' 除以 ', '%': ' 百分之 ', '°C': ' 摄氏度 ', '°': ' 度 ', '€': ' 欧元 ', '$': ' 美元 ', '¥': ' 元 ', '&': ' 和 ' },
      abbr: { 'km': '公里', 'kg': '公斤' },
    },
    hi: {
      symbols: { '<=': ' से कम या बराबर ', '>=': ' से अधिक या बराबर ', '!=': ' बराबर नहीं ', '<': ' से कम ', '>': ' से अधिक ', '=': ' बराबर ', '%': ' प्रतिशत ', '°C': ' डिग्री सेल्सियस ', '°': ' डिग्री ', '+': ' धन ', '×': ' गुणा ', '÷': ' भाग ', '€': ' यूरो ', '$': ' डॉलर ', '&': ' और ' },
      abbr: { 'Dr.': 'डॉक्टर', 'Prof.': 'प्रोफेसर', 'km': 'किलोमीटर', 'kg': 'किलोग्राम' },
    },
    bn: {
      symbols: { '<=': ' ছোট বা সমান ', '>=': ' বড় বা সমান ', '!=': ' সমান নয় ', '<': ' ছোট ', '>': ' বড় ', '=': ' সমান ', '%': ' শতাংশ ', '°C': ' ডিগ্রি সেলসিয়াস ', '°': ' ডিগ্রি ', '+': ' যোগ ', '×': ' গুণ ', '÷': ' ভাগ ', '€': ' ইউরো ', '$': ' ডলার ', '&': ' এবং ' },
      abbr: { 'km': 'কিলোমিটার', 'kg': 'কিলোগ্রাম' },
    },
    ur: {
      symbols: { '<=': ' کم یا برابر ', '>=': ' زیادہ یا برابر ', '!=': ' برابر نہیں ', '<': ' کم ', '>': ' زیادہ ', '=': ' برابر ', '%': ' فیصد ', '°C': ' ڈگری سیلسیس ', '°': ' ڈگری ', '+': ' جمع ', '×': ' ضرب ', '÷': ' تقسیم ', '€': ' یورو ', '$': ' ڈالر ', '&': ' اور ' },
      abbr: { 'km': 'کلومیٹر', 'kg': 'کلوگرام' },
    },
    fa: {
      symbols: { '<=': ' کوچک‌تر یا مساوی ', '>=': ' بزرگ‌تر یا مساوی ', '!=': ' نامساوی ', '<': ' کوچک‌تر از ', '>': ' بزرگ‌تر از ', '=': ' مساوی ', '%': ' درصد ', '°C': ' درجه سانتی‌گراد ', '°': ' درجه ', '+': ' به علاوه ', '×': ' ضرب در ', '÷': ' تقسیم بر ', '€': ' یورو ', '$': ' دلار ', '&': ' و ' },
      abbr: { 'km': 'کیلومتر', 'kg': 'کیلوگرم' },
    },
    he: {
      symbols: { '<=': ' קטן או שווה ', '>=': ' גדול או שווה ', '!=': ' לא שווה ', '<': ' קטן מ ', '>': ' גדול מ ', '=': ' שווה ', '%': ' אחוז ', '°C': ' מעלות צלזיוס ', '°': ' מעלות ', '+': ' פלוס ', '×': ' כפול ', '÷': ' חלקי ', '€': ' אירו ', '$': ' דולר ', '&': ' ו ' },
      abbr: { 'km': 'קילומטר', 'kg': 'קילוגרם' },
    },
    id: {
      symbols: { '<=': ' kurang dari atau sama dengan ', '>=': ' lebih dari atau sama dengan ', '!=': ' tidak sama dengan ', '<': ' kurang dari ', '>': ' lebih dari ', '=': ' sama dengan ', '%': ' persen ', '°C': ' derajat Celsius ', '°': ' derajat ', '+': ' tambah ', '×': ' kali ', '÷': ' bagi ', '€': ' euro ', '$': ' dolar ', '&': ' dan ' },
      abbr: { 'Dr.': 'Dokter', 'Prof.': 'Profesor', 'km': 'kilometer', 'kg': 'kilogram' },
    },
    ms: {
      symbols: { '<=': ' kurang atau sama dengan ', '>=': ' lebih atau sama dengan ', '!=': ' tidak sama dengan ', '<': ' kurang daripada ', '>': ' lebih daripada ', '=': ' sama dengan ', '%': ' peratus ', '°C': ' darjah Celsius ', '°': ' darjah ', '+': ' tambah ', '×': ' darab ', '÷': ' bahagi ', '€': ' euro ', '$': ' dolar ', '&': ' dan ' },
      abbr: { 'Dr.': 'Doktor', 'Prof.': 'Profesor', 'km': 'kilometer', 'kg': 'kilogram' },
    },
    vi: {
      symbols: { '<=': ' nhỏ hơn hoặc bằng ', '>=': ' lớn hơn hoặc bằng ', '!=': ' khác ', '<': ' nhỏ hơn ', '>': ' lớn hơn ', '=': ' bằng ', '%': ' phần trăm ', '°C': ' độ C ', '°': ' độ ', '+': ' cộng ', '×': ' nhân ', '÷': ' chia ', '€': ' euro ', '$': ' đô la ', '&': ' và ' },
      abbr: { 'km': 'ki-lô-mét', 'kg': 'ki-lô-gam' },
    },
    th: {
      symbols: { '<=': ' น้อยกว่าหรือเท่ากับ ', '>=': ' มากกว่าหรือเท่ากับ ', '!=': ' ไม่เท่ากับ ', '<': ' น้อยกว่า ', '>': ' มากกว่า ', '=': ' เท่ากับ ', '%': ' เปอร์เซ็นต์ ', '°C': ' องศาเซลเซียส ', '°': ' องศา ', '+': ' บวก ', '×': ' คูณ ', '÷': ' หาร ', '€': ' ยูโร ', '$': ' ดอลลาร์ ', '&': ' และ ' },
      abbr: { 'km': 'กิโลเมตร', 'kg': 'กิโลกรัม' },
    },
    pl: {
      symbols: { '<=': ' mniejsze lub równe ', '>=': ' większe lub równe ', '!=': ' różne od ', '<': ' mniejsze niż ', '>': ' większe niż ', '=': ' równa się ', '%': ' procent ', '°C': ' stopni Celsjusza ', '°': ' stopni ', '+': ' plus ', '×': ' razy ', '÷': ' podzielić przez ', '€': ' euro ', '$': ' dolarów ', '&': ' i ' },
      abbr: { 'Dr.': 'Doktor', 'Prof.': 'Profesor', 'np.': 'na przykład', 'itd.': 'i tak dalej', 'km': 'kilometrów', 'kg': 'kilogramów' },
    },
    uk: {
      symbols: { '<=': ' менше або дорівнює ', '>=': ' більше або дорівнює ', '!=': ' не дорівнює ', '<': ' менше ', '>': ' більше ', '=': ' дорівнює ', '%': ' відсотків ', '°C': ' градусів Цельсія ', '°': ' градусів ', '+': ' плюс ', '×': ' помножити на ', '÷': ' поділити на ', '€': ' євро ', '$': ' доларів ', '&': ' і ' },
      abbr: { 'Др.': 'Доктор', 'Проф.': 'Професор', 'км': 'кілометрів', 'кг': 'кілограмів' },
    },
    cs: {
      symbols: { '<=': ' menší nebo rovno ', '>=': ' větší nebo rovno ', '!=': ' nerovná se ', '<': ' menší než ', '>': ' větší než ', '=': ' rovná se ', '%': ' procent ', '°C': ' stupňů Celsia ', '°': ' stupňů ', '+': ' plus ', '×': ' krát ', '÷': ' děleno ', '€': ' eur ', '$': ' dolarů ', '&': ' a ' },
      abbr: { 'Dr.': 'Doktor', 'Prof.': 'Profesor', 'např.': 'například', 'km': 'kilometrů', 'kg': 'kilogramů' },
    },
    sk: {
      symbols: { '<=': ' menšie alebo rovné ', '>=': ' väčšie alebo rovné ', '!=': ' nerovná sa ', '<': ' menšie ako ', '>': ' väčšie ako ', '=': ' rovná sa ', '%': ' percent ', '°C': ' stupňov Celzia ', '°': ' stupňov ', '+': ' plus ', '×': ' krát ', '÷': ' delené ', '€': ' eur ', '$': ' dolárov ', '&': ' a ' },
      abbr: { 'Dr.': 'Doktor', 'Prof.': 'Profesor', 'napr.': 'napríklad', 'km': 'kilometrov', 'kg': 'kilogramov' },
    },
    hu: {
      symbols: { '<=': ' kisebb vagy egyenlő ', '>=': ' nagyobb vagy egyenlő ', '!=': ' nem egyenlő ', '<': ' kisebb mint ', '>': ' nagyobb mint ', '=': ' egyenlő ', '%': ' százalék ', '°C': ' Celsius-fok ', '°': ' fok ', '+': ' plusz ', '×': ' szorozva ', '÷': ' osztva ', '€': ' euró ', '$': ' dollár ', '&': ' és ' },
      abbr: { 'Dr.': 'Doktor', 'Prof.': 'Professzor', 'pl.': 'például', 'stb.': 'és így tovább', 'km': 'kilométer', 'kg': 'kilogramm' },
    },
    ro: {
      symbols: { '<=': ' mai mic sau egal cu ', '>=': ' mai mare sau egal cu ', '!=': ' diferit de ', '<': ' mai mic decât ', '>': ' mai mare decât ', '=': ' egal cu ', '%': ' la sută ', '°C': ' grade Celsius ', '°': ' grade ', '+': ' plus ', '×': ' ori ', '÷': ' împărțit la ', '€': ' euro ', '$': ' dolari ', '&': ' și ' },
      abbr: { 'Dr.': 'Doctor', 'Prof.': 'Profesor', 'etc.': 'et cetera', 'km': 'kilometri', 'kg': 'kilograme' },
    },
    bg: {
      symbols: { '<=': ' по-малко или равно на ', '>=': ' по-голямо или равно на ', '!=': ' различно от ', '<': ' по-малко от ', '>': ' по-голямо от ', '=': ' равно на ', '%': ' процента ', '°C': ' градуса по Целзий ', '°': ' градуса ', '+': ' плюс ', '×': ' по ', '÷': ' делено на ', '€': ' евро ', '$': ' долара ', '&': ' и ' },
      abbr: { 'Д-р': 'Доктор', 'Проф.': 'Професор', 'км': 'километра', 'кг': 'килограма' },
    },
    el: {
      symbols: { '<=': ' μικρότερο ή ίσο ', '>=': ' μεγαλύτερο ή ίσο ', '!=': ' διάφορο ', '<': ' μικρότερο από ', '>': ' μεγαλύτερο από ', '=': ' ίσο με ', '%': ' τοις εκατό ', '°C': ' βαθμοί Κελσίου ', '°': ' βαθμοί ', '+': ' συν ', '×': ' επί ', '÷': ' δια ', '€': ' ευρώ ', '$': ' δολάρια ', '&': ' και ' },
      abbr: { 'Δρ.': 'Δόκτωρ', 'κλπ.': 'και λοιπά', 'km': 'χιλιόμετρα', 'kg': 'κιλά' },
    },
    sv: {
      symbols: { '<=': ' mindre än eller lika med ', '>=': ' större än eller lika med ', '!=': ' inte lika med ', '<': ' mindre än ', '>': ' större än ', '=': ' lika med ', '%': ' procent ', '°C': ' grader Celsius ', '°': ' grader ', '+': ' plus ', '×': ' gånger ', '÷': ' delat med ', '€': ' euro ', '$': ' dollar ', '&': ' och ' },
      abbr: { 'Dr.': 'Doktor', 'Prof.': 'Professor', 't.ex.': 'till exempel', 'osv.': 'och så vidare', 'km': 'kilometer', 'kg': 'kilogram' },
    },
    no: {
      symbols: { '<=': ' mindre enn eller lik ', '>=': ' større enn eller lik ', '!=': ' ikke lik ', '<': ' mindre enn ', '>': ' større enn ', '=': ' er lik ', '%': ' prosent ', '°C': ' grader Celsius ', '°': ' grader ', '+': ' pluss ', '×': ' ganger ', '÷': ' delt på ', '€': ' euro ', '$': ' dollar ', '&': ' og ' },
      abbr: { 'Dr.': 'Doktor', 'Prof.': 'Professor', 'f.eks.': 'for eksempel', 'osv.': 'og så videre', 'km': 'kilometer', 'kg': 'kilogram' },
    },
    da: {
      symbols: { '<=': ' mindre end eller lig med ', '>=': ' større end eller lig med ', '!=': ' ikke lig med ', '<': ' mindre end ', '>': ' større end ', '=': ' lig med ', '%': ' procent ', '°C': ' grader Celsius ', '°': ' grader ', '+': ' plus ', '×': ' gange ', '÷': ' divideret med ', '€': ' euro ', '$': ' dollar ', '&': ' og ' },
      abbr: { 'Dr.': 'Doktor', 'Prof.': 'Professor', 'f.eks.': 'for eksempel', 'osv.': 'og så videre', 'km': 'kilometer', 'kg': 'kilogram' },
    },
    fi: {
      symbols: { '<=': ' pienempi tai yhtä suuri kuin ', '>=': ' suurempi tai yhtä suuri kuin ', '!=': ' eri suuri kuin ', '<': ' pienempi kuin ', '>': ' suurempi kuin ', '=': ' yhtä suuri kuin ', '%': ' prosenttia ', '°C': ' astetta celsiusta ', '°': ' astetta ', '+': ' plus ', '×': ' kertaa ', '÷': ' jaettuna ', '€': ' euroa ', '$': ' dollaria ', '&': ' ja ' },
      abbr: { 'Tri': 'Tohtori', 'Prof.': 'Professori', 'esim.': 'esimerkiksi', 'jne.': 'ja niin edelleen', 'km': 'kilometriä', 'kg': 'kilogrammaa' },
    },
    hr: {
      symbols: { '<=': ' manje ili jednako ', '>=': ' veće ili jednako ', '!=': ' nije jednako ', '<': ' manje od ', '>': ' veće od ', '=': ' jednako ', '%': ' posto ', '°C': ' stupnjeva Celzija ', '°': ' stupnjeva ', '+': ' plus ', '×': ' puta ', '÷': ' podijeljeno s ', '€': ' eura ', '$': ' dolara ', '&': ' i ' },
      abbr: { 'Dr.': 'Doktor', 'Prof.': 'Profesor', 'npr.': 'na primjer', 'itd.': 'i tako dalje', 'km': 'kilometara', 'kg': 'kilograma' },
    },
    sr: {
      symbols: { '<=': ' мање или једнако ', '>=': ' веће или једнако ', '!=': ' није једнако ', '<': ' мање од ', '>': ' веће од ', '=': ' једнако ', '%': ' посто ', '°C': ' степени Целзијуса ', '°': ' степени ', '+': ' плус ', '×': ' пута ', '÷': ' подељено са ', '€': ' евра ', '$': ' долара ', '&': ' и ' },
      abbr: { 'Др': 'Доктор', 'Проф.': 'Професор', 'нпр.': 'на пример', 'итд.': 'и тако даље', 'km': 'километара', 'kg': 'килограма' },
    },
    sl: {
      symbols: { '<=': ' manjše ali enako ', '>=': ' večje ali enako ', '!=': ' ni enako ', '<': ' manjše od ', '>': ' večje od ', '=': ' enako ', '%': ' odstotkov ', '°C': ' stopinj Celzija ', '°': ' stopinj ', '+': ' plus ', '×': ' krat ', '÷': ' deljeno z ', '€': ' evrov ', '$': ' dolarjev ', '&': ' in ' },
      abbr: { 'Dr.': 'Doktor', 'Prof.': 'Profesor', 'npr.': 'na primer', 'itd.': 'in tako dalje', 'km': 'kilometrov', 'kg': 'kilogramov' },
    },
    lt: {
      symbols: { '<=': ' mažiau arba lygu ', '>=': ' daugiau arba lygu ', '!=': ' nelygu ', '<': ' mažiau nei ', '>': ' daugiau nei ', '=': ' lygu ', '%': ' procentų ', '°C': ' laipsnių Celsijaus ', '°': ' laipsnių ', '+': ' plius ', '×': ' kart ', '÷': ' padalinta iš ', '€': ' eurų ', '$': ' dolerių ', '&': ' ir ' },
      abbr: { 'Dr.': 'Daktaras', 'Prof.': 'Profesorius', 'pvz.': 'pavyzdžiui', 'km': 'kilometrų', 'kg': 'kilogramų' },
    },
    lv: {
      symbols: { '<=': ' mazāks vai vienāds ar ', '>=': ' lielāks vai vienāds ar ', '!=': ' nav vienāds ar ', '<': ' mazāks par ', '>': ' lielāks par ', '=': ' vienāds ar ', '%': ' procenti ', '°C': ' grādi pēc Celsija ', '°': ' grādi ', '+': ' plus ', '×': ' reiz ', '÷': ' dalīts ar ', '€': ' eiro ', '$': ' dolāri ', '&': ' un ' },
      abbr: { 'Dr.': 'Doktors', 'Prof.': 'Profesors', 'piem.': 'piemēram', 'utt.': 'un tā tālāk', 'km': 'kilometri', 'kg': 'kilogrami' },
    },
    et: {
      symbols: { '<=': ' väiksem või võrdne ', '>=': ' suurem või võrdne ', '!=': ' ei võrdu ', '<': ' väiksem kui ', '>': ' suurem kui ', '=': ' võrdub ', '%': ' protsenti ', '°C': ' kraadi Celsiuse järgi ', '°': ' kraadi ', '+': ' pluss ', '×': ' korda ', '÷': ' jagatud ', '€': ' eurot ', '$': ' dollarit ', '&': ' ja ' },
      abbr: { 'Dr.': 'Doktor', 'Prof.': 'Professor', 'nt': 'näiteks', 'jne': 'ja nii edasi', 'km': 'kilomeetrit', 'kg': 'kilogrammi' },
    },
    ca: {
      symbols: { '<=': ' menor o igual que ', '>=': ' major o igual que ', '!=': ' diferent de ', '<': ' menor que ', '>': ' major que ', '=': ' igual a ', '%': ' per cent ', '°C': ' graus Celsius ', '°': ' graus ', '+': ' més ', '×': ' per ', '÷': ' dividit per ', '€': ' euros ', '$': ' dòlars ', '&': ' i ' },
      abbr: { 'Dr.': 'Doctor', 'Prof.': 'Professor', 'etc.': 'etcètera', 'km': 'quilòmetres', 'kg': 'quilograms' },
    },
    gl: {
      symbols: { '<=': ' menor ou igual ca ', '>=': ' maior ou igual ca ', '!=': ' distinto de ', '<': ' menor ca ', '>': ' maior ca ', '=': ' igual a ', '%': ' por cento ', '°C': ' graos Celsius ', '°': ' graos ', '+': ' máis ', '×': ' por ', '÷': ' dividido por ', '€': ' euros ', '$': ' dólares ', '&': ' e ' },
      abbr: { 'Dr.': 'Doutor', 'Prof.': 'Profesor', 'etc.': 'etcétera', 'km': 'quilómetros', 'kg': 'quilogramos' },
    },
    eu: {
      symbols: { '<=': ' txikiago edo berdin ', '>=': ' handiago edo berdin ', '!=': ' ez da berdin ', '<': ' baino txikiagoa ', '>': ' baino handiagoa ', '=': ' berdin ', '%': ' ehuneko ', '°C': ' gradu Celsius ', '°': ' gradu ', '+': ' gehi ', '×': ' bider ', '÷': ' zati ', '€': ' euro ', '$': ' dolar ', '&': ' eta ' },
      abbr: { 'Dr.': 'Doktorea', 'Prof.': 'Irakaslea', 'etab.': 'eta abar', 'km': 'kilometro', 'kg': 'kilogramo' },
    },
    af: {
      symbols: { '<=': ' kleiner as of gelyk aan ', '>=': ' groter as of gelyk aan ', '!=': ' nie gelyk aan ', '<': ' kleiner as ', '>': ' groter as ', '=': ' is gelyk aan ', '%': ' persent ', '°C': ' grade Celsius ', '°': ' grade ', '+': ' plus ', '×': ' maal ', '÷': ' gedeel deur ', '€': ' euro ', '$': ' dollar ', '&': ' en ' },
      abbr: { 'Dr.': 'Dokter', 'Prof.': 'Professor', 'ens.': 'ensovoorts', 'bv.': 'byvoorbeeld', 'km': 'kilometer', 'kg': 'kilogram' },
    },
    sw: {
      symbols: { '<=': ' ndogo au sawa na ', '>=': ' kubwa au sawa na ', '!=': ' si sawa na ', '<': ' ndogo kuliko ', '>': ' kubwa kuliko ', '=': ' sawa na ', '%': ' asilimia ', '°C': ' nyuzi joto Selsiasi ', '°': ' nyuzi ', '+': ' jumlisha ', '×': ' mara ', '÷': ' gawanya kwa ', '€': ' yuro ', '$': ' dola ', '&': ' na ' },
      abbr: { 'Dkt.': 'Daktari', 'Prof.': 'Profesa', 'n.k.': 'na kadhalika', 'km': 'kilomita', 'kg': 'kilogramu' },
    },
    ta: {
      symbols: { '<=': ' குறைவு அல்லது சமம் ', '>=': ' அதிகம் அல்லது சமம் ', '!=': ' சமமில்லை ', '<': ' விடக் குறைவு ', '>': ' விட அதிகம் ', '=': ' சமம் ', '%': ' சதவீதம் ', '°C': ' டிகிரி செல்சியஸ் ', '°': ' டிகிரி ', '+': ' கூட்டல் ', '×': ' பெருக்கல் ', '÷': ' வகுத்தல் ', '€': ' யூரோ ', '$': ' டாலர் ', '&': ' மற்றும் ' },
      abbr: { 'km': 'கிலோமீட்டர்', 'kg': 'கிலோகிராம்' },
    },
    te: {
      symbols: { '<=': ' తక్కువ లేదా సమానం ', '>=': ' ఎక్కువ లేదా సమానం ', '!=': ' సమానం కాదు ', '<': ' కంటే తక్కువ ', '>': ' కంటే ఎక్కువ ', '=': ' సమానం ', '%': ' శాతం ', '°C': ' డిగ్రీల సెల్సియస్ ', '°': ' డిగ్రీలు ', '+': ' ప్లస్ ', '×': ' గుణకారం ', '÷': ' భాగాహారం ', '€': ' యూరో ', '$': ' డాలర్ ', '&': ' మరియు ' },
      abbr: { 'km': 'కిలోమీటర్లు', 'kg': 'కిలోగ్రాములు' },
    },
    az: {
      symbols: { '<=': ' kiçik və ya bərabərdir ', '>=': ' böyük və ya bərabərdir ', '!=': ' bərabər deyil ', '<': ' kiçikdir ', '>': ' böyükdür ', '=': ' bərabərdir ', '%': ' faiz ', '°C': ' dərəcə Selsi ', '°': ' dərəcə ', '+': ' üstəgəl ', '×': ' vur ', '÷': ' böl ', '€': ' avro ', '$': ' dollar ', '₼': ' manat ', '&': ' və ' },
      abbr: { 'Dr.': 'Doktor', 'Prof.': 'Professor', 'və s.': 'və sairə', 'km': 'kilometr', 'kg': 'kiloqram' },
    },
  };

  const state = {
    config: Object.assign({}, DEFAULT_CONFIG),
    items: [],
    activeIndex: -1,
    activeMode: false,
    speaking: false,
    paused: false,
    unlocked: false,
    viewportMode: false,
    readSet: new WeakSet(),
    tabCount: 0,
    tabTimer: null,
    voices: [],
    selectedVoice: null,
    listeners: Object.create(null),
    chunkQueue: [],
    chunkIndex: 0,
    sessionId: 0,
    keepAliveTimer: null,
    hoverTimer: null,
    scrollTimer: null,
    observeTimer: null,
    observer: null,
    langObserver: null,
    pendingHoverEl: null,
    lastHoveredEl: null,
    widgetRoot: null,
    shadow: null,
    pageStyle: null,
    initialized: false,
  };

  const isSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined';

  const isTouchDevice =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches &&
    !window.matchMedia('(hover: hover)').matches;

  const hasFineHover =
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function' ||
    window.matchMedia('(hover: hover)').matches;

  function getLangKey(langStr) {
    const raw = (langStr || state.config.lang || 'tr').toLowerCase();
    let short = raw.split('-')[0];
    if (short === 'nb' || short === 'nn') short = 'no';
    return I18N[short] ? short : 'en';
  }

  function t(key, langStr) {
    const k = getLangKey(langStr);
    return (I18N[k] && I18N[k][key]) || I18N.en[key] || key;
  }

  function emit(event, payload) {
    const list = state.listeners[event];
    if (!list || !list.length) return;
    list.slice().forEach((fn) => {
      try {
        fn(payload);
      } catch (err) {
        console.error('[EchoDOM] Event listener error:', err);
      }
    });
  }

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  // URL ve e-postaları sembol dönüşümünden koruyarak 10 dilde doğal okunuşa çevirir
  function normalizePronunciation(text, langStr) {
    if (!text || !state.config.smartPronunciation) return text;

    const dict = PRONUNCIATIONS[getLangKey(langStr)] || PRONUNCIATIONS.en;
    const atWord = (dict.symbols && dict.symbols['@']) || ' at ';
    const placeholders = [];

    // 0. URL ve e-postaları geçici olarak koruma altına al
    let out = text.replace(/https?:\/\/([^\s/]+)[^\s]*/gi, (_, domain) => {
      const idx = placeholders.push(domain.replace(/^www\./i, '')) - 1;
      return ` __EDTOKEN${idx}__ `;
    });
    out = out.replace(/\b([a-zA-Z0-9._%+-]+)@([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})\b/g, (_, user, host) => {
      const idx = placeholders.push(`${user}${atWord}${host}`) - 1;
      return ` __EDTOKEN${idx}__ `;
    });

    // 1. Kullanıcı tanımlı özel sözlük
    if (state.config.pronunciations && typeof state.config.pronunciations === 'object') {
      Object.keys(state.config.pronunciations).forEach((k) => {
        if (!k) return;
        const re = new RegExp(escapeRegex(k), 'g');
        out = out.replace(re, ' ' + state.config.pronunciations[k] + ' ');
      });
    }

    // 2. Kısaltmalar
    if (dict.abbr) {
      const abbrKeys = Object.keys(dict.abbr).sort((a, b) => b.length - a.length);
      abbrKeys.forEach((abbr) => {
        const re = new RegExp('(^|\\s)' + escapeRegex(abbr) + '(?=\\s|$|[.,;!?])', 'g');
        out = out.replace(re, '$1' + dict.abbr[abbr]);
      });
    }

    // 3. Semboller
    if (dict.symbols) {
      const symKeys = Object.keys(dict.symbols).sort((a, b) => b.length - a.length);
      symKeys.forEach((sym) => {
        const re = new RegExp(escapeRegex(sym), 'g');
        out = out.replace(re, dict.symbols[sym]);
      });
    }

    // 4. Korunan URL / e-posta tokenlarını geri koy
    out = out.replace(/__EDTOKEN(\d+)__/g, (_, i) => placeholders[Number(i)] || '');

    return out.replace(/\s+/g, ' ').trim();
  }

  function loadPreferences() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (typeof saved.rate === 'number') state.config.rate = clamp(saved.rate, 0.5, 2.0);
      if (typeof saved.pitch === 'number') state.config.pitch = clamp(saved.pitch, 0.5, 2.0);
      if (typeof saved.voiceName === 'string') state.config.voiceName = saved.voiceName;
      if (typeof saved.enabled === 'boolean') state.activeMode = saved.enabled;
      if (typeof saved.characterShortcuts === 'boolean') {
        state.config.characterShortcuts = saved.characterShortcuts;
      }
      if (typeof saved.textScale === 'number') {
        state.config.textScale = clamp(saved.textScale, 1.0, 1.5);
      }
    } catch (_) {
      // Ignore storage errors
    }
  }

  function savePreferences() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          rate: state.config.rate,
          pitch: state.config.pitch,
          voiceName: state.selectedVoice ? state.selectedVoice.name : state.config.voiceName,
          enabled: state.activeMode,
          characterShortcuts: state.config.characterShortcuts,
          textScale: state.config.textScale,
        })
      );
    } catch (_) {
      // Ignore storage errors
    }
  }

  function readScriptAttributes() {
    const scriptEl =
      document.currentScript ||
      document.querySelector('script[src*="echodom"]');
    if (!scriptEl) return {};

    const d = scriptEl.dataset || {};
    const parsed = {};
    if (d.lang) parsed.lang = d.lang;
    if (d.rate) parsed.rate = clamp(parseFloat(d.rate) || 1.0, 0.5, 2.0);
    if (d.pitch) parsed.pitch = clamp(parseFloat(d.pitch) || 1.0, 0.5, 2.0);
    if (d.autoWidget !== undefined) parsed.autoWidget = d.autoWidget !== 'false';
    if (d.position) parsed.position = d.position;
    if (d.offsetX) parsed.offsetX = d.offsetX;
    if (d.offsetY) parsed.offsetY = d.offsetY;
    if (d.theme) parsed.theme = d.theme;
    if (d.autoActive !== undefined) parsed.autoActive = d.autoActive === 'true';
    if (d.autoStart !== undefined) parsed.autoStartOnFirstClick = d.autoStart === 'true';
    if (d.doubleTab !== undefined) parsed.activateOnDoubleTab = d.doubleTab === 'true';
    if (d.characterShortcuts !== undefined) parsed.characterShortcuts = d.characterShortcuts !== 'false';
    if (d.leafDivs !== undefined) parsed.includeLeafDivs = d.leafDivs !== 'false';
    if (d.skipLink !== undefined) parsed.autoSkipLink = d.skipLink !== 'false';
    if (d.liveAnnouncements !== undefined) parsed.liveAnnouncements = d.liveAnnouncements !== 'false';
    if (d.audit !== undefined) parsed.autoAudit = d.audit === 'true';
    if (d.pauseOnTabHide !== undefined) parsed.pauseOnTabHide = d.pauseOnTabHide !== 'false';
    if (d.hoverToRead !== undefined) parsed.hoverToRead = d.hoverToRead !== 'false';
    if (d.focusToRead !== undefined) parsed.focusToRead = d.focusToRead !== 'false';
    if (d.formGuidance !== undefined) parsed.formGuidance = d.formGuidance !== 'false';
    if (d.autoObserve !== undefined) parsed.autoObserve = d.autoObserve !== 'false';
    if (d.smartPronunciation !== undefined) parsed.smartPronunciation = d.smartPronunciation !== 'false';
    if (d.hoverDelay) parsed.hoverDelay = Math.max(0, parseInt(d.hoverDelay, 10) || 300);
    if (d.announceTypes !== undefined) parsed.announceTypes = d.announceTypes !== 'false';
    if (d.autoScroll !== undefined) parsed.autoScroll = d.autoScroll !== 'false';
    if (d.highlight !== undefined) parsed.highlight = d.highlight !== 'false';
    if (d.keyboardShortcuts !== undefined) parsed.keyboardShortcuts = d.keyboardShortcuts !== 'false';
    if (d.selector) parsed.selector = d.selector;
    if (d.ignore) parsed.ignoreSelector = d.ignore;
    if (d.voice) parsed.voiceName = d.voice;
    if (d.modes !== undefined) parsed.modes = d.modes;
    if (d.manual === 'true') parsed.manual = true;
    return parsed;
  }

  const MODE_KEY_MAP = {
    viewport: 'viewportReading',
    hover: 'hoverToRead',
    focus: 'focusToRead',
    forms: 'formGuidance',
    keyboard: 'keyboardShortcuts',
    observe: 'autoObserve',
    pronunciation: 'smartPronunciation',
    widget: 'autoWidget',
    highlight: 'highlight',
    scroll: 'autoScroll',
    skipLink: 'autoSkipLink',
    live: 'liveAnnouncements',
    zoom: 'textZoom',
  };

  function applyModes(modesInput) {
    if (modesInput === undefined || modesInput === null) return getModes();

    if (modesInput === false || modesInput === 'none' || modesInput === 'false') {
      Object.values(MODE_KEY_MAP).forEach((cfgKey) => {
        state.config[cfgKey] = false;
      });
    } else if (modesInput === true || modesInput === 'all' || modesInput === 'true') {
      Object.values(MODE_KEY_MAP).forEach((cfgKey) => {
        state.config[cfgKey] = true;
      });
    } else if (typeof modesInput === 'string' || Array.isArray(modesInput)) {
      const list = (Array.isArray(modesInput) ? modesInput : modesInput.split(','))
        .map((s) => String(s).trim().toLowerCase())
        .filter(Boolean);
      const allowed = new Set(list);
      Object.keys(MODE_KEY_MAP).forEach((modeName) => {
        state.config[MODE_KEY_MAP[modeName]] = allowed.has(modeName);
      });
    } else if (typeof modesInput === 'object') {
      Object.keys(modesInput).forEach((modeName) => {
        const cfgKey = MODE_KEY_MAP[modeName.toLowerCase()];
        if (cfgKey && typeof modesInput[modeName] === 'boolean') {
          state.config[cfgKey] = modesInput[modeName];
        }
      });
    }

    if (state.widgetRoot) {
      state.widgetRoot.style.display = state.config.autoWidget ? '' : 'none';
    } else if (state.initialized && state.config.autoWidget) {
      createWidget();
    }
    if (!state.config.highlight) {
      clearHighlight();
    }
    if (state.initialized) {
      syncFormTabStops(state.activeMode && state.config.formGuidance);
    }
    return getModes();
  }

  function getModes() {
    const out = {};
    Object.keys(MODE_KEY_MAP).forEach((modeName) => {
      out[modeName] = Boolean(state.config[MODE_KEY_MAP[modeName]]);
    });
    return out;
  }

  function isVisible(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.closest('#' + WIDGET_ID)) return false;
    if (state.config.ignoreSelector && el.closest(state.config.ignoreSelector)) {
      return false;
    }
    const style = window.getComputedStyle(el);
    if (
      style.display === 'none' ||
      style.visibility === 'hidden' ||
      parseFloat(style.opacity) === 0
    ) {
      return false;
    }
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function isInViewport(el) {
    if (!isVisible(el)) return false;
    const rect = el.getBoundingClientRect();
    const vh = window.innerHeight || document.documentElement.clientHeight;
    const vw = window.innerWidth || document.documentElement.clientWidth;
    return rect.bottom > 10 && rect.top < vh - 10 && rect.right > 0 && rect.left < vw;
  }

  function isFormControl(el) {
    if (!el || el.nodeType !== 1) return false;
    const tag = el.tagName.toLowerCase();
    if (tag === 'textarea' || tag === 'select') return true;
    if (tag === 'input') {
      const type = (el.getAttribute('type') || 'text').toLowerCase();
      return type !== 'hidden' && type !== 'submit' && type !== 'button' && type !== 'reset';
    }
    return false;
  }

  function getFormLabelText(el) {
    if (!el) return '';
    // 1. aria-label veya aria-labelledby
    const ariaLabel = el.getAttribute('aria-label');
    if (ariaLabel && ariaLabel.trim()) return ariaLabel.trim();

    const labelledBy = el.getAttribute('aria-labelledby');
    if (labelledBy) {
      const parts = labelledBy
        .split(/\s+/)
        .map((id) => {
          const ref = document.getElementById(id);
          return ref ? (ref.innerText || ref.textContent || '').trim() : '';
        })
        .filter(Boolean);
      if (parts.length) return parts.join(' ');
    }

    // 2. el.labels veya <label for="id"> veya kapsayıcı <label>
    if (el.labels && el.labels.length) {
      const lbl = Array.from(el.labels)
        .map((l) => (l.innerText || l.textContent || '').trim())
        .filter(Boolean)
        .join(' ');
      if (lbl) return lbl;
    }
    if (el.id) {
      const explicit = document.querySelector(`label[for="${CSS.escape ? CSS.escape(el.id) : el.id}"]`);
      if (explicit) {
        const txt = (explicit.innerText || explicit.textContent || '').trim();
        if (txt) return txt;
      }
    }
    const parentLabel = el.closest('label');
    if (parentLabel) {
      const clone = parentLabel.cloneNode(true);
      clone.querySelectorAll('input, textarea, select').forEach((c) => c.remove());
      const txt = (clone.innerText || clone.textContent || '').trim();
      if (txt) return txt;
    }

    // 3. placeholder, title veya name
    return (
      el.getAttribute('placeholder') ||
      el.getAttribute('title') ||
      el.getAttribute('name') ||
      ''
    ).trim();
  }

  // Form alanları için 10 dilde açıklayıcı rehber metni üretir (ör: "E-posta adresi, kutusuna yazabilirsiniz")
  function buildFormAnnouncement(el, elLang) {
    const tag = el.tagName.toLowerCase();
    const inputType = (el.getAttribute('type') || 'text').toLowerCase();
    const rawLabel = getFormLabelText(el) || t('formField', elLang);
    const label = normalizePronunciation(rawLabel, elLang);

    if (tag === 'select') {
      const selectedOpt = el.options && el.options[el.selectedIndex];
      const valText = selectedOpt ? (selectedOpt.text || '').trim() : '';
      const valPart = valText ? `, ${t('currentValue', elLang)}: ${valText}` : '';
      return `${label}, ${t('selectPrompt', elLang)}${valPart}`;
    }

    if (inputType === 'checkbox' || inputType === 'radio') {
      const kind = inputType === 'checkbox' ? t('checkboxLabel', elLang) : t('radioLabel', elLang);
      const stateText = el.checked ? t('checked', elLang) : t('unchecked', elLang);
      return `${label}, ${kind}, ${stateText}`;
    }

    if (inputType === 'password') {
      const len = (el.value || '').length;
      const valPart = len > 0 ? `, ${len} ${t('charsEntered', elLang)}` : '';
      return `${label}, ${t('passwordPrompt', elLang)}${valPart}`;
    }

    // Metin / e-posta / telefon / sayı / textarea kutuları
    const val = (el.value || '').trim();
    const valPart = val ? `, ${t('currentValue', elLang)}: ${normalizePronunciation(val, elLang)}` : '';
    return `${label} ${t('typePrompt', elLang)}${valPart}`;
  }

  const BLOCK_CHILD_SELECTOR =
    'p, h1, h2, h3, h4, h5, h6, ul, ol, li, table, section, article, main, aside, header, footer, nav, form, blockquote, div';

  function isLeafTextDiv(el) {
    if (!el || el.nodeType !== 1 || el.tagName.toLowerCase() !== 'div') return false;
    if (el.id === WIDGET_ID || el.closest('#' + WIDGET_ID)) return false;
    if (el.querySelector(BLOCK_CHILD_SELECTOR)) return false;
    const nodes = el.childNodes;
    if (!nodes || !nodes.length) return false;
    for (let i = 0; i < nodes.length; i++) {
      if (nodes[i].nodeType === 3 && nodes[i].nodeValue && nodes[i].nodeValue.trim()) {
        return true;
      }
    }
    return false;
  }

  function getReadableMatch(target) {
    if (!target || target.nodeType !== 1) return null;
    if (target.closest('#' + WIDGET_ID)) return null;
    const combined = [
      state.config.interactiveSelector,
      state.config.selector,
      'label',
      'img[alt]',
    ]
      .filter(Boolean)
      .join(', ');
    const match = target.closest(combined);
    if (match && isVisible(match)) return match;

    if (state.config.includeLeafDivs) {
      const div = target.closest('div');
      if (div && isLeafTextDiv(div) && isVisible(div)) return div;
    }
    return null;
  }

  function getTableHeaderForCell(td) {
    if (!td || td.tagName.toLowerCase() !== 'td') return '';
    const table = td.closest('table');
    if (!table) return '';
    const idx = td.cellIndex;
    if (typeof idx !== 'number' || idx < 0) return '';

    const headerRow =
      table.querySelector('thead tr') ||
      table.querySelector('tr');
    if (!headerRow) return '';

    const cells = headerRow.children;
    if (!cells || idx >= cells.length) return '';
    const th = cells[idx];
    if (!th || th === td || th.tagName.toLowerCase() !== 'th') return '';
    return (th.innerText || th.textContent || '').replace(/\s+/g, ' ').trim();
  }

  // Yazısız ikon linkler (<a href="/iletisim"><svg>...</svg></a>) için anlamlı isim kurtarma
  function extractFallbackLinkName(el) {
    if (!el || el.tagName.toLowerCase() !== 'a') return '';
    const href = (el.getAttribute('href') || '').trim();
    if (!href || href === '#' || /^javascript:/i.test(href)) return '';
    if (/^mailto:/i.test(href)) return href.replace(/^mailto:/i, '').split('?')[0];
    if (/^tel:/i.test(href)) return href.replace(/^tel:/i, '');

    try {
      const cleaned = href.split('#')[0].split('?')[0].replace(/\/+$/, '');
      const noOrigin = cleaned.replace(/^https?:\/\/[^/]+/i, '');
      const target = noOrigin || cleaned.replace(/^https?:\/\/(www\.)?/i, '');
      const human = decodeURIComponent(target)
        .replace(/\.(html?|php|aspx?|jsp)$/i, '')
        .replace(/[/\-_]+/g, ' ')
        .trim();
      return human;
    } catch (_) {
      return '';
    }
  }

  function getElementLang(el) {
    if (!el || !el.closest) return state.config.lang;
    const langHolder = el.closest('[lang]');
    return (langHolder && langHolder.getAttribute('lang')) || state.config.lang;
  }

  // data-echodom-words="en:Machine Learning, 10 < 20; de:Achtung" biçimini çözümler
  function parseWordsAttr(attrStr) {
    if (!attrStr || typeof attrStr !== 'string') return [];
    const rules = [];
    attrStr.split(';').forEach((group) => {
      const colonIdx = group.indexOf(':');
      if (colonIdx <= 0) return;
      const lang = group.slice(0, colonIdx).trim();
      const phrasesPart = group.slice(colonIdx + 1);
      if (!lang || !phrasesPart) return;
      phrasesPart.split(',').forEach((raw) => {
        const phrase = raw.trim();
        if (phrase) rules.push({ phrase, lang });
      });
    });
    // Uzun ifadeleri önce eşleştir (ör. "Machine Learning" > "Machine")
    rules.sort((a, b) => b.phrase.length - a.phrase.length);
    return rules;
  }

  function splitTextByWords(text, baseLang, wordRules) {
    if (!text) return [];
    if (!wordRules || !wordRules.length) {
      return [{ text, lang: baseLang }];
    }

    const pattern = wordRules
      .map((r) => {
        const esc = escapeRegex(r.phrase);
        const startsWord = /^[A-Za-z0-9_\u00C0-\u024F\u0400-\u04FF]/.test(r.phrase);
        const endsWord = /[A-Za-z0-9_\u00C0-\u024F\u0400-\u04FF]$/.test(r.phrase);
        return (startsWord ? '(?<![A-Za-z0-9_\\u00C0-\\u024F])' : '') +
          esc +
          (endsWord ? '(?![A-Za-z0-9_\\u00C0-\\u024F])' : '');
      })
      .join('|');

    const re = new RegExp(`(${pattern})`, 'g');
    const out = [];
    let lastIndex = 0;
    let m;

    while ((m = re.exec(text)) !== null) {
      if (m.index > lastIndex) {
        const before = text.slice(lastIndex, m.index).trim();
        if (before) out.push({ text: before, lang: baseLang });
      }
      const matched = m[0];
      const rule = wordRules.find((r) => r.phrase === matched);
      out.push({ text: matched, lang: rule ? rule.lang : baseLang });
      lastIndex = re.lastIndex;
    }

    if (lastIndex < text.length) {
      const rest = text.slice(lastIndex).trim();
      if (rest) out.push({ text: rest, lang: baseLang });
    }
    return out.length ? out : [{ text, lang: baseLang }];
  }

  function collectInlineSegments(rootEl, baseLang) {
    const rawPieces = [];

    function walk(node, currentLang) {
      if (!node) return;
      if (node.nodeType === 3) {
        const val = (node.nodeValue || '').replace(/\s+/g, ' ');
        if (val.trim()) rawPieces.push({ text: val, lang: currentLang });
        return;
      }
      if (node.nodeType !== 1) return;
      const tag = node.tagName.toLowerCase();
      if (tag === 'script' || tag === 'style' || tag === 'noscript' || tag === 'svg') return;
      if (node.getAttribute('aria-hidden') === 'true' || node.getAttribute('data-echodom-ignore') !== null) return;

      const nextLang = node.getAttribute('lang') || currentLang;
      if (tag === 'img') {
        const alt = (node.getAttribute('alt') || '').trim();
        if (alt) rawPieces.push({ text: ' ' + alt + ' ', lang: nextLang });
        return;
      }
      const children = node.childNodes;
      for (let i = 0; i < children.length; i++) {
        walk(children[i], nextLang);
      }
    }

    walk(rootEl, baseLang);

    // Aynı dildeki bitişik parçaları birleştir
    const merged = [];
    rawPieces.forEach((p) => {
      const txt = p.text;
      if (!txt.trim()) return;
      const prev = merged[merged.length - 1];
      if (prev && prev.lang === p.lang) {
        prev.text = (prev.text + ' ' + txt).replace(/\s+/g, ' ').trim();
      } else {
        merged.push({ text: txt.replace(/\s+/g, ' ').trim(), lang: p.lang });
      }
    });
    return merged;
  }

  function finalizeSegments(rawSegments, prefix, baseLang, wordRules) {
    const splitAll = [];
    rawSegments.forEach((seg) => {
      const parts = splitTextByWords(seg.text, seg.lang, wordRules);
      parts.forEach((p) => {
        const norm = normalizePronunciation(p.text, p.lang);
        if (norm) splitAll.push({ text: norm, lang: p.lang });
      });
    });

    if (!splitAll.length) return [];

    if (state.config.announceTypes && prefix) {
      if (splitAll[0].lang === baseLang) {
        splitAll[0].text = prefix + splitAll[0].text;
      } else {
        splitAll.unshift({ text: prefix.trim(), lang: baseLang });
      }
    }
    return splitAll;
  }

  function prepareElementText(el) {
    if (!el) return { text: '', type: 'text', lang: state.config.lang, segments: [] };

    const tag = el.tagName.toLowerCase();
    const elLang = getElementLang(el);

    if (state.config.formGuidance && isFormControl(el)) {
      const formTxt = buildFormAnnouncement(el, elLang);
      return {
        text: formTxt,
        type: 'form',
        lang: elLang,
        segments: formTxt ? [{ text: formTxt, lang: elLang }] : [],
      };
    }

    if (tag === 'label' && el.querySelector('input, textarea, select')) {
      const clone = el.cloneNode(true);
      clone.querySelectorAll('input, textarea, select').forEach((c) => c.remove());
      const lblTxt = (clone.innerText || clone.textContent || '').replace(/\s+/g, ' ').trim();
      const norm = lblTxt ? normalizePronunciation(lblTxt, elLang) : '';
      return {
        text: norm,
        type: 'label',
        lang: elLang,
        segments: norm ? [{ text: norm, lang: elLang }] : [],
      };
    }

    const wordsHolder = el.closest && el.closest('[data-echodom-words]');
    const wordRules = wordsHolder ? parseWordsAttr(wordsHolder.getAttribute('data-echodom-words')) : [];

    let rawText = '';
    let inlineSegs = null;
    if (tag === 'img') {
      rawText = el.getAttribute('alt') || el.getAttribute('title') || '';
    } else if (tag === 'input') {
      rawText = el.value || el.getAttribute('aria-label') || el.getAttribute('title') || '';
    } else if (el.getAttribute('aria-label')) {
      rawText = el.getAttribute('aria-label');
    } else if (el.querySelector && el.querySelector('[lang]') && el.childNodes && el.childNodes.length) {
      inlineSegs = collectInlineSegments(el, elLang);
      rawText = inlineSegs.map((s) => s.text).join(' ');
    } else {
      const childImgAlt =
        el.querySelector && el.querySelector('img[alt]')
          ? el.querySelector('img[alt]').getAttribute('alt')
          : '';
      rawText =
        el.innerText ||
        el.textContent ||
        childImgAlt ||
        el.getAttribute('title') ||
        '';
    }

    let cleanText = rawText.replace(/\s+/g, ' ').trim();
    if (!cleanText && tag === 'a') {
      cleanText = extractFallbackLinkName(el);
    }
    if (!cleanText) return { text: '', type: 'text', lang: elLang, segments: [] };

    let type = 'text';
    let prefix = '';

    if (/^h[1-6]$/.test(tag) || el.getAttribute('role') === 'heading') {
      type = 'heading';
      prefix = t('typeHeading', elLang) + ': ';
    } else if (tag === 'a') {
      type = 'link';
      prefix = t('typeLink', elLang) + ': ';
    } else if (
      tag === 'button' ||
      el.getAttribute('role') === 'button' ||
      (tag === 'input' && ['submit', 'button', 'reset'].includes((el.type || '').toLowerCase()))
    ) {
      type = 'button';
      prefix = t('typeButton', elLang) + ': ';
    } else if (tag === 'img') {
      type = 'image';
      prefix = t('typeImage', elLang) + ': ';
    } else if (tag === 'blockquote') {
      type = 'quote';
      prefix = t('typeQuote', elLang) + ': ';
    }

    if (tag === 'td' && state.config.announceTypes) {
      const colHeader = getTableHeaderForCell(el);
      if (colHeader) {
        const hdrPrefix = normalizePronunciation(colHeader, elLang) + ': ';
        const segs = finalizeSegments(
          inlineSegs || [{ text: cleanText, lang: elLang }],
          hdrPrefix,
          elLang,
          wordRules
        );
        return {
          text: segs.map((s) => s.text).join(' '),
          type: 'cell',
          lang: elLang,
          segments: segs,
        };
      }
    }

    const segments = finalizeSegments(
      inlineSegs || [{ text: cleanText, lang: elLang }],
      prefix,
      elLang,
      wordRules
    );
    return {
      text: segments.map((s) => s.text).join(' '),
      type,
      lang: elLang,
      segments,
    };
  }

  // Aktif modda form etiketlerini (<label>) ve özel kutuları Tab sırasına dahil eder:
  // 1. Tab -> Etiketi okur ("E-posta Adresi")
  // 2. Tab -> Kutunun içine girer ve rehberi okur ("E-posta Adresi kutusuna yazabilirsiniz")
  function syncFormTabStops(enable) {
    if (!document.body) return;
    if (!enable || !state.config.formGuidance) {
      document.querySelectorAll('[data-echodom-tab="true"]').forEach((el) => {
        el.removeAttribute('tabindex');
        el.removeAttribute('data-echodom-tab');
      });
      return;
    }

    document.body
      .querySelectorAll('label, [role="textbox"], [role="combobox"], [role="checkbox"], [role="radio"], [contenteditable="true"]')
      .forEach((el) => {
        if (!isVisible(el) || el.hasAttribute('tabindex')) return;
        if (el.tagName.toLowerCase() === 'label') {
          const hasControl =
            el.querySelector('input, textarea, select') ||
            (el.htmlFor && document.getElementById(el.htmlFor));
          if (!hasControl) return;
        }
        el.setAttribute('tabindex', '0');
        el.setAttribute('data-echodom-tab', 'true');
      });
  }

  function scan(rootElement) {
    const root =
      typeof rootElement === 'string'
        ? document.querySelector(rootElement)
        : rootElement ||
          (typeof state.config.root === 'string'
            ? document.querySelector(state.config.root)
            : state.config.root) ||
          document.body;

    if (!root) {
      state.items = [];
      return [];
    }

    if (state.activeMode) {
      syncFormTabStops(true);
    }

    const combinedSelector = [
      state.config.selector,
      state.config.interactiveSelector,
      'label',
      'img[alt]',
      state.config.includeLeafDivs ? 'div' : '',
    ]
      .filter(Boolean)
      .join(', ');

    const candidates = Array.from(root.querySelectorAll(combinedSelector));
    const selectedSet = new Set();
    const result = [];

    for (const el of candidates) {
      if (
        el.tagName.toLowerCase() === 'div' &&
        !el.matches(state.config.selector) &&
        !el.matches(state.config.interactiveSelector) &&
        !isLeafTextDiv(el)
      ) {
        continue;
      }
      if (!isVisible(el)) continue;

      // Bir <label> doğrudan görünür bir input'a bağlıysa, input zaten kendi etiketini
      // okuyacağı için sırayla okumada iki kez tekrar edilmesini önle;
      // AMA kullanıcı önce açıklamayı sonra Tab ile kutuyu duymak isterse label okunur:
      // Bu yüzden label'ı koruyoruz, sadece label içindeki input'u kapsayıcı çakışmasından muaf tutuyoruz!
      let ancestorSelected = false;
      let parent = el.parentElement;
      while (parent && parent !== root) {
        if (selectedSet.has(parent) && !(isFormControl(el) && parent.tagName.toLowerCase() === 'label')) {
          ancestorSelected = true;
          break;
        }
        parent = parent.parentElement;
      }
      if (ancestorSelected) continue;

      const { text, type, lang, segments } = prepareElementText(el);
      if (!text) continue;

      selectedSet.add(el);
      result.push({ el, text, type, lang, segments });
    }

    state.items = result;
    if (state.activeIndex >= result.length) {
      state.activeIndex = -1;
    }
    updateWidget();
    emit('scanned', { total: result.length });
    return result;
  }

  function findNextVisibleUnreadIndex(fromIndex) {
    const start = typeof fromIndex === 'number' ? Math.max(0, fromIndex) : 0;
    for (let i = start; i < state.items.length; i++) {
      const item = state.items[i];
      if (isInViewport(item.el) && !state.readSet.has(item.el)) {
        return i;
      }
    }
    return -1;
  }

  function chunkText(text, maxLength = 190) {
    if (!text || text.length <= maxLength) return [text];

    const sentences = text.match(/[^.!?…]+[.!?…]*(\s|$)/g) || [text];
    const chunks = [];
    let buffer = '';

    for (const sentence of sentences) {
      const part = sentence.trim();
      if (!part) continue;
      if ((buffer + ' ' + part).trim().length <= maxLength) {
        buffer = (buffer + ' ' + part).trim();
      } else {
        if (buffer) chunks.push(buffer);
        if (part.length > maxLength) {
          const words = part.split(/\s+/);
          let subBuffer = '';
          for (const word of words) {
            if ((subBuffer + ' ' + word).trim().length <= maxLength) {
              subBuffer = (subBuffer + ' ' + word).trim();
            } else {
              if (subBuffer) chunks.push(subBuffer);
              subBuffer = word;
            }
          }
          buffer = subBuffer;
        } else {
          buffer = part;
        }
      }
    }
    if (buffer) chunks.push(buffer);
    return chunks.length ? chunks : [text];
  }

  function findVoiceForLang(langStr) {
    if (!state.voices.length) return state.selectedVoice;
    if (!langStr || langStr === state.config.lang) return state.selectedVoice;
    const target = langStr.toLowerCase();
    const short = target.split('-')[0];
    return (
      state.voices.find((v) => v.lang.toLowerCase() === target) ||
      state.voices.find((v) => v.lang.toLowerCase().startsWith(short)) ||
      state.selectedVoice
    );
  }

  function loadVoices() {
    if (!isSupported) return [];
    const list = window.speechSynthesis.getVoices() || [];
    state.voices = list;

    if (!list.length) return list;

    if (state.config.voiceName) {
      const found = list.find((v) => v.name === state.config.voiceName);
      if (found) {
        state.selectedVoice = found;
        return list;
      }
    }

    const targetLang = (state.config.lang || 'tr-TR').toLowerCase();
    const shortLang = targetLang.split('-')[0];

    const exactMatch = list.find((v) => v.lang.toLowerCase() === targetLang);
    const prefixMatch = list.find((v) =>
      v.lang.toLowerCase().startsWith(shortLang)
    );
    state.selectedVoice = exactMatch || prefixMatch || list[0] || null;
    return list;
  }

  function startKeepAlive() {
    stopKeepAlive();
    state.keepAliveTimer = window.setInterval(() => {
      if (!isSupported) return;
      if (state.speaking && !state.paused && window.speechSynthesis.speaking) {
        window.speechSynthesis.pause();
        window.speechSynthesis.resume();
      }
    }, 10000);
  }

  function stopKeepAlive() {
    if (state.keepAliveTimer !== null) {
      window.clearInterval(state.keepAliveTimer);
      state.keepAliveTimer = null;
    }
  }

  function clearHighlight() {
    document
      .querySelectorAll('.' + HIGHLIGHT_CLASS)
      .forEach((el) => el.classList.remove(HIGHLIGHT_CLASS));
  }

  function highlightElement(el, shouldScroll) {
    clearHighlight();
    if (!el || !state.config.highlight) return;
    el.classList.add(HIGHLIGHT_CLASS);
    if (shouldScroll && state.config.autoScroll) {
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'nearest',
      });
    }
  }

  function buildChunkQueueFromSegments(segments, fallbackLang) {
    const queue = [];
    (segments || []).forEach((seg) => {
      if (!seg || !seg.text) return;
      chunkText(seg.text).forEach((part) => {
        if (part) queue.push({ text: part, lang: seg.lang || fallbackLang });
      });
    });
    return queue;
  }

  function speakChunk(sessionId, onComplete) {
    if (sessionId !== state.sessionId) return;
    if (state.chunkIndex >= state.chunkQueue.length) {
      onComplete();
      return;
    }

    const chunkItem = state.chunkQueue[state.chunkIndex];
    const text = typeof chunkItem === 'string' ? chunkItem : chunkItem.text;
    const langStr = typeof chunkItem === 'string' ? state.config.lang : chunkItem.lang;
    const voice = findVoiceForLang(langStr);
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = voice ? voice.lang : (langStr || state.config.lang);
    utterance.rate = state.config.rate;
    utterance.pitch = state.config.pitch;
    utterance.volume = state.config.volume;
    if (voice) {
      utterance.voice = voice;
    }

    utterance.onend = () => {
      if (sessionId !== state.sessionId) return;
      state.chunkIndex += 1;
      speakChunk(sessionId, onComplete);
    };

    utterance.onerror = (e) => {
      if (sessionId !== state.sessionId) return;
      if (e.error === 'interrupted' || e.error === 'canceled') return;
      const errCode = e.error || 'speech_error';
      emit('error', { error: errCode, message: `[EchoDOM] Speech error: ${errCode}` });
      state.chunkIndex += 1;
      speakChunk(sessionId, onComplete);
    };

    window.speechSynthesis.speak(utterance);
  }

  function speakActiveItem(sessionId) {
    if (sessionId !== state.sessionId) return;

    if (state.viewportMode) {
      if (
        state.activeIndex < 0 ||
        state.activeIndex >= state.items.length ||
        !isInViewport(state.items[state.activeIndex].el) ||
        state.readSet.has(state.items[state.activeIndex].el)
      ) {
        const nextVisible = findNextVisibleUnreadIndex(0);
        if (nextVisible === -1) {
          state.speaking = false;
          state.paused = false;
          state.activeIndex = -1;
          stopKeepAlive();
          clearHighlight();
          updateWidget();
          emit('viewportDone', {});
          return;
        }
        state.activeIndex = nextVisible;
      }
    } else if (state.activeIndex < 0 || state.activeIndex >= state.items.length) {
      stop(true);
      emit('end', { total: state.items.length });
      return;
    }

    const item = state.items[state.activeIndex];
    state.readSet.add(item.el);
    highlightElement(item.el, !state.viewportMode);
    updateWidget();
    emit('change', {
      index: state.activeIndex,
      total: state.items.length,
      el: item.el,
      text: item.text,
      type: item.type,
    });

    state.chunkQueue = buildChunkQueueFromSegments(
      item.segments && item.segments.length ? item.segments : [{ text: item.text, lang: item.lang }],
      item.lang
    );
    state.chunkIndex = 0;

    speakChunk(sessionId, () => {
      if (sessionId !== state.sessionId) return;
      state.activeIndex += 1;
      speakActiveItem(sessionId);
    });
  }

  // ==================== PUBLIC API ====================

  function syncToggleButtons() {
    document.querySelectorAll('[data-echodom-toggle]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(state.activeMode));
    });
  }

  function activate(announce) {
    state.activeMode = true;
    state.unlocked = true;
    savePreferences();
    syncFormTabStops(true);
    syncToggleButtons();
    updateWidget();
    emit('activated', {});
    if (announce && isSupported && !state.speaking) {
      speak(t('activated'));
    }
    return true;
  }

  function deactivate() {
    state.activeMode = false;
    savePreferences();
    stop(true);
    syncFormTabStops(false);
    syncToggleButtons();
    updateWidget();
    emit('deactivated', {});
    return false;
  }

  function playVisible() {
    if (!isSupported) {
      emit('error', { error: 'unsupported', message: t('unsupported') });
      return false;
    }
    if (!state.config.viewportReading) {
      return false;
    }
    if (!state.activeMode) {
      activate(false);
    }
    state.unlocked = true;
    if (!state.items.length) scan();
    if (!state.items.length) return false;

    state.items.forEach((item) => {
      if (isInViewport(item.el)) {
        state.readSet.delete(item.el);
      }
    });

    const firstVisible = findNextVisibleUnreadIndex(0);
    if (firstVisible === -1) return false;

    state.viewportMode = true;
    return play(firstVisible, true);
  }

  function play(startIndex, keepViewportMode) {
    if (!isSupported) {
      emit('error', { error: 'unsupported', message: t('unsupported') });
      return false;
    }
    if (!state.activeMode) {
      activate(false);
    }
    state.unlocked = true;

    if (!state.items.length) scan();
    if (!state.items.length) return false;

    if (state.paused && startIndex === undefined) {
      return resume();
    }

    if (!keepViewportMode) {
      state.viewportMode = false;
    }

    window.speechSynthesis.cancel();
    state.sessionId += 1;
    const currentSession = state.sessionId;

    state.activeIndex =
      typeof startIndex === 'number'
        ? clamp(startIndex, 0, state.items.length - 1)
        : state.activeIndex >= 0 && state.activeIndex < state.items.length
          ? state.activeIndex
          : 0;

    state.speaking = true;
    state.paused = false;
    startKeepAlive();
    updateWidget();
    emit('start', { index: state.activeIndex, viewportMode: state.viewportMode });
    speakActiveItem(currentSession);
    return true;
  }

  function pause() {
    if (!isSupported || !state.speaking) return false;
    if (state.paused) return resume();
    window.speechSynthesis.pause();
    state.paused = true;
    updateWidget();
    emit('pause', { index: state.activeIndex });
    return true;
  }

  function resume() {
    if (!isSupported || !state.paused) return false;
    window.speechSynthesis.resume();
    state.paused = false;
    state.speaking = true;
    updateWidget();
    emit('resume', { index: state.activeIndex });
    return true;
  }

  function stop(silent) {
    state.sessionId += 1;
    state.viewportMode = false;
    stopKeepAlive();
    if (isSupported) {
      window.speechSynthesis.cancel();
    }
    state.speaking = false;
    state.paused = false;
    state.activeIndex = -1;
    state.chunkQueue = [];
    state.chunkIndex = 0;
    clearHighlight();
    updateWidget();
    if (!silent) {
      emit('stop', {});
    }
  }

  function next() {
    if (!state.items.length) scan();
    if (!state.items.length) return false;
    const target =
      state.activeIndex + 1 < state.items.length ? state.activeIndex + 1 : 0;
    return play(target);
  }

  function prev() {
    if (!state.items.length) scan();
    if (!state.items.length) return false;
    const target =
      state.activeIndex - 1 >= 0 ? state.activeIndex - 1 : state.items.length - 1;
    return play(target);
  }

  function nextHeading() {
    if (!state.items.length) scan();
    const start = state.activeIndex >= 0 ? state.activeIndex + 1 : 0;
    for (let i = start; i < state.items.length; i++) {
      if (state.items[i].type === 'heading') return play(i);
    }
    for (let i = 0; i < start && i < state.items.length; i++) {
      if (state.items[i].type === 'heading') return play(i);
    }
    return false;
  }

  function prevHeading() {
    if (!state.items.length) scan();
    const start = state.activeIndex >= 0 ? state.activeIndex - 1 : state.items.length - 1;
    for (let i = start; i >= 0; i--) {
      if (state.items[i].type === 'heading') return play(i);
    }
    for (let i = state.items.length - 1; i > start && i >= 0; i--) {
      if (state.items[i].type === 'heading') return play(i);
    }
    return false;
  }

  function speak(textOrElement, options) {
    if (!isSupported) {
      emit('error', { error: 'unsupported', message: t('unsupported') });
      return false;
    }
    state.unlocked = true;
    const opts = options || {};
    let text = '';
    let langStr = state.config.lang;
    let segments = [];
    let targetEl = null;

    if (typeof textOrElement === 'string') {
      text = normalizePronunciation(textOrElement.trim(), langStr);
      if (text) segments = [{ text, lang: langStr }];
    } else if (textOrElement && textOrElement.nodeType === 1) {
      targetEl = textOrElement;
      const prepared = prepareElementText(targetEl);
      text = prepared.text;
      langStr = prepared.lang;
      segments = prepared.segments && prepared.segments.length
        ? prepared.segments
        : (text ? [{ text, lang: langStr }] : []);
    }

    if (!text) return false;

    window.speechSynthesis.cancel();
    state.sessionId += 1;
    const currentSession = state.sessionId;

    state.speaking = true;
    state.paused = false;
    if (targetEl) {
      state.readSet.add(targetEl);
      highlightElement(targetEl, Boolean(opts.scroll));
    }
    startKeepAlive();
    updateWidget();

    state.chunkQueue = buildChunkQueueFromSegments(segments, langStr);
    state.chunkIndex = 0;

    speakChunk(currentSession, () => {
      if (currentSession !== state.sessionId) return;
      state.speaking = false;
      state.paused = false;
      stopKeepAlive();
      clearHighlight();
      updateWidget();
      if (typeof opts.onEnd === 'function') opts.onEnd();
      emit('end', { single: true });
    });
    return true;
  }

  function speakItem(index) {
    return play(index);
  }

  function setRate(rate, announce) {
    const newRate = clamp(parseFloat(rate) || 1.0, 0.5, 2.0);
    state.config.rate = Math.round(newRate * 10) / 10;
    savePreferences();
    updateWidget();
    if (announce && isSupported && !state.speaking) {
      speak(`${t('speedFeedback')} ${state.config.rate.toFixed(1)}`);
    } else if (state.speaking && !state.paused && state.activeIndex >= 0) {
      play(state.activeIndex, state.viewportMode);
    }
    return state.config.rate;
  }

  function setPitch(pitch) {
    state.config.pitch = clamp(parseFloat(pitch) || 1.0, 0.5, 2.0);
    savePreferences();
    return state.config.pitch;
  }

  function setVoice(nameOrLang) {
    if (!state.voices.length) loadVoices();
    if (!nameOrLang) {
      state.config.voiceName = null;
      loadVoices();
      savePreferences();
      return state.selectedVoice;
    }
    const query = String(nameOrLang).toLowerCase();
    const found =
      state.voices.find((v) => v.name.toLowerCase() === query) ||
      state.voices.find((v) => v.lang.toLowerCase().startsWith(query));

    if (found) {
      state.selectedVoice = found;
      state.config.voiceName = found.name;
      savePreferences();
      if (state.speaking && !state.paused && state.activeIndex >= 0) {
        play(state.activeIndex, state.viewportMode);
      }
    }
    return state.selectedVoice;
  }

  function getVoices(langFilter) {
    if (!state.voices.length) loadVoices();
    if (!langFilter) return state.voices.slice();
    const f = langFilter.toLowerCase();
    return state.voices.filter((v) => v.lang.toLowerCase().startsWith(f));
  }

  function nextVoice() {
    if (!state.voices.length) loadVoices();
    if (!state.voices.length) return null;

    const shortLang = (state.config.lang || 'tr').toLowerCase().split('-')[0];
    const langVoices = state.voices.filter((v) =>
      v.lang.toLowerCase().startsWith(shortLang)
    );
    const pool = langVoices.length > 1 ? langVoices : state.voices;

    const currentIdx = state.selectedVoice
      ? pool.findIndex((v) => v.name === state.selectedVoice.name)
      : -1;
    const nextIdx = (currentIdx + 1) % pool.length;
    const chosen = pool[nextIdx];

    if (chosen) {
      state.selectedVoice = chosen;
      state.config.voiceName = chosen.name;
      savePreferences();
      emit('voiceChanged', { voice: chosen.name, lang: chosen.lang });
      if (state.speaking && !state.paused && state.activeIndex >= 0) {
        play(state.activeIndex, state.viewportMode);
      } else if (isSupported && !state.speaking) {
        speak(chosen.name);
      }
    }
    return chosen;
  }

  function setPronunciations(customMap) {
    state.config.pronunciations = Object.assign(
      {},
      state.config.pronunciations || {},
      customMap || {}
    );
    scan();
    return state.config.pronunciations;
  }

  function setPosition(position, offsetX, offsetY) {
    if (position) state.config.position = position;
    if (offsetX !== undefined) state.config.offsetX = offsetX;
    if (offsetY !== undefined) state.config.offsetY = offsetY;
    updateWidgetPositionAndTheme();
    return {
      position: state.config.position,
      offsetX: state.config.offsetX,
      offsetY: state.config.offsetY,
    };
  }

  function applyTextScale(scale) {
    const val = clamp(Math.round((parseFloat(scale) || 1.0) * 100) / 100, 1.0, 1.5);
    state.config.textScale = val;
    if (document.documentElement) {
      if (val === 1.0) {
        document.documentElement.style.removeProperty('font-size');
      } else {
        document.documentElement.style.fontSize = Math.round(val * 100) + '%';
      }
    }
    return val;
  }

  function setTextScale(scale) {
    const val = applyTextScale(scale);
    savePreferences();
    updateWidget();
    emit('zoomChanged', { scale: val });
    return val;
  }

  function setCharacterShortcuts(enabled) {
    state.config.characterShortcuts =
      typeof enabled === 'boolean' ? enabled : !state.config.characterShortcuts;
    savePreferences();
    updateWidget();
    return state.config.characterShortcuts;
  }

  function configure(newConfig) {
    if (!newConfig || typeof newConfig !== 'object') return state.config;
    Object.assign(state.config, newConfig);
    if (newConfig.modes !== undefined) {
      applyModes(newConfig.modes);
    }
    if (newConfig.lang || newConfig.voiceName) {
      loadVoices();
    }
    updateWidgetPositionAndTheme();
    updateWidgetLabels();
    updateWidget();
    return Object.assign({}, state.config);
  }

  function getState() {
    return {
      supported: isSupported,
      activeMode: state.activeMode,
      unlocked: state.unlocked,
      viewportMode: state.viewportMode,
      speaking: state.speaking,
      paused: state.paused,
      activeIndex: state.activeIndex,
      totalItems: state.items.length,
      rate: state.config.rate,
      pitch: state.config.pitch,
      lang: state.config.lang,
      selectedVoice: state.selectedVoice ? state.selectedVoice.name : null,
      characterShortcuts: Boolean(state.config.characterShortcuts),
      textScale: state.config.textScale,
    };
  }

  function on(event, callback) {
    if (typeof callback !== 'function') return;
    if (!state.listeners[event]) state.listeners[event] = [];
    state.listeners[event].push(callback);
  }

  function off(event, callback) {
    const list = state.listeners[event];
    if (!list) return;
    state.listeners[event] = list.filter((fn) => fn !== callback);
  }

  // ==================== INTERACTION, FORMS, LIFECYCLE & SHORTCUTS ====================

  function injectPageStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      .${HIGHLIGHT_CLASS} {
        outline: 3px solid #2563eb !important;
        outline-offset: 4px !important;
        background-color: rgba(37, 99, 235, 0.12) !important;
        border-radius: 4px !important;
        transition: background-color 0.2s ease, outline-color 0.2s ease;
      }
      #${SKIP_LINK_ID} {
        position: fixed !important;
        top: -120px !important;
        left: 16px !important;
        z-index: 2147483647 !important;
        padding: 12px 18px !important;
        border-radius: 10px !important;
        background: #0f172a !important;
        color: #ffffff !important;
        font-family: system-ui, -apple-system, sans-serif !important;
        font-size: 15px !important;
        font-weight: 700 !important;
        text-decoration: none !important;
        box-shadow: 0 10px 25px rgba(0,0,0,0.35) !important;
        outline: 3px solid #f59e0b !important;
        transition: top 0.15s ease !important;
      }
      #${SKIP_LINK_ID}:focus, #${SKIP_LINK_ID}:focus-visible {
        top: 16px !important;
      }
      @media (prefers-reduced-motion: reduce) {
        .${HIGHLIGHT_CLASS}, #${SKIP_LINK_ID} {
          transition: none !important;
        }
      }
    `;
    document.head.appendChild(style);
    state.pageStyle = style;
  }

  // WCAG 2.4.1 (Bypass Blocks): Sayfada yoksa en başa görünmez (Tab ile açılan) "Ana içeriğe geç" bağlantısı ekler
  function ensureSkipLink() {
    if (!document.body || !state.config.autoSkipLink) return;
    if (document.getElementById(SKIP_LINK_ID)) {
      document.getElementById(SKIP_LINK_ID).textContent = t('skipToMain');
      return;
    }

    const firstLinks = Array.from(document.body.querySelectorAll('a[href^="#"]')).slice(0, 4);
    const hasNativeSkip = firstLinks.some((a) =>
      /skip|main|content|icerik|içerik/i.test((a.textContent || '') + ' ' + (a.getAttribute('href') || ''))
    );
    if (hasNativeSkip) return;

    const mainEl =
      document.querySelector('main, [role="main"], #main, #content, #icerik, article') ||
      document.querySelector('h1');
    if (!mainEl) return;

    if (!mainEl.id) {
      mainEl.id = 'echodom-main-target';
    }
    const skip = document.createElement('a');
    skip.id = SKIP_LINK_ID;
    skip.href = '#' + mainEl.id;
    skip.textContent = t('skipToMain');
    skip.setAttribute('data-echodom-ignore', 'true');
    skip.addEventListener('click', (e) => {
      const target = document.getElementById(mainEl.id);
      if (target) {
        e.preventDefault();
        if (!target.hasAttribute('tabindex')) {
          target.setAttribute('tabindex', '-1');
        }
        target.focus({ preventScroll: false });
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });

    if (document.body.firstChild) {
      document.body.insertBefore(skip, document.body.firstChild);
    } else {
      document.body.appendChild(skip);
    }
  }

  function removeSkipLink() {
    const el = document.getElementById(SKIP_LINK_ID);
    if (el && el.parentNode) el.parentNode.removeChild(el);
  }

  /**
   * Geliştirici için WCAG 2.2 AA & TS EN 301 549 hızlı sayfa erişilebilirlik denetimi.
   */
  function audit(options) {
    const opts = options || {};
    const issues = [];

    // 1. WCAG 3.1.1: <html lang>
    if (!document.documentElement.lang || !document.documentElement.lang.trim()) {
      issues.push({
        rule: 'html-lang',
        wcag: '3.1.1',
        element: document.documentElement,
        message: 'Missing lang attribute on <html> element (e.g. <html lang="tr">).',
      });
    }

    // 2. WCAG 2.4.2: <title>
    if (!document.title || !document.title.trim()) {
      issues.push({
        rule: 'document-title',
        wcag: '2.4.2',
        element: document.head,
        message: 'Document is missing a non-empty <title> element.',
      });
    }

    // 3. WCAG 1.3.1 / 2.4.1: <main>
    if (document.body && !document.querySelector('main, [role="main"]')) {
      issues.push({
        rule: 'main-landmark',
        wcag: '1.3.1',
        element: document.body,
        message: 'Page has no <main> or [role="main"] landmark.',
      });
    }

    if (document.body) {
      // 4. WCAG 1.1.1: <img alt>
      Array.from(document.body.querySelectorAll('img')).forEach((img) => {
        if (img.closest('#' + WIDGET_ID) || img.getAttribute('aria-hidden') === 'true') return;
        if (!img.hasAttribute('alt')) {
          issues.push({
            rule: 'img-alt',
            wcag: '1.1.1',
            element: img,
            message: 'Image is missing alt attribute (use alt="" if decorative).',
          });
        }
      });

      // 5. WCAG 4.1.2: <button> & <a href> accessible name
      Array.from(document.body.querySelectorAll('button, a[href]')).forEach((el) => {
        if (el.closest('#' + WIDGET_ID) || el.id === SKIP_LINK_ID || el.getAttribute('aria-hidden') === 'true') return;
        const hasName =
          (el.innerText || el.textContent || '').trim() ||
          (el.getAttribute('aria-label') || '').trim() ||
          el.getAttribute('aria-labelledby') ||
          (el.getAttribute('title') || '').trim() ||
          el.querySelector('img[alt]:not([alt=""])');
        if (!hasName) {
          issues.push({
            rule: el.tagName.toLowerCase() === 'button' ? 'button-name' : 'link-name',
            wcag: '4.1.2',
            element: el,
            message: `<${el.tagName.toLowerCase()}> has no accessible text or aria-label.`,
          });
        }
      });

      // 6. WCAG 1.3.1 / 3.3.2: Form labels
      Array.from(document.body.querySelectorAll('input, select, textarea')).forEach((ctrl) => {
        if (!isFormControl(ctrl) || !isVisible(ctrl)) return;
        if (!getFormLabelText(ctrl)) {
          issues.push({
            rule: 'form-label',
            wcag: '3.3.2',
            element: ctrl,
            message: 'Form control has no associated <label>, aria-label, or placeholder.',
          });
        }
      });

      // 7. WCAG 1.3.1 / 2.4.6: Heading hierarchy
      const headings = Array.from(document.body.querySelectorAll('h1, h2, h3, h4, h5, h6')).filter(isVisible);
      let prevLevel = 0;
      headings.forEach((h) => {
        const level = Number(h.tagName.slice(1));
        if (prevLevel > 0 && level > prevLevel + 1) {
          issues.push({
            rule: 'heading-order',
            wcag: '1.3.1',
            element: h,
            message: `Skipped heading level from <h${prevLevel}> to <h${level}>.`,
          });
        }
        prevLevel = level;
      });
    }

    const totalChecks = 7;
    const failedRules = new Set(issues.map((i) => i.rule)).size;
    const score = Math.max(0, Math.round(((totalChecks - failedRules) / totalChecks) * 100));
    const report = {
      passed: issues.length === 0,
      score,
      issueCount: issues.length,
      issues,
    };

    if (!opts.silent && typeof console !== 'undefined') {
      if (issues.length === 0) {
        console.info('[EchoDOM Audit] 100% Passed — Zero WCAG structural issues detected.');
      } else {
        console.warn(`[EchoDOM Audit] Score: ${score}/100 — ${issues.length} issue(s) found:`, issues);
      }
    }
    emit('audit', report);
    return report;
  }

  function isTypingTarget(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.isContentEditable) return true;
    const tag = el.tagName.toLowerCase();
    if (tag === 'textarea' || tag === 'select') return true;
    if (tag === 'input') {
      const type = (el.getAttribute('type') || 'text').toLowerCase();
      return !['checkbox', 'radio', 'button', 'submit', 'reset'].includes(type);
    }
    return false;
  }

  function handleReadTriggerClick(e) {
    const toggleBtn = e.target && e.target.closest && e.target.closest('[data-echodom-toggle]');
    if (toggleBtn) {
      if (state.activeMode) deactivate();
      else playVisible();
      return;
    }

    const trigger = e.target && e.target.closest && e.target.closest('[data-echodom-read]');
    if (!trigger) return;
    if (!state.activeMode) activate(false);
    state.unlocked = true;

    const targetSelector = (trigger.getAttribute('data-echodom-read') || '').trim();
    const targetEl =
      !targetSelector || targetSelector === 'this'
        ? trigger
        : document.querySelector(targetSelector);

    if (targetEl) {
      speak(targetEl, { scroll: true });
    }
  }

  function handleFirstPointer(e) {
    if (state.unlocked) return;
    state.unlocked = true;
    emit('unlocked', { source: 'pointer' });

    if (!state.activeMode || !state.config.autoStartOnFirstClick) return;
    if (e.target.closest('#' + WIDGET_ID) || isTypingTarget(e.target)) return;
    if (e.target.closest('[data-echodom-read], [data-echodom-toggle]')) return;
    if (e.target.closest('a, button, [role="button"], input, select, textarea, label')) return;

    playVisible();
  }

  function handleScroll() {
    if (!state.config.viewportReading || !state.viewportMode || state.paused || state.speaking) return;
    window.clearTimeout(state.scrollTimer);
    state.scrollTimer = window.setTimeout(() => {
      if (!state.viewportMode || state.paused || state.speaking) return;
      const nextUnread = findNextVisibleUnreadIndex(0);
      if (nextUnread !== -1) {
        play(nextUnread, true);
      }
    }, 180);
  }

  function handleMouseOver(e) {
    if (!hasFineHover || !state.activeMode || !state.unlocked || !state.config.hoverToRead) return;
    if (state.speaking && state.viewportMode) return;
    const match = getReadableMatch(e.target);
    if (!match || match === state.lastHoveredEl) return;

    window.clearTimeout(state.hoverTimer);
    state.pendingHoverEl = match;
    state.hoverTimer = window.setTimeout(() => {
      if (!state.activeMode || (state.speaking && state.viewportMode)) return;
      state.lastHoveredEl = match;
      state.pendingHoverEl = null;
      speak(match, { scroll: false });
    }, state.config.hoverDelay);
  }

  function handleMouseOut(e) {
    const tracked = state.pendingHoverEl || state.lastHoveredEl;
    if (!tracked) return;
    if (e.relatedTarget && tracked.contains(e.relatedTarget)) return;
    if (state.hoverTimer) {
      window.clearTimeout(state.hoverTimer);
      state.hoverTimer = null;
    }
    state.pendingHoverEl = null;
    if (e.target === state.lastHoveredEl || tracked.contains(e.target)) {
      state.lastHoveredEl = null;
    }
  }

  // Tab ile link, buton, form etiketi veya form kutusuna odaklanıldığında anında rehberlik eder
  function handleFocusIn(e) {
    if (!state.activeMode || !state.unlocked || !state.config.focusToRead) return;
    const target = e.target;
    if (!target || target.nodeType !== 1 || target.closest('#' + WIDGET_ID)) return;

    if (target.tagName.toLowerCase() === 'label' && isVisible(target)) {
      speak(target, { scroll: true });
      return;
    }

    if (state.config.formGuidance && isFormControl(target) && isVisible(target)) {
      speak(target, { scroll: true });
      return;
    }

    const match = getReadableMatch(target);
    if (!match) return;
    speak(match, { scroll: true });
  }

  // Checkbox, radio veya select değiştiğinde yeni seçimi sesli doğrular
  function handleFormChange(e) {
    if (!state.activeMode || !state.unlocked || !state.config.formGuidance) return;
    const target = e.target;
    if (!target || target.nodeType !== 1 || target.closest('#' + WIDGET_ID)) return;
    const tag = target.tagName.toLowerCase();
    const type = (target.getAttribute('type') || '').toLowerCase();
    if (tag === 'select' || type === 'checkbox' || type === 'radio') {
      speak(target, { scroll: false });
    }
  }

  // Sekme kapatıldığında veya başka sayfaya geçildiğinde "hayalet ses" kalmasını engeller
  function handlePageHide() {
    stop(true);
  }

  function handleVisibilityChange() {
    if (document.hidden && state.config.pauseOnTabHide && state.speaking && !state.paused) {
      pause();
    }
  }

  function handleKeydown(e) {
    if (!state.unlocked) {
      state.unlocked = true;
      emit('unlocked', { source: 'keyboard' });
    }
    if (!state.config.keyboardShortcuts) return;

    const key = e.key.toLowerCase();

    // Alt + R her zaman çalışır (form kutusu içinde olsa bile açıp kapatabilir)
    if (e.altKey && !e.ctrlKey && !e.metaKey && key === 'r') {
      e.preventDefault();
      if (state.activeMode) deactivate();
      else playVisible();
      return;
    }

    // Esc aktif moddayken sesi susturup pasif moda döner (WCAG 2.1.2: preventDefault yok, sayfa modallarını engellemez)
    if (state.activeMode && key === 'escape') {
      deactivate();
      return;
    }

    // Opsiyonel 2x Tab aktivasyonu (ekran okuyucu çakışmasını önlemek için varsayılan kapalıdır)
    if (
      state.config.activateOnDoubleTab &&
      !state.activeMode &&
      e.key === 'Tab' &&
      !e.altKey &&
      !e.ctrlKey &&
      !e.metaKey
    ) {
      state.tabCount += 1;
      window.clearTimeout(state.tabTimer);
      state.tabTimer = window.setTimeout(() => {
        state.tabCount = 0;
      }, 2000);
      if (state.tabCount >= 2) {
        state.tabCount = 0;
        activate(false);
        window.setTimeout(() => {
          if (document.activeElement && document.activeElement !== document.body) {
            handleFocusIn({ target: document.activeElement });
          } else {
            speak(t('activated'));
          }
        }, 50);
      }
      return;
    }

    // WCAG 2.1.4: Tek karakterli kısayollar pasif modda, yazı kutularında veya kullanıcı kapattığında devre dışıdır
    if (!state.activeMode || !state.config.characterShortcuts || isTypingTarget(e.target)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    if (key === 'r') {
      e.preventDefault();
      playVisible();
    } else if (key === 'p') {
      if (state.speaking || state.paused) {
        e.preventDefault();
        pause();
      }
    } else if (key === 'n') {
      e.preventDefault();
      next();
    } else if (key === 'b') {
      e.preventDefault();
      prev();
    } else if (key === 'h') {
      e.preventDefault();
      if (e.shiftKey) prevHeading();
      else nextHeading();
    } else if (key === 'v') {
      e.preventDefault();
      nextVoice();
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      setRate(state.config.rate + 0.1, true);
    } else if (e.key === '-' || e.key === '_') {
      e.preventDefault();
      setRate(state.config.rate - 0.1, true);
    }
  }

  function startObserver() {
    if (!state.config.autoObserve || typeof MutationObserver === 'undefined') return;
    if (state.observer) state.observer.disconnect();

    state.observer = new MutationObserver((mutations) => {
      const relevant = mutations.some((m) => {
        const el = m.target && (m.target.nodeType === 1 ? m.target : m.target.parentElement);
        return el && !el.closest('#' + WIDGET_ID) && el.id !== SKIP_LINK_ID;
      });
      if (!relevant) return;

      // WCAG 4.1.3: Aktif moddayken [role="alert"], [role="status"], [aria-live] bildirimlerini anında seslendir
      if (state.activeMode && state.unlocked && state.config.liveAnnouncements) {
        for (let i = 0; i < mutations.length; i++) {
          const m = mutations[i];
          const baseEl = m.target && (m.target.nodeType === 1 ? m.target : m.target.parentElement);
          if (!baseEl || baseEl.closest('#' + WIDGET_ID)) continue;
          const liveRegion =
            baseEl.closest('[role="alert"], [role="status"], [aria-live="assertive"], [aria-live="polite"]') ||
            (m.addedNodes &&
              Array.from(m.addedNodes).find(
                (n) => n.nodeType === 1 && n.matches && n.matches('[role="alert"], [role="status"], [aria-live]')
              ));
          if (liveRegion && isVisible(liveRegion)) {
            const msg = (liveRegion.innerText || liveRegion.textContent || '').replace(/\s+/g, ' ').trim();
            const now = Date.now();
            if (msg && (msg !== state.lastLiveText || now - (state.lastLiveTime || 0) > 2500)) {
              state.lastLiveText = msg;
              state.lastLiveTime = now;
              const isAssertive =
                liveRegion.getAttribute('role') === 'alert' ||
                liveRegion.getAttribute('aria-live') === 'assertive';
              if (isAssertive || !state.speaking) {
                speak(liveRegion, { scroll: false });
              }
              break;
            }
          }
        }
      }

      window.clearTimeout(state.observeTimer);
      state.observeTimer = window.setTimeout(() => {
        scan();
        if (state.viewportMode && !state.paused && !state.speaking) {
          const nextUnread = findNextVisibleUnreadIndex(0);
          if (nextUnread !== -1) play(nextUnread, true);
        }
      }, 300);
    });

    if (document.body) {
      state.observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    }

    if (state.langObserver) state.langObserver.disconnect();
    state.langObserver = new MutationObserver(() => {
      const htmlLang = document.documentElement.lang;
      if (htmlLang && htmlLang !== state.config.lang) {
        state.config.lang = htmlLang;
        state.config.voiceName = null;
        loadVoices();
        scan();
        ensureSkipLink();
        updateWidgetLabels();
        updateWidget();
        emit('langChanged', { lang: htmlLang });
      }
    });
    state.langObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['lang'],
    });
  }

  // ==================== MINIMAL SHADOW DOM WIDGET ====================

  function createWidget() {
    if (!document.body || !state.config.autoWidget || document.getElementById(WIDGET_ID)) return;

    const root = document.createElement('div');
    root.id = WIDGET_ID;
    root.setAttribute('data-echodom-ignore', 'true');
    const shadow = root.attachShadow({ mode: 'open' });

    shadow.innerHTML = `
      <style>
        :host {
          all: initial;
          position: fixed;
          z-index: 2147483647;
          font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          --ed-bg: #0f172a;
          --ed-fg: #f8fafc;
          --ed-muted: #94a3b8;
          --ed-accent: #2563eb;
          --ed-border: #334155;
          --ed-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
          --ed-ox: 16px;
          --ed-oy: 16px;
        }
        :host([data-pos="bottom-right"]) { right: calc(var(--ed-ox) + env(safe-area-inset-right, 0px)); bottom: calc(var(--ed-oy) + env(safe-area-inset-bottom, 0px)); }
        :host([data-pos="bottom-left"])  { left: calc(var(--ed-ox) + env(safe-area-inset-left, 0px)); bottom: calc(var(--ed-oy) + env(safe-area-inset-bottom, 0px)); }
        :host([data-pos="top-right"])    { right: calc(var(--ed-ox) + env(safe-area-inset-right, 0px)); top: calc(var(--ed-oy) + env(safe-area-inset-top, 0px)); }
        :host([data-pos="top-left"])     { left: calc(var(--ed-ox) + env(safe-area-inset-left, 0px)); top: calc(var(--ed-oy) + env(safe-area-inset-top, 0px)); }

        .ed-wrap {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 6px;
          max-width: calc(100vw - 24px);
        }
        :host([data-pos="bottom-left"]) .ed-wrap,
        :host([data-pos="top-left"]) .ed-wrap {
          align-items: flex-start;
        }
        .ed-hint {
          display: none;
          font-size: 12px;
          font-weight: 600;
          padding: 4px 10px;
          border-radius: 999px;
          background: var(--ed-bg);
          color: var(--ed-muted);
          border: 1px solid var(--ed-border);
          box-shadow: var(--ed-shadow);
        }
        .ed-hint.visible { display: inline-block; }

        .ed-bar {
          display: inline-flex;
          align-items: center;
          flex-wrap: wrap;
          justify-content: center;
          gap: 6px;
          padding: 6px;
          max-width: 100%;
          box-sizing: border-box;
          border-radius: 999px;
          background: var(--ed-bg);
          color: var(--ed-fg);
          border: 2px solid var(--ed-border);
          box-shadow: var(--ed-shadow);
        }
        .ed-btn {
          min-height: 44px;
          min-width: 44px;
          padding: 0 12px;
          border-radius: 999px;
          border: none;
          background: transparent;
          color: var(--ed-fg);
          font-size: 14px;
          font-weight: 700;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          touch-action: manipulation;
        }
        .ed-btn:hover { background: rgba(255, 255, 255, 0.12); }
        .ed-btn.primary {
          background: var(--ed-accent);
          color: #ffffff;
          padding: 0 16px;
        }
        .ed-btn.hidden { display: none; }
        .ed-btn[aria-pressed="false"] { opacity: 0.52; }
        .ed-btn:focus-visible {
          outline: 3px solid #f59e0b;
          outline-offset: 2px;
        }
        @media (max-width: 480px) {
          .ed-bar {
            gap: 4px;
            padding: 5px;
          }
          .ed-btn {
            min-height: 44px;
            min-width: 40px;
            padding: 0 9px;
            font-size: 13px;
          }
          .ed-btn.primary {
            padding: 0 13px;
          }
        }
      </style>

      <div class="ed-wrap">
        <div class="ed-hint" id="ed-hint" aria-hidden="true">${t('closeHint')}</div>
        <div class="ed-bar" role="region" aria-label="EchoDOM">
          <button type="button" class="ed-btn hidden" id="ed-prev" aria-label="${t('prev')}" title="${t('prev')}">⏮</button>
          <button type="button" class="ed-btn primary" id="ed-play" aria-label="${t('open')}">🔊 ${t('listen')}</button>
          <button type="button" class="ed-btn hidden" id="ed-pause" aria-label="${t('pause')}" title="${t('pause')}">⏸</button>
          <button type="button" class="ed-btn hidden" id="ed-next" aria-label="${t('next')}" title="${t('next')}">⏭</button>
          <button type="button" class="ed-btn hidden" id="ed-zoom-out" aria-label="${t('zoomOut')}" title="${t('zoomOut')}">A-</button>
          <button type="button" class="ed-btn hidden" id="ed-zoom-in" aria-label="${t('zoomIn')}" title="${t('zoomIn')}">A+</button>
          <button type="button" class="ed-btn hidden" id="ed-keys" aria-label="${t('shortcutsToggle')}" title="${t('shortcutsToggle')}" aria-pressed="true">⌨</button>
          <button type="button" class="ed-btn hidden" id="ed-stop" aria-label="${t('stop')}" title="${t('stop')}">⏹</button>
        </div>
      </div>
    `;

    document.body.appendChild(root);
    state.widgetRoot = root;
    state.shadow = shadow;
    updateWidgetPositionAndTheme();

    shadow.getElementById('ed-play').addEventListener('click', () => playVisible());
    shadow.getElementById('ed-pause').addEventListener('click', () => pause());
    shadow.getElementById('ed-stop').addEventListener('click', () => deactivate());
    shadow.getElementById('ed-prev').addEventListener('click', () => prev());
    shadow.getElementById('ed-next').addEventListener('click', () => next());
    shadow.getElementById('ed-zoom-out').addEventListener('click', () => setTextScale(state.config.textScale - 0.15));
    shadow.getElementById('ed-zoom-in').addEventListener('click', () => setTextScale(state.config.textScale + 0.15));
    shadow.getElementById('ed-keys').addEventListener('click', () => setCharacterShortcuts());

    updateWidget();
  }

  function updateWidgetLabels() {
    if (!state.shadow) return;
    const hint = state.shadow.getElementById('ed-hint');
    const prevBtn = state.shadow.getElementById('ed-prev');
    const nextBtn = state.shadow.getElementById('ed-next');
    const stopBtn = state.shadow.getElementById('ed-stop');
    const keysBtn = state.shadow.getElementById('ed-keys');
    const playBtn = state.shadow.getElementById('ed-play');
    if (hint) hint.textContent = t('closeHint');
    if (prevBtn) { prevBtn.setAttribute('aria-label', t('prev')); prevBtn.title = t('prev'); }
    if (nextBtn) { nextBtn.setAttribute('aria-label', t('next')); nextBtn.title = t('next'); }
    if (stopBtn) { stopBtn.setAttribute('aria-label', t('stop')); stopBtn.title = t('stop'); }
    if (keysBtn) { keysBtn.setAttribute('aria-label', t('shortcutsToggle')); keysBtn.title = t('shortcutsToggle'); }
    if (playBtn) playBtn.setAttribute('aria-label', t('open'));
  }

  function updateWidgetPositionAndTheme() {
    if (!state.widgetRoot) return;
    state.widgetRoot.setAttribute('data-pos', state.config.position || 'bottom-right');
    state.widgetRoot.setAttribute('data-theme', state.config.theme || 'auto');
    state.widgetRoot.style.setProperty('--ed-ox', state.config.offsetX || '16px');
    state.widgetRoot.style.setProperty('--ed-oy', state.config.offsetY || '16px');
  }

  function updateWidget() {
    if (!state.shadow) return;
    const playBtn = state.shadow.getElementById('ed-play');
    const pauseBtn = state.shadow.getElementById('ed-pause');
    const prevBtn = state.shadow.getElementById('ed-prev');
    const nextBtn = state.shadow.getElementById('ed-next');
    const zoomOutBtn = state.shadow.getElementById('ed-zoom-out');
    const zoomInBtn = state.shadow.getElementById('ed-zoom-in');
    const keysBtn = state.shadow.getElementById('ed-keys');
    const stopBtn = state.shadow.getElementById('ed-stop');
    const hintEl = state.shadow.getElementById('ed-hint');
    if (!playBtn || !pauseBtn) return;

    if (!isSupported) {
      playBtn.textContent = '⚠';
      playBtn.disabled = true;
      return;
    }

    const showControls = state.activeMode;
    [prevBtn, pauseBtn, nextBtn, stopBtn].forEach((btn) => {
      if (btn) btn.classList.toggle('hidden', !showControls);
    });
    if (zoomOutBtn) zoomOutBtn.classList.toggle('hidden', !showControls || !state.config.textZoom);
    if (zoomInBtn) zoomInBtn.classList.toggle('hidden', !showControls || !state.config.textZoom);
    if (keysBtn) {
      keysBtn.classList.toggle('hidden', !showControls || isTouchDevice);
      keysBtn.setAttribute('aria-pressed', String(Boolean(state.config.characterShortcuts)));
    }
    if (hintEl) {
      hintEl.classList.toggle('visible', state.activeMode && !isTouchDevice);
    }

    const rereadLabel = isTouchDevice ? t('reread').replace(/\s*\([^)]*\)/g, '') : t('reread');
    playBtn.textContent = state.viewportMode
      ? `🔄 ${rereadLabel}`
      : `🔊 ${t('listen')}`;

    pauseBtn.textContent = state.paused ? '▶' : '⏸';
    pauseBtn.setAttribute('aria-label', state.paused ? t('resume') : t('pause'));
  }

  // Script yüklenirken data-* ayarlarını tek seferde yakala (DOMContentLoaded sonrasında currentScript null olur)
  const initialScriptConfig = readScriptAttributes();

  // ==================== INIT & DESTROY ====================

  function init(customConfig) {
    if (state.initialized) {
      if (customConfig) configure(customConfig);
      return EchoDOM;
    }

    const scriptConfig = Object.keys(initialScriptConfig).length
      ? initialScriptConfig
      : readScriptAttributes();
    Object.assign(state.config, scriptConfig, customConfig || {});
    if (state.config.modes !== null && state.config.modes !== undefined) {
      applyModes(state.config.modes);
    }
    loadPreferences();
    if (state.config.autoActive) {
      state.activeMode = true;
    }
    if (state.config.textZoom && state.config.textScale > 1.0) {
      applyTextScale(state.config.textScale);
    }

    injectPageStyles();
    loadVoices();

    if (isSupported && 'onvoiceschanged' in window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }

    scan();
    ensureSkipLink();
    createWidget();
    syncToggleButtons();
    startObserver();
    if (state.config.autoAudit) {
      audit();
    }

    document.addEventListener('pointerdown', handleFirstPointer, true);
    document.addEventListener('click', handleReadTriggerClick);
    document.addEventListener('keydown', handleKeydown);
    document.addEventListener('mouseover', handleMouseOver);
    document.addEventListener('mouseout', handleMouseOut);
    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('change', handleFormChange);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('beforeunload', handlePageHide);

    state.initialized = true;
    return EchoDOM;
  }

  function destroy() {
    stop(true);
    syncFormTabStops(false);
    removeSkipLink();
    applyTextScale(1.0);
    window.clearTimeout(state.hoverTimer);
    window.clearTimeout(state.scrollTimer);
    window.clearTimeout(state.observeTimer);
    window.clearTimeout(state.tabTimer);
    if (state.observer) {
      state.observer.disconnect();
      state.observer = null;
    }
    if (state.langObserver) {
      state.langObserver.disconnect();
      state.langObserver = null;
    }
    document.removeEventListener('pointerdown', handleFirstPointer, true);
    document.removeEventListener('click', handleReadTriggerClick);
    document.removeEventListener('keydown', handleKeydown);
    document.removeEventListener('mouseover', handleMouseOver);
    document.removeEventListener('mouseout', handleMouseOut);
    document.removeEventListener('focusin', handleFocusIn);
    document.removeEventListener('change', handleFormChange);
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    window.removeEventListener('scroll', handleScroll);
    window.removeEventListener('pagehide', handlePageHide);
    window.removeEventListener('beforeunload', handlePageHide);
    if (state.widgetRoot && state.widgetRoot.parentNode) {
      state.widgetRoot.parentNode.removeChild(state.widgetRoot);
    }
    if (state.pageStyle && state.pageStyle.parentNode) {
      state.pageStyle.parentNode.removeChild(state.pageStyle);
    }
    state.widgetRoot = null;
    state.shadow = null;
    state.pageStyle = null;
    state.items = [];
    state.initialized = false;
  }

  /** @type {import('./echodom').EchoDOMAPI} */
  const EchoDOM = {
    __loaded: true,
    version: '1.8.0',
    /** EchoDOM'u manuel başlatır / Initializes EchoDOM */
    init,
    /** Sayfayı WCAG 2.2 AA yapısal kurallarına göre denetler / Audits page for WCAG 2.2 structural issues */
    audit,
    /** DOM'daki okunabilir öğeleri yeniden tarar / Rescans readable DOM elements */
    scan,
    /** Çalışma anında ayarları günceller / Updates configuration at runtime */
    configure,
    /** Modları toplu veya tek tek açıp kapatır ('all' | 'none' | string[] | object) / Enables or disables EchoDOM modes */
    setModes: applyModes,
    /** Aktif modların listesini döndürür / Returns active status of all EchoDOM modes */
    getModes,
    /** Yüzen çubuğun köşe ve boşluk konumunu ayarlar / Sets widget position & offsets */
    setPosition,
    /** Tüm dinleyicileri ve widget'ı kaldırır / Removes widget, styles, and listeners */
    destroy,
    /** Sesli okuma modunu ve kısayolları aktif eder / Activates EchoDOM shortcuts & focus reading */
    activate,
    /** Sesli okumayı durdurur ve pasif moda döner / Stops reading and returns to passive mode */
    deactivate,
    /** Ekranda o an görünen öğeleri en üstten okur / Reads currently visible viewport items from top */
    playVisible,
    /** Belirtilen indeksten sırayla okumayı başlatır / Starts sequential reading from index */
    play,
    /** Okumayı duraklatır veya devam ettirir / Pauses or resumes speech */
    pause,
    /** Duraklatılan okumayı devam ettirir / Resumes paused speech */
    resume,
    /** Okumayı durdurur / Stops speech */
    stop,
    /** Sonraki öğeye geçer / Jumps to next element */
    next,
    /** Önceki öğeye döner / Jumps to previous element */
    prev,
    /** Sonraki başlığa (h1-h6) atlar / Jumps to next heading */
    nextHeading,
    /** Önceki başlığa (h1-h6) döner / Jumps to previous heading */
    prevHeading,
    /** Özel bir metni veya DOM elemanını tek seferlik okur / Speaks custom text or a DOM element */
    speak,
    /** Kuyruktaki belirli bir indeksi okur / Speaks item at index */
    speakItem,
    /** Okuma hızını ayarlar (0.5 - 2.0) / Sets speech rate */
    setRate,
    /** Ses tonunu ayarlar (0.5 - 2.0) / Sets speech pitch */
    setPitch,
    /** Ses motorunu isim veya dil koduna göre seçer / Selects voice by name or language code */
    setVoice,
    /** Mevcut dildeki sesler arasında sırayla geçiş yapar / Cycles through voices for current language */
    nextVoice,
    /** Cihazdaki mevcut sesleri listeler / Lists available speech synthesis voices */
    getVoices,
    /** Özel telaffuz sözlüğü ekler / Adds custom pronunciation rules */
    setPronunciations,
    /** WCAG 2.1.4: Tek harfli kısayolları (R, N, B, H...) açar veya kapatır / Toggles single-character shortcuts */
    setCharacterShortcuts,
    /** Az görenler için sayfa yazı boyutunu ölçekler (1.0 - 1.5) / Scales page font size (1.0 - 1.5) */
    setTextScale,
    /** Anlık çalışma durumunu döndürür / Returns current playback & state info */
    getState,
    /** Olay dinleyicisi ekler / Subscribes to an EchoDOM event */
    on,
    /** Olay dinleyicisini kaldırır / Unsubscribes from an EchoDOM event */
    off,
  };

  global.EchoDOM = EchoDOM;

  // CommonJS / ESM bundler uyumluluğu
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = EchoDOM;
  }

  if (!initialScriptConfig.manual) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => init());
    } else {
      init();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
