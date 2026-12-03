const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const spokenUtterances = [];

function createMockContext(lang = 'tr-TR') {
  spokenUtterances.length = 0;

  const noop = () => {};
  const createEl = (tag) => ({
    tagName: tag.toUpperCase(),
    nodeType: 1,
    style: { setProperty: noop },
    classList: { add: noop, remove: noop, toggle: noop },
    setAttribute: noop,
    removeAttribute: noop,
    hasAttribute: () => false,
    getAttribute: () => null,
    appendChild: noop,
    addEventListener: noop,
    querySelectorAll: () => [],
    querySelector: () => null,
    closest: () => null,
    attachShadow: () => ({
      innerHTML: '',
      getElementById: () => ({
        addEventListener: noop,
        classList: { toggle: noop },
        setAttribute: noop,
        textContent: '',
      }),
    }),
  });

  const documentMock = {
    readyState: 'complete',
    currentScript: null,
    hidden: false,
    title: 'EchoDOM Test Sayfası',
    documentElement: { lang, clientHeight: 800, clientWidth: 1200, style: { setProperty: noop, removeProperty: noop } },
    head: { appendChild: noop },
    body: {
      firstChild: null,
      appendChild: noop,
      insertBefore: noop,
      querySelectorAll: () => [],
    },
    activeElement: null,
    createElement: createEl,
    getElementById: () => null,
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener: noop,
    removeEventListener: noop,
  };

  function MockUtterance(text) {
    this.text = text;
    this.lang = '';
    this.rate = 1;
    this.pitch = 1;
    this.volume = 1;
    this.voice = null;
    this.onend = null;
    this.onerror = null;
  }

  const windowMock = {
    document: documentMock,
    navigator: { language: lang },
    localStorage: {
      _data: {},
      getItem(k) { return this._data[k] ?? null; },
      setItem(k, v) { this._data[k] = String(v); },
    },
    matchMedia: () => ({ matches: false }),
    getComputedStyle: () => ({ display: 'block', visibility: 'visible', opacity: '1' }),
    speechSynthesis: {
      speaking: false,
      getVoices: () => [
        { name: 'Yelda', lang: 'tr-TR' },
        { name: 'Samantha', lang: 'en-US' },
      ],
      speak(utt) {
        spokenUtterances.push(utt);
        if (typeof utt.onend === 'function') utt.onend();
      },
      cancel: noop,
      pause: noop,
      resume: noop,
    },
    SpeechSynthesisUtterance: MockUtterance,
    setInterval: () => 1,
    clearInterval: noop,
    setTimeout: (fn) => { fn(); return 1; },
    clearTimeout: noop,
    addEventListener: noop,
    removeEventListener: noop,
  };

  windowMock.window = windowMock;
  windowMock.globalThis = windowMock;

  const code = fs.readFileSync(path.join(__dirname, 'echodom.js'), 'utf8');
  const context = vm.createContext(windowMock);
  vm.runInContext(code, context);
  return context.EchoDOM;
}

const pkg = require('./package.json');

// 1. Pasif başlangıç, sürüm tutarlılığı ve WCAG 2.1.4 kısayol kontrolü testi
{
  const EchoDOM = createMockContext('tr-TR');
  assert.strictEqual(EchoDOM.version, pkg.version, 'echodom.js ve package.json sürümü birebir aynı olmalı');
  const st = EchoDOM.getState();
  assert.strictEqual(st.supported, true);
  assert.strictEqual(st.activeMode, false, 'Normal kullanıcıyı korumak için pasif başlamalı');
  assert.strictEqual(st.characterShortcuts, true);

  assert.strictEqual(EchoDOM.setCharacterShortcuts(false), false, 'WCAG 2.1.4 tek harf kısayolları kapatılabilmeli');
  assert.strictEqual(EchoDOM.getState().characterShortcuts, false);
  assert.strictEqual(EchoDOM.setCharacterShortcuts(true), true);

  EchoDOM.activate(false);
  assert.strictEqual(EchoDOM.getState().activeMode, true);
  EchoDOM.deactivate();
  assert.strictEqual(EchoDOM.getState().activeMode, false);
}

// 2. Türkçe sembol & kısaltma telaffuz + URL/e-posta koruma testi
{
  const EchoDOM = createMockContext('tr-TR');
  EchoDOM.speak('10 < 20 ve x = 5, 25°C, %50 indirim, Dr. Ali, https://www.ornek.com/test?id=1&a=2 ve destek@ornek.com');
  assert.strictEqual(spokenUtterances.length, 1);
  const out = spokenUtterances[0].text;
  assert.ok(out.includes('küçüktür'), 'Türkçe < çevirisi');
  assert.ok(out.includes('eşittir'), 'Türkçe = çevirisi');
  assert.ok(out.includes('derece santigrat'), 'Türkçe °C çevirisi');
  assert.ok(out.includes('yüzde'), 'Türkçe % çevirisi');
  assert.ok(out.includes('Doktor Ali'), 'Türkçe Dr. kısaltması');
  assert.ok(out.includes('ornek.com'), 'URL domain korunmalı');
  assert.ok(!out.includes('id eşittir 1'), 'URL query parametreleri bozulmamalı');
  assert.ok(out.includes('destek et ornek.com'), 'E-posta doğal okunmalı');
}

// 3. İngilizce & Almanca telaffuz testi
{
  const EchoDOM = createMockContext('en-US');
  EchoDOM.speak('10 < 20, x = 5, 50%');
  assert.ok(spokenUtterances[0].text.includes('less than'));
  assert.ok(spokenUtterances[0].text.includes('equals'));
  assert.ok(spokenUtterances[0].text.includes('percent'));

  EchoDOM.configure({ lang: 'de-DE' });
  spokenUtterances.length = 0;
  EchoDOM.speak('10 < 20, 50%');
  assert.ok(spokenUtterances[0].text.includes('kleiner als'));
  assert.ok(spokenUtterances[0].text.includes('Prozent'));
}

// 4. Özel telaffuz sözlüğü, hız, konum ve olay dinleyicileri testi
{
  const EchoDOM = createMockContext('tr-TR');
  let customEventFired = false;
  EchoDOM.on('activated', () => { customEventFired = true; });
  EchoDOM.activate(false);
  assert.strictEqual(customEventFired, true);

  assert.strictEqual(EchoDOM.setRate(1.4), 1.4);
  assert.strictEqual(EchoDOM.setRate(5.0), 2.0, 'Maksimum hız 2.0 ile sınırlandırılmalı');

  const pos = EchoDOM.setPosition('top-left', '24px', '48px');
  assert.strictEqual(pos.position, 'top-left');
  assert.strictEqual(pos.offsetX, '24px');
  assert.strictEqual(pos.offsetY, '48px');

  EchoDOM.setPronunciations({ EchoDOM: 'Eko Dom' });
  EchoDOM.speak('EchoDOM harika');
  assert.strictEqual(spokenUtterances[0].text, 'Eko Dom harika');
}

// 5. Geliştirici mod sınırlama (setModes / getModes) testi
{
  const EchoDOM = createMockContext('tr-TR');
  const varsayilan = EchoDOM.getModes();
  assert.strictEqual(varsayilan.viewport, true);
  assert.strictEqual(varsayilan.hover, true);
  assert.strictEqual(varsayilan.forms, true);

  // Hepsini devre dışı bırak
  const kapali = EchoDOM.setModes('none');
  assert.strictEqual(kapali.viewport, false);
  assert.strictEqual(kapali.hover, false);
  assert.strictEqual(kapali.keyboard, false);

  // Sadece seçilen modları aktif et
  const secili = EchoDOM.setModes(['viewport', 'forms']);
  assert.strictEqual(secili.viewport, true);
  assert.strictEqual(secili.forms, true);
  assert.strictEqual(secili.hover, false);
  assert.strictEqual(secili.keyboard, false);

  // Hepsini tekrar açıp sadece tek bir modu kapat
  EchoDOM.setModes('all');
  const kismi = EchoDOM.setModes({ hover: false, observe: false });
  assert.strictEqual(kismi.hover, false);
  assert.strictEqual(kismi.observe, false);
  assert.strictEqual(kismi.viewport, true);
}

// 6. Yazısız ikon link href kurtarma & WCAG audit() testi
{
  const EchoDOM = createMockContext('tr-TR');
  const fakeLink = {
    nodeType: 1,
    tagName: 'A',
    innerText: '',
    textContent: '',
    getAttribute(attr) {
      if (attr === 'href') return '/iletisim-formu.html?kaynak=ust';
      return null;
    },
    querySelector: () => null,
    closest: () => null,
    classList: { add: () => {}, remove: () => {} },
  };
  spokenUtterances.length = 0;
  EchoDOM.speak(fakeLink);
  assert.strictEqual(spokenUtterances.length, 1);
  assert.ok(
    spokenUtterances[0].text.includes('iletisim formu'),
    'Yazısız ikon link href üzerinden okunabilmeli: ' + spokenUtterances[0].text
  );

  // Mock ortamda <main> olmadığı için audit main-landmark uyarısı bulmalı
  const report = EchoDOM.audit({ silent: true });
  assert.strictEqual(typeof report.score, 'number');
  assert.ok(report.issues.some((i) => i.rule === 'main-landmark'));
}

// 7. Satır içi <span lang="en"> ve data-echodom-words çoklu dil parçalama testi
{
  const EchoDOM = createMockContext('tr-TR');
  const mixedSpanEl = {
    nodeType: 1,
    tagName: 'P',
    childNodes: [
      { nodeType: 3, nodeValue: 'Bu projede ' },
      {
        nodeType: 1,
        tagName: 'SPAN',
        childNodes: [{ nodeType: 3, nodeValue: '10 < 20' }],
        getAttribute: (a) => (a === 'lang' ? 'en' : null),
        hasAttribute: () => false,
      },
      { nodeType: 3, nodeValue: ' testini yaptık.' },
    ],
    getAttribute: () => null,
    querySelector: (sel) => (sel === '[lang]' ? {} : null),
    closest: () => null,
    classList: { add: () => {}, remove: () => {} },
  };
  spokenUtterances.length = 0;
  EchoDOM.speak(mixedSpanEl);
  assert.strictEqual(spokenUtterances.length, 3, 'Cümle 3 ayrı dil parçasına bölünmeli');
  assert.strictEqual(spokenUtterances[0].lang, 'tr-TR');
  assert.strictEqual(spokenUtterances[1].lang, 'en-US');
  assert.strictEqual(spokenUtterances[1].text, '10 less than 20');
  assert.strictEqual(spokenUtterances[2].lang, 'tr-TR');

  const wordsAttrEl = {
    nodeType: 1,
    tagName: 'P',
    innerText: 'Burada Machine Learning ve 10 < 20 var.',
    textContent: 'Burada Machine Learning ve 10 < 20 var.',
    getAttribute: (a) => (a === 'data-echodom-words' ? 'en:Machine Learning, 10 < 20' : null),
    querySelector: () => null,
    closest: (sel) => (sel === '[data-echodom-words]' ? wordsAttrEl : null),
    classList: { add: () => {}, remove: () => {} },
  };
  spokenUtterances.length = 0;
  EchoDOM.speak(wordsAttrEl);
  assert.strictEqual(spokenUtterances.length, 5);
  assert.strictEqual(spokenUtterances[1].lang, 'en-US');
  assert.strictEqual(spokenUtterances[1].text, 'Machine Learning');
  assert.strictEqual(spokenUtterances[3].lang, 'en-US');
  assert.strictEqual(spokenUtterances[3].text, '10 less than 20');
}

// 9. Text zoom (A+ / A-) API
{
  const EchoDOM = createMockContext('en-US');
  EchoDOM.init({ lang: 'en' });
  assert.strictEqual(EchoDOM.getModes().zoom, true);
  assert.strictEqual(EchoDOM.setTextScale(1.3), 1.3);
  assert.strictEqual(EchoDOM.getState().textScale, 1.3);
  assert.strictEqual(EchoDOM.setTextScale(3.0), 1.5);
  assert.strictEqual(EchoDOM.setTextScale(0.5), 1.0);
  EchoDOM.destroy();
}

// 10. 48-language pronunciation & I18N coverage
{
  const extraLangs = [
    ['ja', '50 %', 'パーセント'],
    ['ko', '50 %', '퍼센트'],
    ['zh', '50 %', '百分之'],
    ['hi', '50 %', 'प्रतिशत'],
    ['pl', '50 %', 'procent'],
    ['uk', '50 %', 'відсотків'],
    ['sv', '50 %', 'procent'],
    ['az', '50 %', 'faiz'],
  ];
  for (const [lang, input, expected] of extraLangs) {
    const EchoDOM = createMockContext(lang);
    EchoDOM.init({ lang });
    EchoDOM.speak(input);
    assert.ok(
      spokenUtterances[0].text.includes(expected),
      `Expected ${lang} output "${spokenUtterances[0].text}" to include "${expected}"`
    );
    EchoDOM.destroy();
  }
}

console.log('✅ Tüm EchoDOM birim testleri başarıyla geçti!');
