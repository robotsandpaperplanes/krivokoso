import { useLayoutEffect, useRef } from 'react';
import '../elements/kit-elements.js';
import { useInteractionSound } from '../sound';

import { ControlElement, type Attribute } from '../elements/ControlElement';

function useRestoreModel(name: string, value: Attribute) {
  const model = useRef(value);
  useLayoutEffect(() => { model.current = value; }, [value]);

  return (element: HTMLElement) => {
    // The Web Component handles the gesture first. Reconcile with the latest
    // React model after the host has had a chance to accept or reject the edit.
    queueMicrotask(() => {
      const current = model.current;
      if (!element.isConnected || current === undefined) return;
      if (typeof current === 'boolean') element.toggleAttribute(name, current);
      else if (element.getAttribute(name) !== String(current)) element.setAttribute(name, String(current));
    });
  };
}

interface ControlProps {
  label: string;
  disabled?: boolean;
  feedback?: { state: 'success' | 'retry'; message?: string };
}

function commonAttributes({ label, disabled, feedback }: ControlProps) {
  return { label, disabled, feedback: feedback?.state, 'feedback-message': feedback?.message };
}

export type ButtonTone = 'ivory' | 'dark' | 'amber';
export type ButtonIcon = 'play' | 'stop' | 'arrow' | 'reset' | 'sound';
export interface ButtonActivation { value: string; selected: boolean }

export interface ButtonProps extends ControlProps {
  tone?: ButtonTone;
  icon?: ButtonIcon;
  value?: string;
  toggle?: boolean;
  selected?: boolean;
  onActivate?: (activation: ButtonActivation) => void;
}

/** Nota's tactile momentary action or persistent toggle. */
export function Button({ tone = 'ivory', icon, value, toggle, selected, onActivate, ...props }: ButtonProps) {
  const restore = useRestoreModel('selected', selected);
  const sound = useInteractionSound();
  return <ControlElement
    key={icon}
    tag="nota-button"
    attributes={{ ...commonAttributes(props), tone, icon, value, toggle, selected }}
    events={{ activate: (event) => {
      sound.play('press');
      onActivate?.((event as CustomEvent<ButtonActivation>).detail);
      restore(event.currentTarget as HTMLElement);
    } }}
  />;
}

export interface SwitchProps extends ControlProps {
  checked?: boolean;
  defaultChecked?: boolean;
  variant?: 'slide' | 'rocker';
  onCheckedChange?: (checked: boolean) => void;
}

/** A labeled on/off control with native button interaction and switch semantics. */
export function Switch({ checked, defaultChecked, variant = 'slide', onCheckedChange, ...props }: SwitchProps) {
  const initial = useRef(defaultChecked);
  const restore = useRestoreModel('checked', checked);
  const sound = useInteractionSound();
  return <ControlElement
    tag="nota-toggle"
    attributes={{ ...commonAttributes(props), checked: checked ?? initial.current, variant }}
    events={{ change: (event) => {
      sound.play('switch');
      onCheckedChange?.((event as CustomEvent<{ value: boolean }>).detail.value);
      restore(event.currentTarget as HTMLElement);
    } }}
  />;
}

export interface SegmentOption { value: string; label: string }
export interface SegmentedControlProps extends ControlProps {
  options: readonly SegmentOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
}

/** Two to four related, mutually exclusive choices with roving keyboard focus. */
export function SegmentedControl({ options, value, defaultValue, onValueChange, ...props }: SegmentedControlProps) {
  const initial = useRef(defaultValue);
  const restore = useRestoreModel('value', value);
  const sound = useInteractionSound();
  const serialized = JSON.stringify(options);
  return <ControlElement
    key={serialized}
    tag="nota-segments"
    attributes={{ ...commonAttributes(props), options: serialized, value: value ?? initial.current }}
    events={{ change: (event) => {
      sound.play('switch');
      onValueChange?.((event as CustomEvent<{ value: string }>).detail.value);
      restore(event.currentTarget as HTMLElement);
    } }}
  />;
}

export interface RangeChange { value: number; source: 'pointer' | 'keyboard' }
export interface RotaryKnobProps extends ControlProps {
  min?: number;
  max?: number;
  step?: number;
  positions?: number;
  value?: number;
  defaultValue?: number;
  unit?: string;
  format?: 'number' | 'note';
  baseNote?: number;
  /** Optional interval, in value units, between continuous-control audio cues. */
  detentInterval?: number;
  /** Prominent, theme-aware numeric display for instrument panels. */
  readout?: 'large';
  onValueInput?: (change: RangeChange) => void;
  onValueChange?: (change: RangeChange) => void;
}

function Range({
  tag, min = 0, max = 100, step = 0.1, positions, value, defaultValue, unit,
  format, baseNote, detentInterval, readout, variant, positionLabels, onValueInput, onValueChange, ...props
}: SteppedFaderProps & { tag: 'nota-knob' | 'nota-fader' }) {
  const initial = useRef(defaultValue);
  const restore = useRestoreModel('value', value);
  const sound = useInteractionSound();
  const lastCueBucket = useRef<number | null>(null);
  useLayoutEffect(() => { lastCueBucket.current = null; }, [min, max, positions, detentInterval]);
  return <ControlElement
    key={JSON.stringify([min, max, step, positions, unit, format, baseNote, variant])}
    tag={tag}
    attributes={{
      ...commonAttributes(props), min, max, step, positions, unit, format, readout, variant,
      'position-labels': positionLabels && JSON.stringify(positionLabels),
      'base-note': baseNote, value: value ?? initial.current,
    }}
    events={{
      input: (event) => {
        const change = (event as CustomEvent<RangeChange>).detail;
        onValueInput?.(change);
        if (!detentInterval || detentInterval <= 0 || positions !== undefined) {
          sound.play('detent');
          return;
        }
        const bucket = Math.floor((change.value - min) / detentInterval);
        if (bucket !== lastCueBucket.current) {
          lastCueBucket.current = bucket;
          sound.play('detent');
        }
      },
      change: (event) => {
        onValueChange?.((event as CustomEvent<RangeChange>).detail);
        restore(event.currentTarget as HTMLElement);
      },
    }}
  />;
}

/** Use valid bounds with at least two positions when supplying detents. */
export function RotaryKnob(props: RotaryKnobProps) {
  return <Range tag="nota-knob" {...props} />;
}

export interface SteppedFaderProps extends RotaryKnobProps {
  /** The accent face uses a fixed four-detent 0–3 scale. */
  variant?: 'accent';
  /** Spoken names for the accent detents, ordered from 0 to 3. */
  positionLabels?: readonly string[];
}

/** A vertical range control with the same event contract as RotaryKnob. */
export function SteppedFader({ variant, ...props }: SteppedFaderProps) {
  return <Range tag="nota-fader" {...props} variant={variant}
    {...(variant === 'accent' ? { min: 0, max: 3, positions: 4, unit: '' } : {})} />;
}
