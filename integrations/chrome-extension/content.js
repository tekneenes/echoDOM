(function () {
  'use strict';

  const SUPPORTED_LANGS = [
    'tr', 'en', 'de', 'fr', 'es', 'it', 'pt', 'ru', 'ar', 'nl',
    'ja', 'ko', 'zh', 'hi', 'bn', 'ur', 'fa', 'he', 'id', 'ms',
    'vi', 'th', 'pl', 'uk', 'cs', 'sk', 'hu', 'ro', 'bg', 'el',
    'sv', 'no', 'da', 'fi', 'hr', 'sr', 'sl', 'lt', 'lv', 'et',
    'ca', 'gl', 'eu', 'af', 'sw', 'ta', 'te', 'az'
  ];
  const DEFAULT_SETTINGS = {
    enabled: true,
    disabledHosts: [],
    lang: 'auto',
    rate: 1.0,
    textScale: 1.0,
    widgetPosition: 'bottom-right'
  };

  let initializedByExtension = false;
  let nativeEchoDomDetected = false;

  function detectNativeEchoDom() {
    if (initializedByExtension) return false;
    return Boolean(
      document.querySelector('#echodom-widget-host') ||
      document.querySelector('script[src*="echodom"]')
    );
  }

  function resolveLang(settingLang) {
    if (settingLang && settingLang !== 'auto' && SUPPORTED_LANGS.includes(settingLang)) {
      return settingLang;
    }
    let raw = (document.documentElement.lang || navigator.language || 'en').slice(0, 2).toLowerCase();
    if (raw === 'nb' || raw === 'nn') raw = 'no';
    return SUPPORTED_LANGS.includes(raw) ? raw : 'en';
  }

  function shouldRunOnHost(settings) {
    if (!settings.enabled) return false;
    const host = window.location.hostname;
    if (Array.isArray(settings.disabledHosts) && settings.disabledHosts.includes(host)) {
      return false;
    }
    return true;
  }

  function applySettings(settings) {
    if (typeof window.EchoDOM === 'undefined') return;

    if (nativeEchoDomDetected || detectNativeEchoDom()) {
      nativeEchoDomDetected = true;
      return;
    }

    if (!shouldRunOnHost(settings)) {
      if (initializedByExtension) {
        window.EchoDOM.destroy();
        initializedByExtension = false;
      }
      return;
    }

    const config = {
      lang: resolveLang(settings.lang),
      rate: Number(settings.rate) || 1.0,
      textScale: Number(settings.textScale) || 1.0,
      widgetPosition: settings.widgetPosition || 'bottom-right',
      modes: {
        click: true,
        keyboard: true,
        widget: true,
        highlight: true,
        scroll: true,
        skipLink: true,
        live: true,
        zoom: true
      }
    };

    if (!initializedByExtension) {
      window.EchoDOM.init(config);
      initializedByExtension = true;
    } else {
      window.EchoDOM.configure(config);
      window.EchoDOM.setTextScale(config.textScale);
    }
  }

  async function boot() {
    nativeEchoDomDetected = detectNativeEchoDom();
    if (nativeEchoDomDetected) return;

    const stored = await chrome.storage.local.get(DEFAULT_SETTINGS);
    applySettings({ ...DEFAULT_SETTINGS, ...stored });
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!message || !message.type) return false;

    if (message.type === 'ECHODOM_STATUS') {
      sendResponse({
        nativeDetected: nativeEchoDomDetected || detectNativeEchoDom(),
        active: initializedByExtension,
        hostname: window.location.hostname
      });
      return false;
    }

    if (message.type === 'ECHODOM_UPDATE') {
      applySettings({ ...DEFAULT_SETTINGS, ...(message.settings || {}) });
      sendResponse({
        nativeDetected: nativeEchoDomDetected,
        active: initializedByExtension
      });
      return false;
    }

    return false;
  });

  boot();
})();
