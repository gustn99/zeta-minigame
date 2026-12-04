import { createRoot } from 'react-dom/client';

import { CommandLauncher } from './features/command-menu/CommandLauncher';
import { publishRoomToFrames } from './integrations/zeta/roomMessaging';
import styles from './styles/extension.css';

const isZeta = location.origin === 'https://zeta-ai.io';
const isChatFrame = location.origin === 'https://frame.pingpong.ai'
  && Array.from(location.ancestorOrigins ?? []).includes('https://zeta-ai.io');

if (window === window.top && isZeta) {
  const stop = publishRoomToFrames();

  window.addEventListener('pagehide', event => {
    if (!event.persisted) stop();
  });
} else if (isChatFrame) {
  const host = document.createElement('div');
  const shadow = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = styles;

  const mount = document.createElement('div');
  shadow.append(style, mount);
  host.style.display = 'block';
  document.documentElement.append(host);

  const commandColor = getComputedStyle(host).getPropertyValue('--color-primary-300').trim();
  const root = createRoot(mount);
  root.render(<CommandLauncher commandColor={commandColor} />);

  window.addEventListener('pagehide', event => {
    if (event.persisted) return;

    root.unmount();
    host.remove();
  });
}
