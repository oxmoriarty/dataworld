import { createAppSession } from './app/auth/appSession';
import { loadAppCloud } from './app/auth/createAppCloud';
import { mountApp } from './app/bootstrap';
import { startApp } from './app/startup';
import { initTheme } from './app/theme/theme';

// Before anything renders, so the first paint uses the stored theme (UI-1 AC3).
initTheme();

const root = document.getElementById('root');
if (!root) {
  throw new Error('Root element not found');
}
void startApp({
  root,
  loadCloud: () => loadAppCloud(),
  createSession: (auth) => createAppSession(auth),
  mount: mountApp,
});
