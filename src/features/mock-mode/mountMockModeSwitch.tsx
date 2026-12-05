import { createRoot } from 'react-dom/client';

import styles from '../../styles/extension.css';

import { MockModeSwitch } from './MockModeSwitch';

export function mountMockModeSwitch() {
  const host = document.createElement('div');
  const shadow = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = styles;

  const mount = document.createElement('div');
  shadow.append(style, mount);
  host.style.display = 'block';
  document.documentElement.append(host);

  const root = createRoot(mount);
  root.render(<MockModeSwitch />);

  return () => {
    root.unmount();
    host.remove();
  };
}
