import { useId, useLayoutEffect, useRef } from 'react';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { Select as SelectPrimitive } from '@base-ui/react/select';
import styles from './fields.module.css';

interface FieldCopy {
  label: string;
  hint?: string;
  error?: string;
}

type TextFieldProps = FieldCopy & Omit<ComponentPropsWithoutRef<'input'>, 'id' | 'aria-invalid'> & {
  multiline?: false;
};
type TextAreaProps = FieldCopy & Omit<ComponentPropsWithoutRef<'textarea'>, 'id' | 'aria-invalid'> & {
  multiline: true;
};

function FieldMessage({ id, hint, error }: Pick<FieldCopy, 'hint' | 'error'> & { id: string }) {
  if (!hint && !error) return null;
  return <span id={id} role={error ? 'alert' : undefined} className={error ? styles.error : styles.hint}>
    {error || hint}
  </span>;
}

/** Labeled native input or textarea, with an optional associated message. */
export function TextField(props: TextFieldProps | TextAreaProps) {
  const id = useId();
  const field = {
    id,
    className: styles.input,
    'aria-invalid': Boolean(props.error) || undefined,
    'aria-describedby': props.error || props.hint ? id + '-message' : undefined,
  };
  const { label, hint, error } = props;
  let input;
  if (props.multiline) {
    const { label: _label, hint: _hint, error: _error, multiline: _multiline, ...attributes } = props;
    input = <textarea {...attributes} {...field} />;
  } else {
    const { label: _label, hint: _hint, error: _error, multiline: _multiline, ...attributes } = props;
    input = <input {...attributes} {...field} />;
  }
  return <div className={styles.field}>
    <label htmlFor={id} className={styles.label}>{label}</label>
    {input}
    <FieldMessage id={id + '-message'} hint={hint} error={error} />
  </div>;
}

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends FieldCopy {
  name?: string;
  value?: string | null;
  defaultValue?: string | null;
  options: readonly SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  onValueChange?: (value: string | null) => void;
}

/** Nota's single-selection field. Base UI manages its popup, focus, and keyboard behavior. */
export function Select({
  label, hint, error, name, value, defaultValue, options, placeholder, disabled, required, onValueChange,
}: SelectProps) {
  const id = useId();
  const portal = useRef<HTMLDivElement>(null);

  return <div ref={portal} className={styles.field}>
    <label id={id + '-label'} htmlFor={id} className={styles.label}>{label}</label>
    <SelectPrimitive.Root
      name={name}
      items={options}
      value={value}
      defaultValue={defaultValue}
      onValueChange={(selected) => onValueChange?.(selected)}
      disabled={disabled}
      required={required}
    >
      <SelectPrimitive.Trigger
        id={id}
        aria-labelledby={id + '-label'}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={hint || error ? id + '-message' : undefined}
        className={styles.selectTrigger}
      >
        <SelectPrimitive.Value placeholder={placeholder} />
        <SelectPrimitive.Icon aria-hidden="true">⌄</SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal container={portal}>
        <SelectPrimitive.Positioner alignItemWithTrigger={false} sideOffset={4} className={styles.positioner}>
          <SelectPrimitive.Popup className={styles.popup}>
            <SelectPrimitive.List>
              {options.map(({ value, label, disabled }) => (
                <SelectPrimitive.Item key={value} value={value} disabled={disabled} className={styles.option}>
                  <SelectPrimitive.ItemText>{label}</SelectPrimitive.ItemText>
                  <SelectPrimitive.ItemIndicator aria-hidden="true">✓</SelectPrimitive.ItemIndicator>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.List>
          </SelectPrimitive.Popup>
        </SelectPrimitive.Positioner>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
    <FieldMessage id={id + '-message'} hint={hint} error={error} />
  </div>;
}

export function Checkbox({ label, ...props }: Omit<ComponentPropsWithoutRef<'input'>, 'type' | 'children'> & { label: string }) {
  return <label className={styles.choice}>
    <input {...props} type="checkbox" />
    <span>{label}</span>
  </label>;
}

export function ProgressIndicator({ label, value, max, valueText }: {
  label: string; value?: number; max: number; valueText?: string;
}) {
  return <progress className={styles.progress} aria-label={label} aria-valuetext={valueText} value={value} max={max} />;
}

/** A controlled, native dialog. The browser manages modality and focus. */
export function Dialog({ open, title, children, onOpenChange }: {
  open: boolean; title: string; children: ReactNode; onOpenChange: (open: boolean) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return <dialog
    ref={ref}
    className={styles.dialog}
    aria-labelledby={titleId}
    onCancel={(event) => { event.preventDefault(); onOpenChange(false); }}
  >
    <h2 id={titleId} className={styles.dialogTitle}>{title}</h2>
    {children}
  </dialog>;
}
