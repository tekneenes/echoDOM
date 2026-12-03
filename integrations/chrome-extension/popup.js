const DEFAULT_SETTINGS = {
  enabled: true,
  disabledHosts: [],
  lang: 'auto',
  rate: 1.0,
  textScale: 1.0,
  widgetPosition: 'bottom-right'
};

const els = {
  statusBadge: document.getElementById('status-badge'),
  nativeNotice: document.getElementById('native-notice'),
  globalEnabled: document.getElementById('global-enabled'),
  siteEnabled: document.getElementById('site-enabled'),
  siteHost: document.getElementById('site-host'),
  langSelect: document.getElementById('lang-select'),
  rateRange: document.getElementById('rate-range'),
  rateValue: document.getElementById('rate-value'),
  zoomRange: document.getElementById('zoom-range'),
  zoomValue: document.getElementById('zoom-value'),
  posSelect: document.getElementById('pos-select')
};

let currentHostname = '';
let currentTabId = null;

function setBadge(text, mode) {
  els.statusBadge.textContent = text;
  els.statusBadge.className = 'badge' + (mode ? ' ' + mode : '');
}

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab || null;
}

function updateLabels(settings) {
  els.rateValue.textContent = `${Number(settings.rate).toFixed(1)}x`;
  els.zoomValue.textContent = `${Math.round(Number(settings.textScale) * 100)}%`;
}

function readSettingsFromUI(existingDisabledHosts) {
  const disabledHosts = new Set(existingDisabledHosts || []);
  if (currentHostname) {
    if (els.siteEnabled.checked) {
      disabledHosts.delete(currentHostname);
    } else {
      disabledHosts.add(currentHostname);
    }
  }

  return {
    enabled: els.globalEnabled.checked,
    disabledHosts: Array.from(disabledHosts),
    lang: els.langSelect.value,
    rate: parseFloat(els.rateRange.value),
    textScale: parseFloat(els.zoomRange.value),
    widgetPosition: els.posSelect.value
  };
}

async function saveAndSync() {
  const stored = await chrome.storage.local.get(DEFAULT_SETTINGS);
  const next = readSettingsFromUI(stored.disabledHosts);
  updateLabels(next);
  await chrome.storage.local.set(next);

  if (currentTabId !== null) {
    try {
      const res = await chrome.tabs.sendMessage(currentTabId, {
        type: 'ECHODOM_UPDATE',
        settings: next
      });
      if (res && res.nativeDetected) {
        setBadge('Native Site', 'native');
      } else if (res && res.active) {
        setBadge('Active', 'active');
      } else {
        setBadge('Paused', '');
      }
    } catch (_err) {
      setBadge(next.enabled ? 'Reload page' : 'Paused', '');
    }
  }
}

async function init() {
  const stored = { ...DEFAULT_SETTINGS, ...(await chrome.storage.local.get(DEFAULT_SETTINGS)) };
  const tab = await getActiveTab();

  if (tab && tab.id) {
    currentTabId = tab.id;
    try {
      const url = new URL(tab.url || '');
      currentHostname = url.hostname;
      els.siteHost.textContent = currentHostname || 'this site';
    } catch (_err) {
      els.siteHost.textContent = 'this page';
    }
  }

  els.globalEnabled.checked = Boolean(stored.enabled);
  els.siteEnabled.checked = currentHostname
    ? !(stored.disabledHosts || []).includes(currentHostname)
    : true;
  els.langSelect.value = stored.lang || 'auto';
  els.rateRange.value = String(stored.rate || 1.0);
  els.zoomRange.value = String(stored.textScale || 1.0);
  els.posSelect.value = stored.widgetPosition || 'bottom-right';
  updateLabels(stored);

  if (currentTabId !== null) {
    try {
      const status = await chrome.tabs.sendMessage(currentTabId, { type: 'ECHODOM_STATUS' });
      if (status && status.nativeDetected) {
        setBadge('Native Site', 'native');
        els.nativeNotice.classList.remove('hidden');
      } else if (status && status.active) {
        setBadge('Active', 'active');
      } else {
        setBadge('Paused', '');
      }
    } catch (_err) {
      setBadge('Unavailable', '');
    }
  } else {
    setBadge('Ready', '');
  }

  [
    els.globalEnabled,
    els.siteEnabled,
    els.langSelect,
    els.rateRange,
    els.zoomRange,
    els.posSelect
  ].forEach((el) => {
    el.addEventListener('change', saveAndSync);
    if (el.type === 'range') {
      el.addEventListener('input', () => {
        updateLabels({
          rate: els.rateRange.value,
          textScale: els.zoomRange.value
        });
      });
    }
  });
}

init();
