import config from './nota-account-config.js';
import { initializeAccount, getAccountState } from './account-runtime.js';
import { mountAccountStatusNotice } from './account-ui.js';

await initializeAccount(config);
if (getAccountState().configured && !document.querySelector('script[src="/src/app.js"]')) {
  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = '/src/account.css';
  document.head.append(style);
  mountAccountStatusNotice();
}
