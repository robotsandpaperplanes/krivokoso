import { useNotaLocale } from '../locale';
import { useLayoutEffect, useRef } from 'react';

export type Attribute = string | number | boolean | undefined;
type LocalizedControl = HTMLElement & { notaLocale: ReturnType<typeof useNotaLocale> };
type EventHandler = (event: Event) => void;

function setAttribute(element: HTMLElement, name: string, value: Attribute) {
  if (value === undefined || value === false) element.removeAttribute(name);
  else if (value === true) element.setAttribute(name, '');
  else element.setAttribute(name, String(value));
}

export function ControlElement({ tag, attributes, events }: {
  tag: string;
  attributes: Record<string, Attribute>;
  events: Record<string, EventHandler>;
}) {
  const locale = useNotaLocale();
  const host = useRef<HTMLSpanElement>(null);
  const control = useRef<LocalizedControl>(null);
  const currentLocale = useRef(locale);
  const applied = useRef(attributes);
  const handlers = useRef(events);

  useLayoutEffect(() => {
    handlers.current = events;
    currentLocale.current = locale;
  }, [events, locale]);

  useLayoutEffect(() => {
    const element = document.createElement(tag) as LocalizedControl;
    element.notaLocale = currentLocale.current;
    const subscription = new AbortController();
    for (const [name, value] of Object.entries(applied.current)) setAttribute(element, name, value);
    for (const type of Object.keys(handlers.current)) {
      element.addEventListener(type, (event) => handlers.current[type]?.(event), { signal: subscription.signal });
    }
    control.current = element;
    host.current?.append(element);
    return () => {
      element.remove();
      subscription.abort();
      control.current = null;
    };
  }, [tag]);

  useLayoutEffect(() => {
    const element = control.current;
    if (!element) return;
    element.notaLocale = locale;
    for (const [name, value] of Object.entries(attributes)) {
      if (applied.current[name] !== value) setAttribute(element, name, value);
    }
    applied.current = attributes;
  }, [attributes, locale, tag]);

  // The attribute API remains the public contract. React 19 would otherwise
  // assign getter-only properties such as the custom element's label.
  return <span ref={host} style={{ display: 'contents' }} />;
}
