'use client';

import { useEffect } from 'react';
import EchoDOM from 'echodom';

export interface EchoDOMProps {
  lang?: string;
  rate?: number;
  pitch?: number;
  volume?: number;
  widgetPosition?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
  textZoom?: boolean;
  textScale?: number;
  modes?: {
    click?: boolean;
    hover?: boolean;
    keyboard?: boolean;
    widget?: boolean;
    highlight?: boolean;
    scroll?: boolean;
    skipLink?: boolean;
    live?: boolean;
    zoom?: boolean;
  };
  autoAudit?: boolean;
  selector?: string;
  exclude?: string[];
  pronunciations?: Record<string, string>;
}

export function EchoDOMProvider(props: EchoDOMProps) {
  useEffect(() => {
    EchoDOM.init({
      lang: props.lang ?? 'en',
      rate: props.rate,
      pitch: props.pitch,
      volume: props.volume,
      widgetPosition: props.widgetPosition,
      textZoom: props.textZoom,
      textScale: props.textScale,
      modes: props.modes,
      autoAudit: props.autoAudit,
      selector: props.selector,
      exclude: props.exclude,
      pronunciations: props.pronunciations,
    });

    return () => {
      EchoDOM.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    EchoDOM.configure({
      lang: props.lang,
      rate: props.rate,
      pitch: props.pitch,
      volume: props.volume,
      widgetPosition: props.widgetPosition,
      textZoom: props.textZoom,
      textScale: props.textScale,
      modes: props.modes,
      selector: props.selector,
      exclude: props.exclude,
      pronunciations: props.pronunciations,
    });
  }, [
    props.lang,
    props.rate,
    props.pitch,
    props.volume,
    props.widgetPosition,
    props.textZoom,
    props.textScale,
    props.modes,
    props.selector,
    props.exclude,
    props.pronunciations,
  ]);

  return null;
}

export default EchoDOMProvider;
