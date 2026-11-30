import { getKitPreferences } from './kit-i18n.js';
import { getLearnerPreferences } from './learner-storage.js';
import { changePassword, getAccountState, resolveGuestImport, retryAccountSync, signIn, signOut } from './account-runtime.js';

const accountCopy = {
  en: {
    account: 'Account', settings: 'Account settings', close: 'Close',
    signIn: 'Sign in', email: 'Email', password: 'Password', show: 'Show', hide: 'Hide',
    guest: 'Continue without an account',
    unavailable: 'Account sign-in is unavailable here.', connecting: 'Connecting to your account…',
    signingIn: 'Signing in…', language: 'Language', instrument: 'Preferred instrument',
    piano: 'Piano', guitar: 'Guitar', sync: 'Sync', retry: 'Retry sync',
    saved: 'Up to date', syncing: 'Saving changes…', offline: 'Sync paused. The app will retry when you’re back online.',
    expired: 'Your session expired. Sign in again to sync.', attention: 'Some changes could not be saved. Try syncing again.',
    changePassword: 'Change password', currentPassword: 'Current password', newPassword: 'New password',
    savePassword: 'Save password', savingPassword: 'Saving password…', passwordChanged: 'Password changed.',
    signOut: 'Sign out', signingOut: 'Signing out…',
    importTitle: 'Bring your guest progress?',
    importDetail: 'Copy lesson progress from this browser into your account. Your account keeps its existing progress, and the guest copy stays on this device.',
    importProgress: 'Copy guest progress', useAccount: 'Use account progress', importing: 'Copying progress…',
    invalid_credentials: 'Check the email and password and try again.', weak_password: 'Choose a stronger password.',
    invalid_current_password: 'Check your current password and try again.',
    same_password: 'Choose a password that differs from your current one.',
    reauthentication_needed: 'Sign in again before changing your password.',
    network: 'Could not connect. Check your connection and try again.', rate_limit: 'Too many requests. Wait a moment and try again.',
    unknown: 'Something went wrong. Please try again.',
  },
  ru: {
    account: 'Аккаунт', settings: 'Настройки аккаунта', close: 'Закрыть',
    signIn: 'Войти', email: 'Электронная почта', password: 'Пароль', show: 'Показать', hide: 'Скрыть',
    guest: 'Продолжить без аккаунта',
    unavailable: 'Вход в аккаунт здесь недоступен.', connecting: 'Подключаемся к аккаунту…',
    signingIn: 'Входим…', language: 'Язык', instrument: 'Предпочитаемый инструмент',
    piano: 'Фортепиано', guitar: 'Гитара', sync: 'Синхронизация', retry: 'Повторить синхронизацию',
    saved: 'Данные синхронизированы', syncing: 'Сохраняем изменения…', offline: 'Синхронизация приостановлена. Она возобновится, когда появится связь.',
    expired: 'Срок сеанса истёк. Войдите снова, чтобы возобновить синхронизацию.',
    attention: 'Часть изменений не удалось сохранить. Повторите синхронизацию.',
    changePassword: 'Изменить пароль', currentPassword: 'Текущий пароль', newPassword: 'Новый пароль',
    savePassword: 'Сохранить пароль', savingPassword: 'Сохраняем пароль…', passwordChanged: 'Пароль изменён.',
    signOut: 'Выйти', signingOut: 'Выходим…',
    importTitle: 'Перенести гостевой прогресс?',
    importDetail: 'Прогресс уроков из этого браузера будет добавлен к прогрессу аккаунта. Гостевой прогресс сохранится на этом устройстве.',
    importProgress: 'Скопировать гостевой прогресс', useAccount: 'Продолжить с прогрессом аккаунта', importing: 'Копируем прогресс…',
    invalid_credentials: 'Проверьте адрес почты и пароль и попробуйте снова.', weak_password: 'Выберите более надёжный пароль.',
    invalid_current_password: 'Проверьте текущий пароль и попробуйте снова.',
    same_password: 'Выберите пароль, отличный от текущего.',
    reauthentication_needed: 'Войдите снова, чтобы изменить пароль.',
    network: 'Не удалось подключиться. Проверьте соединение и попробуйте снова.', rate_limit: 'Слишком много запросов. Подождите и попробуйте снова.',
    unknown: 'Произошла ошибка. Попробуйте снова.',
  },
};

const languageNames = { en: 'English', ru: 'Русский', es: 'Español' };
const errorAliases = { session_expired: 'expired', not_configured: 'unavailable' };

function accountLanguage() {
  return getKitPreferences().language === 'ru' ? 'ru' : 'en';
}

export function accountEntryLabel() {
  return accountCopy[accountLanguage()].account;
}

export function accountSyncNotice() {
  const { status } = getAccountState();
  return ['offline', 'attention', 'expired'].includes(status) ? accountCopy[accountLanguage()][status] : '';
}

export function mountAccountStatusNotice() {
  if (document.querySelector('.account-floating-notice')) return;
  const notice = document.createElement('p');
  notice.className = 'account-floating-notice';
  notice.setAttribute('role', 'status');
  function update() {
    const message = accountSyncNotice();
    notice.lang = accountLanguage();
    if (notice.textContent !== message) notice.textContent = message;
  }
  document.body.append(notice);
  window.addEventListener('nota-account', update);
  window.addEventListener('nota-preferences', update);
  update();
}

function passwordField(copy, name, label, autocomplete) {
  const id = `nota-account-${name}`;
  return `<div class="account-field">
    <label for="${id}">${label}</label>
    <div class="account-password-row">
      <input class="account-input" id="${id}" name="${name}" type="password" autocomplete="${autocomplete}" autocapitalize="none" spellcheck="false" required>
      <button class="outline-button account-button" type="button" data-account-password="${id}" data-account-password-label="${label.toLowerCase()}" aria-label="${copy.show} ${label.toLowerCase()}" aria-controls="${id}">${copy.show}</button>
    </div>
  </div>`;
}

function signInPanel(copy) {
  return `<p class="account-status" role="status"></p>
    <form class="account-form" method="dialog" data-account-form="sign-in">
      <div class="account-field">
        <label for="nota-account-email">${copy.email}</label>
        <input class="account-input" id="nota-account-email" name="email" type="email" autocomplete="username" autocapitalize="none" spellcheck="false" required>
      </div>
      ${passwordField(copy, 'password', copy.password, 'current-password')}
      <div class="account-actions">
        <button class="primary-button account-button" type="submit" data-account-operation="signIn">${copy.signIn}</button>
        <button class="outline-button account-button" type="button" data-account-action="close">${copy.guest}</button>
      </div>
    </form>`;
}

function settingsPanel(copy) {
  return `<dl class="account-settings">
      <div class="account-setting"><dt>${copy.email}</dt><dd><bdi data-account-email></bdi></dd></div>
      <div class="account-setting"><dt>${copy.language}</dt><dd data-account-language></dd></div>
      <div class="account-setting"><dt>${copy.instrument}</dt><dd data-account-instrument></dd></div>
      <div class="account-setting"><dt>${copy.sync}</dt><dd class="account-status" role="status"></dd></div>
    </dl>
    <button class="outline-button account-button" type="button" data-account-operation="retry" hidden>${copy.retry}</button>
    <details class="account-password-settings">
      <summary class="account-summary">${copy.changePassword}</summary>
      <form class="account-form" method="dialog" data-account-form="password">
        <input type="text" name="username" autocomplete="username" hidden>
        ${passwordField(copy, 'current', copy.currentPassword, 'current-password')}
        ${passwordField(copy, 'next', copy.newPassword, 'new-password')}
        <div class="account-actions"><button class="primary-button account-button" type="submit" data-account-operation="changePassword">${copy.savePassword}</button></div>
      </form>
    </details>
    <div class="account-actions"><button class="outline-button account-button" type="button" data-account-operation="signOut">${copy.signOut}</button></div>`;
}

function importPanel(copy) {
  return `<p class="account-copy">${copy.importDetail}</p>
    <div class="account-actions">
      <button class="primary-button account-button" type="button" data-account-operation="import">${copy.importProgress}</button>
      <button class="outline-button account-button" type="button" data-account-operation="skip">${copy.useAccount}</button>
    </div>`;
}

function unavailablePanel(copy) {
  return `<p class="account-copy">${copy.unavailable}</p>
    <div class="account-actions"><button class="outline-button account-button" type="button" data-account-action="close">${copy.guest}</button></div>`;
}

function modeFor(state) {
  if (!state.configured) return 'unavailable';
  if (!state.email || state.status === 'expired') return 'signIn';
  return state.guestImport ? 'import' : 'settings';
}

const panels = {
  signIn: { title: 'signIn', content: signInPanel },
  settings: { title: 'settings', content: settingsPanel },
  import: { title: 'importTitle', content: importPanel },
  unavailable: { title: 'account', content: unavailablePanel },
};

const operationLabels = {
  signIn: ['signIn', 'signingIn'], changePassword: ['savePassword', 'savingPassword'],
  signOut: ['signOut', 'signingOut'], retry: ['retry', 'syncing'],
  import: ['importProgress', 'importing'], skip: ['useAccount', 'connecting'],
};

export function mountAccountUI() {
  if (document.querySelector('.account-dialog')) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'account-dialog';
  dialog.setAttribute('aria-labelledby', 'nota-account-title');
  dialog.innerHTML = `<div class="account-heading">
    <h2 class="account-title" id="nota-account-title" tabindex="-1"></h2>
    <button class="icon-button account-close" type="button" data-account-action="close"><span aria-hidden="true">×</span></button>
  </div>
  <div class="account-panel"></div>
  <p class="account-feedback" role="alert"></p>
  <p class="account-feedback" role="status"></p>`;
  document.body.append(dialog);

  const title = dialog.querySelector('.account-title');
  const close = dialog.querySelector('.account-close');
  const panel = dialog.querySelector('.account-panel');
  const errorMessage = dialog.querySelector('.account-feedback[role="alert"]');
  const successMessage = dialog.querySelector('.account-feedback[role="status"]');
  let language, mode, busy, opener, offeredEmail, errorKey, successKey;

  function showMessage(element, key, copy) {
    const message = copy[key] ?? '';
    if (element.textContent !== message) element.textContent = message;
  }

  function focusStart() {
    const first = panel.querySelector('#nota-account-email:not(:disabled)') ?? title;
    first.focus({ preventScroll: true });
  }

  function render() {
    const state = getAccountState();
    const nextLanguage = accountLanguage();
    const nextMode = modeFor(state);
    const copy = accountCopy[nextLanguage];
    const modeChanged = mode !== nextMode;
    const panelChanged = modeChanged || language !== nextLanguage;
    if (panelChanged) {
      if (modeChanged) errorKey = successKey = undefined;
      language = nextLanguage;
      mode = nextMode;
      dialog.lang = language;
      close.setAttribute('aria-label', copy.close);
      title.textContent = copy[panels[mode].title];
      panel.innerHTML = panels[mode].content(copy);
    }

    if (mode === 'settings') {
      const { instrument } = getLearnerPreferences();
      const preferredLanguage = getKitPreferences().language;
      const languageValue = panel.querySelector('[data-account-language]');
      languageValue.textContent = languageNames[preferredLanguage] ?? languageNames.en;
      languageValue.lang = languageNames[preferredLanguage] ? preferredLanguage : 'en';
      panel.querySelector('[data-account-instrument]').textContent = copy[instrument === 'guitar' ? 'guitar' : 'piano'];
      panel.querySelector('[data-account-email]').textContent = state.email;
      const username = panel.querySelector('[name="username"]');
      if (username.value !== state.email) username.value = state.email;
      showMessage(panel.querySelector('.account-status'), copy[state.status] ? state.status : 'syncing', copy);
      panel.querySelector('[data-account-operation="retry"]').hidden = !['offline', 'attention'].includes(state.status) && busy !== 'retry';
    }
    if (mode === 'signIn') {
      const connecting = state.status === 'connecting';
      panel.querySelector('[name="email"]').disabled = connecting;
      panel.querySelector('[name="password"]').disabled = connecting;
      panel.querySelector('[data-account-password]').disabled = connecting;
      showMessage(panel.querySelector('.account-status'), connecting || state.status === 'expired' ? state.status : null, copy);
    }
    for (const control of panel.querySelectorAll('[data-account-operation]')) {
      const operation = control.dataset.accountOperation;
      control.disabled = Boolean(busy || state.status === 'connecting' && mode === 'signIn');
      control.textContent = copy[operationLabels[operation][busy === operation ? 1 : 0]];
    }
    close.disabled = busy === 'signIn';
    const guest = panel.querySelector('[data-account-action="close"]');
    if (guest) guest.disabled = close.disabled;
    showMessage(errorMessage, errorKey, copy);
    showMessage(successMessage, successKey, copy);
    if (panelChanged && dialog.open) focusStart();
  }

  function open(source) {
    if (dialog.open) return;
    opener = source;
    render();
    dialog.showModal();
    focusStart();
  }

  function offerImport() {
    const state = getAccountState();
    if (modeFor(state) !== 'import' || state.email === offeredEmail) return;
    const source = document.querySelector('[data-account-open]');
    if (!source || document.querySelector('dialog[open]:not(.account-dialog)')) return;
    offeredEmail = state.email;
    open(source);
  }

  async function run(operation, action, completed) {
    if (busy) return;
    busy = operation;
    const focused = document.activeElement;
    errorKey = successKey = undefined;
    render();
    try {
      await action();
      if (dialog.open) completed?.();
    } catch (error) {
      if (dialog.open) {
        const code = error?.code === 'invalid_credentials' && operation === 'changePassword' ? 'invalid_current_password' : error?.code;
        const key = errorAliases[code] ?? code;
        errorKey = Object.hasOwn(accountCopy.en, key) ? key : 'unknown';
      }
    } finally {
      busy = undefined;
      if (dialog.open) {
        render();
        if (!dialog.contains(document.activeElement) && focused?.isConnected) focused.focus({ preventScroll: true });
      }
    }
  }

  function showPassword(toggle, reveal) {
    const input = dialog.querySelector(`#${toggle.dataset.accountPassword}`);
    const label = accountCopy[language][reveal ? 'hide' : 'show'];
    input.type = reveal ? 'text' : 'password';
    toggle.textContent = label;
    toggle.setAttribute('aria-label', `${label} ${toggle.dataset.accountPasswordLabel}`);
  }

  function resetForm(form) {
    if (!form) return;
    form.reset();
    for (const toggle of form.querySelectorAll('[data-account-password]')) showPassword(toggle, false);
  }

  dialog.addEventListener('keydown', event => event.stopPropagation());
  dialog.addEventListener('cancel', event => { if (busy === 'signIn') event.preventDefault(); });
  dialog.addEventListener('close', () => {
    errorKey = successKey = undefined;
    mode = undefined;
    panel.replaceChildren();
    errorMessage.textContent = successMessage.textContent = '';
    (opener?.isConnected ? opener : document.querySelector('[data-account-open]'))?.focus({ preventScroll: true });
  });
  dialog.addEventListener('click', event => {
    if (event.target.closest('[data-account-action="close"]')) {
      dialog.close();
      return;
    }
    const toggle = event.target.closest('[data-account-password]');
    if (toggle) {
      showPassword(toggle, dialog.querySelector(`#${toggle.dataset.accountPassword}`).type === 'password');
      return;
    }
    const operations = { import: () => resolveGuestImport(true), skip: () => resolveGuestImport(false), signOut, retry: retryAccountSync };
    const operation = event.target.closest('[data-account-operation]')?.dataset.accountOperation;
    if (Object.hasOwn(operations, operation)) void run(operation, operations[operation]);
  });
  dialog.addEventListener('submit', event => {
    event.preventDefault();
    const form = event.target;
    const fields = new FormData(form);
    if (form.dataset.accountForm === 'sign-in') {
      const email = String(fields.get('email')).trim();
      const password = String(fields.get('password'));
      void run('signIn', () => signIn(email, password), () => resetForm(form.isConnected ? form : null));
    }
    if (form.dataset.accountForm === 'password') {
      const current = String(fields.get('current'));
      const next = String(fields.get('next'));
      void run('changePassword', () => changePassword(current, next), () => {
        if (form.isConnected) {
          resetForm(form);
          const details = form.closest('details');
          details.open = false;
          details.querySelector('summary').focus({ preventScroll: true });
        }
        successKey = 'passwordChanged';
      });
    }
  });

  document.addEventListener('click', event => {
    const trigger = event.target.closest('[data-account-open]');
    if (trigger) open(trigger);
  });
  function updateNotice() {
    const notice = document.querySelector('[data-account-sync-notice]');
    const message = accountSyncNotice();
    if (notice) {
      notice.lang = accountLanguage();
      if (notice.textContent !== message) notice.textContent = message;
    }
  }
  window.addEventListener('nota-account', () => {
    if (dialog.open) render();
    updateNotice();
    offerImport();
  });
  window.addEventListener('nota-preferences', () => {
    if (dialog.open) render();
    updateNotice();
  });
  updateNotice();
  offerImport();
}
