export type EchoDOMModeName =
  | 'viewport'
  | 'hover'
  | 'focus'
  | 'forms'
  | 'keyboard'
  | 'observe'
  | 'pronunciation'
  | 'widget'
  | 'highlight'
  | 'scroll'
  | 'skipLink'
  | 'live'
  | 'zoom';

export type EchoDOMModesInput =
  | 'all'
  | 'none'
  | boolean
  | EchoDOMModeName[]
  | Partial<Record<EchoDOMModeName, boolean>>;

export type EchoDOMPosition = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
export type EchoDOMTheme = 'auto' | 'light' | 'dark';
export type EchoDOMEvent =
  | 'unlocked'
  | 'activated'
  | 'deactivated'
  | 'start'
  | 'pause'
  | 'resume'
  | 'stop'
  | 'end'
  | 'viewportDone'
  | 'change'
  | 'scanned'
  | 'voiceChanged'
  | 'langChanged'
  | 'zoomChanged'
  | 'audit'
  | 'error';

export interface EchoDOMConfig {
  /** Default reading and UI language (e.g. 'tr-TR', 'en-US') */
  lang?: string;
  /** Speech rate between 0.5 and 2.0 (default: 1.0) */
  rate?: number;
  /** Speech pitch between 0.5 and 2.0 (default: 1.0) */
  pitch?: number;
  /** Speech volume between 0.0 and 1.0 (default: 1.0) */
  volume?: number;
  /** Render the isolated Shadow DOM floating bar (default: true) */
  autoWidget?: boolean;
  /** Floating widget corner position (default: 'bottom-right') */
  position?: EchoDOMPosition;
  /** Horizontal offset from corner (default: '16px') */
  offsetX?: string;
  /** Vertical offset from corner (default: '16px') */
  offsetY?: string;
  /** Widget theme (default: 'auto') */
  theme?: EchoDOMTheme;
  /** Start immediately in active mode without waiting for Alt+R / 2x Tab (default: false) */
  autoActive?: boolean;
  /** Start reading screen on first pointer click when active (default: false) */
  autoStartOnFirstClick?: boolean;
  /** Optional 2x Tab auto-activation; false by default to prevent screen-reader overlap */
  activateOnDoubleTab?: boolean;
  /** Pause speech when browser tab becomes hidden (default: true) */
  pauseOnTabHide?: boolean;
  /** Enable/disable viewport-aware reading and scroll-to-continue (default: true) */
  viewportReading?: boolean;
  /** Restrict or disable modes ('all', 'none', false, ['viewport', 'forms'], or { hover: false }) */
  modes?: EchoDOMModesInput | string | null;
  /** Speak element after hovering for hoverDelay ms when active (default: true) */
  hoverToRead?: boolean;
  /** Speak element when focused via Tab when active (default: true) */
  focusToRead?: boolean;
  /** Two-step accessible form field guidance via Tab in 10 languages (default: true) */
  formGuidance?: boolean;
  /** Hover delay in milliseconds before speaking (default: 300) */
  hoverDelay?: number;
  /** Automatically observe dynamic DOM changes and <html lang> translation changes (default: true) */
  autoObserve?: boolean;
  /** Prepend element type announcements like 'Başlık:', 'Bağlantı:' (default: true) */
  announceTypes?: boolean;
  /** Scroll active element into view when reading sequentially (default: true) */
  autoScroll?: boolean;
  /** Highlight currently spoken element (default: true) */
  highlight?: boolean;
  /** Enable keyboard shortcuts (Alt+R, Esc, etc.) (default: true) */
  keyboardShortcuts?: boolean;
  /** WCAG 2.1.4: Enable single-character shortcuts (R, P, N, B, H, V, +/-) when active (default: true) */
  characterShortcuts?: boolean;
  /** Read leaf <div> elements containing direct text nodes such as prices or alerts (default: true) */
  includeLeafDivs?: boolean;
  /** WCAG 2.4.1: Automatically inject a hidden focusable 'Skip to main content' link if missing (default: true) */
  autoSkipLink?: boolean;
  /** WCAG 4.1.3: Automatically announce dynamic [role="alert"], [role="status"], [aria-live] updates when active (default: true) */
  liveAnnouncements?: boolean;
  /** Run EchoDOM.audit() automatically on initialization (default: false) */
  autoAudit?: boolean;
  /** Enable A+ / A- text scaling controls on the widget (default: true) */
  textZoom?: boolean;
  /** Initial page text scale factor between 1.0 and 1.5 (default: 1.0) */
  textScale?: number;
  /** Normalize math symbols, currencies, and abbreviations in 10 languages (default: true) */
  smartPronunciation?: boolean;
  /** Custom dictionary of text replacements for speech (e.g. { API: 'ey pi ay' }) */
  pronunciations?: Record<string, string> | null;
  /** CSS selector for readable content elements */
  selector?: string;
  /** CSS selector for interactive elements */
  interactiveSelector?: string;
  /** CSS selector for ignored elements */
  ignoreSelector?: string;
  /** Root container element or selector to scan (default: document.body) */
  root?: Element | string | null;
  /** Preferred speech synthesis voice name */
  voiceName?: string | null;
}

export interface EchoDOMState {
  supported: boolean;
  activeMode: boolean;
  unlocked: boolean;
  viewportMode: boolean;
  speaking: boolean;
  paused: boolean;
  activeIndex: number;
  totalItems: number;
  rate: number;
  pitch: number;
  lang: string;
  selectedVoice: string | null;
  characterShortcuts: boolean;
  textScale: number;
}

export interface EchoDOMSpeakOptions {
  scroll?: boolean;
  onEnd?: () => void;
}

export interface EchoDOMItem {
  el: Element;
  text: string;
  type: string;
  lang: string;
}

export interface EchoDOMAuditIssue {
  rule: string;
  wcag: string;
  element: Element | null;
  message: string;
}

export interface EchoDOMAuditReport {
  passed: boolean;
  score: number;
  issueCount: number;
  issues: EchoDOMAuditIssue[];
}

export interface EchoDOMAPI {
  readonly __loaded: boolean;
  readonly version: string;

  /** Initializes EchoDOM (called automatically unless data-manual="true"). */
  init(customConfig?: EchoDOMConfig): EchoDOMAPI;
  /** Audits the current page against core WCAG 2.2 AA / TS EN 301 549 structural checks. */
  audit(options?: { silent?: boolean }): EchoDOMAuditReport;
  /** Scans the DOM (or rootElement) for readable elements and refreshes the queue. */
  scan(rootElement?: Element | string): EchoDOMItem[];
  /** Updates EchoDOM configuration at runtime. */
  configure(newConfig: EchoDOMConfig): EchoDOMConfig;
  /** Enables or disables modes ('all', 'none', false, ['viewport', 'forms'], or { hover: false }). */
  setModes(modes?: EchoDOMModesInput | string | null): Record<EchoDOMModeName, boolean>;
  /** Returns the current boolean state of all EchoDOM modes. */
  getModes(): Record<EchoDOMModeName, boolean>;
  /** Updates floating widget corner position and CSS offsets. */
  setPosition(
    position?: EchoDOMPosition,
    offsetX?: string,
    offsetY?: string
  ): { position: string; offsetX: string; offsetY: string };
  /** Stops speech and removes widget, styles, observers, and event listeners. */
  destroy(): void;

  /** Activates EchoDOM shortcuts, form Tab stops, and focus/hover reading. */
  activate(announce?: boolean): boolean;
  /** Stops speech and returns EchoDOM to passive mode. */
  deactivate(): boolean;
  /** Reads only the elements currently visible in the viewport from top to bottom. */
  playVisible(): boolean;
  /** Starts sequential reading from startIndex (or resumes if paused). */
  play(startIndex?: number, keepViewportMode?: boolean): boolean;
  /** Pauses active speech (or resumes if already paused). */
  pause(): boolean;
  /** Resumes paused speech. */
  resume(): boolean;
  /** Stops active speech and clears highlight. */
  stop(silent?: boolean): void;
  /** Jumps to the next readable element and speaks it. */
  next(): boolean;
  /** Jumps to the previous readable element and speaks it. */
  prev(): boolean;
  /** Jumps to the next heading (h1-h6) on the page. */
  nextHeading(): boolean;
  /** Jumps to the previous heading (h1-h6) on the page. */
  prevHeading(): boolean;
  /** Speaks a custom string or a specific DOM element once. */
  speak(textOrElement: string | Element, options?: EchoDOMSpeakOptions): boolean;
  /** Speaks the scanned item at the given queue index. */
  speakItem(index: number): boolean;

  /** Sets reading speed between 0.5 and 2.0. Optionally announces new speed. */
  setRate(rate: number, announce?: boolean): number;
  /** Sets voice pitch between 0.5 and 2.0. */
  setPitch(pitch: number): number;
  /** Selects a voice by exact voice name or language prefix (e.g. 'tr-TR', 'en'). */
  setVoice(nameOrLang?: string | null): SpeechSynthesisVoice | null;
  /** Cycles to the next available voice for the current language. */
  nextVoice(): SpeechSynthesisVoice | null;
  /** Lists available browser/OS voices, optionally filtered by language prefix. */
  getVoices(langFilter?: string): SpeechSynthesisVoice[];
  /** Merges custom pronunciation rules into the pronunciation dictionary. */
  setPronunciations(customMap: Record<string, string>): Record<string, string>;
  /** WCAG 2.1.4: Enables or disables single-character shortcuts (R, P, N, B, H, V, +/-). */
  setCharacterShortcuts(enabled?: boolean): boolean;
  /** Sets the page text scale factor (clamped between 1.0 and 1.5). */
  setTextScale(scale: number): number;

  /** Returns a snapshot of the current EchoDOM state. */
  getState(): EchoDOMState;
  /** Subscribes to an EchoDOM lifecycle or playback event. */
  on(event: EchoDOMEvent, callback: (payload: any) => void): void;
  /** Unsubscribes a callback from an EchoDOM event. */
  off(event: EchoDOMEvent, callback: (payload: any) => void): void;
}

declare const EchoDOM: EchoDOMAPI;

declare global {
  interface Window {
    EchoDOM: EchoDOMAPI;
  }
}

export default EchoDOM;
