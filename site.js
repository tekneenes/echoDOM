(function () {
  'use strict';

  // Sync theme before paint if possible
  try {
    const savedTheme = localStorage.getItem('echodom-theme');
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (savedTheme === 'dark' || (!savedTheme && prefersDark)) {
      document.documentElement.classList.add('dark');
    }
  } catch (_) {}

  const SITE_I18N = {
    tr: {
      compareLabel: 'Site Sürümlerini Karşılaştır:',
      navFeatures: 'Özellikler',
      navShowcase: 'Canlı Vitrin',
      navDemo: 'Canlı Demo',
      navDocs: 'Dokümantasyon',
      navListen: 'Siteyi Dinle',
      footerHome: 'Ana Sayfa',
      footerDemo: 'Canlı Demo',
      footerDocs: 'Dokümantasyon',
      footerGithub: 'GitHub',
      footerLicense: 'CC BY 4.0 (Atıf Gereklidir)',
      copy: 'Kopyala',
      copied: 'Kopyalandı ✓',
    },
    en: {
      compareLabel: 'Compare Website Versions:',
      navFeatures: 'Features',
      navShowcase: 'Live Showcase',
      navDemo: 'Live Demo',
      navDocs: 'Documentation',
      navListen: 'Listen to Page',
      footerHome: 'Home',
      footerDemo: 'Live Demo',
      footerDocs: 'Documentation',
      footerGithub: 'GitHub',
      footerLicense: 'CC BY 4.0 (Attribution Required)',
      copy: 'Copy',
      copied: 'Copied ✓',
    },
    de: {
      compareLabel: 'Website-Versionen vergleichen:',
      navFeatures: 'Funktionen',
      navShowcase: 'Live-Vorschau',
      navDemo: 'Live-Demo',
      navDocs: 'Dokumentation',
      navListen: 'Seite anhören',
      footerHome: 'Startseite',
      footerDemo: 'Live-Demo',
      footerDocs: 'Dokumentation',
      footerGithub: 'GitHub',
      footerLicense: 'CC BY 4.0 (Namensnennung erforderlich)',
      copy: 'Kopieren',
      copied: 'Kopiert ✓',
    },
  };

  function applySiteLanguage(lang) {
    const code = SITE_I18N[lang] ? lang : 'tr';
    const htmlLangMap = { tr: 'tr', en: 'en', de: 'de' };
    document.documentElement.lang = htmlLangMap[code] || 'tr';

    try {
      localStorage.setItem('echodom_site_lang', code);
    } catch (_) {}

    const dict = SITE_I18N[code];
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (dict[key]) {
        el.textContent = dict[key];
      } else if (window.PAGE_I18N && window.PAGE_I18N[code] && window.PAGE_I18N[code][key]) {
        el.textContent = window.PAGE_I18N[code][key];
      }
    });

    document.querySelectorAll('[data-i18n-html]').forEach((el) => {
      const key = el.getAttribute('data-i18n-html');
      if (window.PAGE_I18N && window.PAGE_I18N[code] && window.PAGE_I18N[code][key]) {
        el.innerHTML = window.PAGE_I18N[code][key];
      }
    });

    const select = document.getElementById('site-lang-select');
    if (select && select.value !== code) {
      select.value = code;
    }
  }

  window.copySnippet = function (btn, targetId) {
    const el = document.getElementById(targetId || 'install-code');
    if (!el || !navigator.clipboard) return;
    const lang = document.documentElement.lang || 'tr';
    const dict = SITE_I18N[lang] || SITE_I18N.tr;
    navigator.clipboard.writeText(el.textContent.trim()).then(() => {
      btn.textContent = dict.copied;
      setTimeout(() => { btn.textContent = dict.copy; }, 1800);
    });
  };

  window.addEventListener('DOMContentLoaded', () => {
    // Mobil menü aç/kapat
    const menuBtn = document.getElementById('mobile-menu-btn');
    const drawer = document.getElementById('mobile-drawer');
    if (menuBtn && drawer) {
      menuBtn.addEventListener('click', () => {
        const isOpen = drawer.classList.toggle('open');
        menuBtn.setAttribute('aria-expanded', String(isOpen));
      });
      drawer.querySelectorAll('a').forEach((a) => {
        a.addEventListener('click', () => {
          drawer.classList.remove('open');
          menuBtn.setAttribute('aria-expanded', 'false');
        });
      });
    }

    // Tema değiştirici
    const themeBtn = document.getElementById('site-theme-btn');
    if (themeBtn) {
      const syncThemeLabel = () => {
        themeBtn.textContent = document.documentElement.classList.contains('dark') ? 'Light' : 'Dark';
      };
      syncThemeLabel();
      themeBtn.addEventListener('click', () => {
        const isDark = document.documentElement.classList.toggle('dark');
        try { localStorage.setItem('echodom-theme', isDark ? 'dark' : 'light'); } catch (_) {}
        syncThemeLabel();
      });
    }

    // Dil seçici (varsayılan: İngilizce)
    const langSelect = document.getElementById('site-lang-select');
    let savedLang = 'en';
    try {
      savedLang = localStorage.getItem('echodom_site_lang') || 'en';
    } catch (_) {}

    if (langSelect) {
      langSelect.addEventListener('change', (e) => {
        applySiteLanguage(e.target.value);
      });
    }
    applySiteLanguage(savedLang);
  });
})();
