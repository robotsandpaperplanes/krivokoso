import { useId, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { useNotaLocale } from '../locale';
import { Button, TextField } from '../primitives';
import styles from './AccountPanel.module.css';

export interface AccountPanelState {
  phase: 'guest' | 'signed-in' | 'expired' | 'loading' | 'unavailable';
  email?: string;
  sync?: 'syncing' | 'synced' | 'offline' | 'error';
  pending?: boolean;
  importAvailable?: boolean;
}

export interface AccountPanelActions {
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  changePassword(current: string, next: string): Promise<void>;
  chooseImport(importGuest: boolean): Promise<void>;
  retry(): void;
}

const copy = {
  account: ['Account', 'Аккаунт', 'Cuenta'],
  guest: ['You’re learning as a guest.', 'Вы занимаетесь в гостевом режиме.', 'Estás aprendiendo como invitado.'],
  loading: ['Checking your session…', 'Проверяем сеанс…', 'Comprobando tu sesión…'],
  unavailable: ['Account sign-in is unavailable.', 'Вход в аккаунт недоступен.', 'El inicio de sesión no está disponible.'],
  expired: ['Your session expired. Sign in again to sync your progress.', 'Срок сеанса истёк. Войдите снова, чтобы синхронизировать прогресс.', 'Tu sesión ha caducado. Vuelve a iniciar sesión para sincronizar tu progreso.'],
  signIn: ['Sign in', 'Войти', 'Iniciar sesión'],
  signOut: ['Sign out', 'Выйти', 'Cerrar sesión'],
  email: ['Email', 'Электронная почта', 'Correo electrónico'],
  password: ['Password', 'Пароль', 'Contraseña'],
  currentPassword: ['Current password', 'Текущий пароль', 'Contraseña actual'],
  newPassword: ['New password', 'Новый пароль', 'Nueva contraseña'],
  changePassword: ['Change password', 'Изменить пароль', 'Cambiar contraseña'],
  savePassword: ['Save password', 'Сохранить пароль', 'Guardar contraseña'],
  passwordChanged: ['Password changed.', 'Пароль изменён.', 'Contraseña cambiada.'],
  cancel: ['Cancel', 'Отмена', 'Cancelar'],
  signedIn: ['Signed in', 'Вы вошли в аккаунт', 'Sesión iniciada'],
  syncing: ['Syncing progress…', 'Синхронизируем прогресс…', 'Sincronizando el progreso…'],
  synced: ['Progress synced.', 'Прогресс синхронизирован.', 'Progreso sincronizado.'],
  offline: ['Sync is paused until you’re back online.', 'Синхронизация возобновится, когда появится связь.', 'La sincronización se reanudará cuando recuperes la conexión.'],
  error: ['Could not sync progress.', 'Не удалось синхронизировать прогресс.', 'No se pudo sincronizar el progreso.'],
  pending: ['Changes on this device are waiting to sync.', 'Изменения на этом устройстве ожидают синхронизации.', 'Hay cambios de este dispositivo pendientes de sincronizar.'],
  retry: ['Retry sync', 'Повторить синхронизацию', 'Reintentar sincronización'],
  importDetail: ['Copy guest progress and settings to your account? Your account settings take priority, and the guest copy stays in this browser.', 'Скопировать гостевой прогресс и настройки в аккаунт? Выбранные в аккаунте настройки имеют приоритет, а гостевые данные останутся в этом браузере.', '¿Copiar el progreso y los ajustes de invitado a tu cuenta? Los ajustes de tu cuenta tienen prioridad y la copia de invitado se queda en este navegador.'],
  importProgress: ['Copy guest progress', 'Скопировать гостевой прогресс', 'Copiar progreso de invitado'],
  skipImport: ['Continue without copying', 'Продолжить без копирования', 'Continuar sin copiar'],
  working: ['Please wait…', 'Подождите…', 'Espera un momento…'],
  invalid_credentials: ['Check your email and password and try again.', 'Проверьте адрес почты и пароль и попробуйте снова.', 'Revisa tu correo y contraseña e inténtalo de nuevo.'],
  invalidCurrentPassword: ['Check your current password and try again.', 'Проверьте текущий пароль и попробуйте снова.', 'Revisa tu contraseña actual e inténtalo de nuevo.'],
  weak_password: ['Choose a stronger password.', 'Выберите более надёжный пароль.', 'Elige una contraseña más segura.'],
  same_password: ['Choose a password that differs from your current one.', 'Выберите пароль, отличный от текущего.', 'Elige una contraseña diferente de la actual.'],
  rate_limit: ['Too many requests. Wait a moment and try again.', 'Слишком много запросов. Подождите и попробуйте снова.', 'Demasiadas solicitudes. Espera un momento e inténtalo de nuevo.'],
  network: ['Could not connect. Check your connection and try again.', 'Не удалось подключиться. Проверьте соединение и попробуйте снова.', 'No se pudo conectar. Comprueba tu conexión e inténtalo de nuevo.'],
  session_expired: ['Sign in again to continue.', 'Войдите снова, чтобы продолжить.', 'Vuelve a iniciar sesión para continuar.'],
  unknown: ['Something went wrong. Please try again.', 'Произошла ошибка. Попробуйте снова.', 'Algo salió mal. Inténtalo de nuevo.'],
} as const;

type Message = keyof typeof copy;
type Translate = (message: Message) => string;
const errorCodes = ['invalid_credentials', 'weak_password', 'same_password', 'rate_limit', 'network', 'session_expired'] as const;
type AccountError = typeof errorCodes[number] | 'unknown' | 'invalidCurrentPassword';

function useAccountAction() {
  const active = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<AccountError>();

  async function run(action: () => Promise<void>, changingPassword = false) {
    if (active.current) return false;
    active.current = true;
    setBusy(true);
    setError(undefined);
    try {
      await action();
      return true;
    } catch (reason) {
      const code = errorCodes.find(value => reason instanceof Error && value === reason.message);
      setError(changingPassword && code === 'invalid_credentials' ? 'invalidCurrentPassword' : code ?? 'unknown');
      return false;
    } finally {
      active.current = false;
      setBusy(false);
    }
  }

  return { busy, error, run, clearError: () => setError(undefined) };
}

function AccountFeedback({ text, busy, error }: { text: Translate; busy: boolean; error?: AccountError }) {
  if (error) return <p className={styles.error} role="alert">{text(error)}</p>;
  if (busy) return <p className={styles.status} role="status">{text('working')}</p>;
  return null;
}

function SignInForm({ text, signIn }: { text: Translate; signIn: AccountPanelActions['signIn'] }) {
  const [open, setOpen] = useState(false);
  const focusOnChange = useRef(false);
  const group = useRef<HTMLDivElement>(null);
  const { busy, error, run, clearError } = useAccountAction();

  useLayoutEffect(() => {
    if (focusOnChange.current) group.current?.querySelector<HTMLElement>(open ? 'input' : 'button')?.focus();
    focusOnChange.current = false;
  }, [open]);

  function show(next: boolean) {
    clearError();
    focusOnChange.current = true;
    setOpen(next);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const password = form.elements.namedItem('password') as HTMLInputElement;
    password.value = '';
    void run(() => signIn(String(fields.get('email')).trim(), String(fields.get('password'))));
  }

  return <div ref={group} className={styles.group}>
    {open ? <form className={styles.form} onSubmit={submit}>
      <TextField name="email" label={text('email')} type="email" autoComplete="username" autoCapitalize="none" required disabled={busy} />
      <TextField name="password" label={text('password')} type="password" autoComplete="current-password" required disabled={busy} />
      {/* Enables implicit submission from either input while keeping the tactile action visible. */}
      <button type="submit" hidden disabled={busy} />
      <div className={styles.actions}>
        <Button label={text('signIn')} disabled={busy} onActivate={() => group.current?.querySelector('form')?.requestSubmit()} />
        <Button label={text('cancel')} tone="dark" disabled={busy} onActivate={() => show(false)} />
      </div>
      <AccountFeedback text={text} busy={busy} error={error} />
    </form> : <div className={styles.actions}><Button label={text('signIn')} onActivate={() => show(true)} /></div>}
  </div>;
}

function SignedInPanel({ text, state, actions }: { text: Translate; state: AccountPanelState; actions: AccountPanelActions }) {
  const [editing, setEditing] = useState(false);
  const [passwordChanged, setPasswordChanged] = useState(false);
  const moveFocus = useRef(false);
  const passwordGroup = useRef<HTMLDivElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const { busy, error, run, clearError } = useAccountAction();

  useLayoutEffect(() => {
    if (moveFocus.current) passwordGroup.current?.querySelector<HTMLElement>(editing ? 'input[type="password"]' : 'button')?.focus();
    moveFocus.current = false;
  }, [editing]);

  function edit(next: boolean) {
    clearError();
    moveFocus.current = true;
    setEditing(next);
    setPasswordChanged(false);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    event.currentTarget.reset();
    void run(() => actions.changePassword(String(fields.get('current')), String(fields.get('next'))), true).then(success => {
      if (success) {
        edit(false);
        setPasswordChanged(true);
      }
    });
  }

  return <>
    <p className={styles.text}>{text('signedIn')}{state.email && <> · <bdi>{state.email}</bdi></>}</p>
    <p className={styles.status} role="status">
      {state.sync && text(state.sync)}{state.pending && <> {text('pending')}</>}
    </p>
    {state.sync === 'error' && <div className={styles.actions}>
      <Button label={text('retry')} tone="dark" disabled={busy} onActivate={actions.retry} />
    </div>}
    {state.importAvailable && <div className={styles.group}>
      <p className={styles.text}>{text('importDetail')}</p>
      <div className={styles.actions}>
        <Button label={text('importProgress')} disabled={busy} onActivate={() => void run(() => actions.chooseImport(true))} />
        <Button label={text('skipImport')} tone="dark" disabled={busy} onActivate={() => void run(() => actions.chooseImport(false))} />
      </div>
    </div>}
    <div className={styles.group} ref={passwordGroup}>
      {editing ? <form ref={form} className={styles.form} onSubmit={submit}>
        {state.email && <input type="text" name="username" autoComplete="username" value={state.email} readOnly hidden />}
        <TextField name="current" label={text('currentPassword')} type="password" autoComplete="current-password" required disabled={busy} />
        <TextField name="next" label={text('newPassword')} type="password" autoComplete="new-password" required disabled={busy} />
        <button type="submit" hidden disabled={busy} />
        <div className={styles.actions}>
          <Button label={text('savePassword')} disabled={busy} onActivate={() => form.current?.requestSubmit()} />
          <Button label={text('cancel')} tone="dark" disabled={busy} onActivate={() => edit(false)} />
        </div>
      </form> : <div className={styles.actions}>
        <Button label={text('changePassword')} tone="dark" disabled={busy} onActivate={() => edit(true)} />
        <Button label={text('signOut')} tone="dark" disabled={busy} onActivate={() => void run(actions.signOut)} />
      </div>}
    </div>
    <AccountFeedback text={text} busy={busy} error={error} />
    {passwordChanged && <p className={styles.status} role="status">{text('passwordChanged')}</p>}
  </>;
}

/** Preferences account controls, with authentication and persistence supplied by the host. */
export function AccountPanel({ state, actions }: { state: AccountPanelState; actions: AccountPanelActions }) {
  const { language } = useNotaLocale();
  const titleId = useId();
  const text: Translate = message => copy[message][language === 'ru' ? 1 : language === 'es' ? 2 : 0];

  return <section className={styles.panel} aria-labelledby={titleId}>
    <h3 id={titleId} className={styles.title}>{text('account')}</h3>
    {state.phase === 'signed-in' ? <SignedInPanel key={state.email} text={text} state={state} actions={actions} /> : <>
      <p className={styles.status} role="status">{text(state.phase)}</p>
      {(state.phase === 'guest' || state.phase === 'expired') && <SignInForm key={state.phase} text={text} signIn={actions.signIn} />}
    </>}
  </section>;
}
