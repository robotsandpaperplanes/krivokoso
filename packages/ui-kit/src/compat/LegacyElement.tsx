import { useLayoutEffect, useRef } from 'react';

export type Attribute = string | number | boolean | undefined;
type EventHandler = (event: Event) => void;

function setAttribute(element: HTMLElement, name: string, value: Attribute) {
  if (value === undefined || value === false) element.removeAttribute(name);
  else if (value === true) element.setAttribute(name, '');
  else element.setAttribute(name, String(value));
}

export function LegacyElement({ tag, attributes, events }: {
  tag: string;
  attributes: Record<string, Attribute>;
  events: Record<string, EventHandler>;
}) {
  const host = useRef<HTMLSpanElement>(null);
  const control = useRef<HTMLElement>(null);
  const applied = useRef(attributes);
  const handlers = useRef(events);

  useLayoutEffect(() => { handlers.current = events; }, [events]);

  useLayoutEffect(() => {
    const element = document.createElement(tag);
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
    for (const [name, value] of Object.entries(attributes)) {
      if (applied.current[name] !== value) setAttribute(element, name, value);
    }
    applied.current = attributes;
  }, [attributes]);

  // The attribute API remains the public contract. React 19 would otherwise
  // assign getter-only properties such as the custom element's label.
  return <span ref={host} style={{ display: 'contents' }} />;
}
