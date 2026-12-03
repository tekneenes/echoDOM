import './echodom.js';

const api = (typeof window !== 'undefined' ? window : globalThis).EchoDOM;

export const init = (...args) => api.init(...args);
export const audit = (...args) => api.audit(...args);
export const scan = (...args) => api.scan(...args);
export const configure = (...args) => api.configure(...args);
export const setModes = (...args) => api.setModes(...args);
export const getModes = (...args) => api.getModes(...args);
export const setPosition = (...args) => api.setPosition(...args);
export const destroy = (...args) => api.destroy(...args);
export const activate = (...args) => api.activate(...args);
export const deactivate = (...args) => api.deactivate(...args);
export const playVisible = (...args) => api.playVisible(...args);
export const play = (...args) => api.play(...args);
export const pause = (...args) => api.pause(...args);
export const resume = (...args) => api.resume(...args);
export const stop = (...args) => api.stop(...args);
export const next = (...args) => api.next(...args);
export const prev = (...args) => api.prev(...args);
export const nextHeading = (...args) => api.nextHeading(...args);
export const prevHeading = (...args) => api.prevHeading(...args);
export const speak = (...args) => api.speak(...args);
export const speakItem = (...args) => api.speakItem(...args);
export const setRate = (...args) => api.setRate(...args);
export const setPitch = (...args) => api.setPitch(...args);
export const setVoice = (...args) => api.setVoice(...args);
export const nextVoice = (...args) => api.nextVoice(...args);
export const getVoices = (...args) => api.getVoices(...args);
export const setPronunciations = (...args) => api.setPronunciations(...args);
export const setCharacterShortcuts = (...args) => api.setCharacterShortcuts(...args);
export const setTextScale = (...args) => api.setTextScale(...args);
export const getState = (...args) => api.getState(...args);
export const on = (...args) => api.on(...args);
export const off = (...args) => api.off(...args);

export default api;
