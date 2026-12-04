import { createRoot } from 'react-dom/client';

import { KeySettings } from './features/api-key/KeySettings';
import styles from './styles/extension.css';

const host = document.createElement('div');
const shadow = host.attachShadow({ mode: 'open' });
const style = document.createElement('style');
style.textContent = styles;

const mount = document.createElement('div');
shadow.append(style, mount);
Object.assign(host.style, { display: 'block', position: 'static', pointerEvents: 'auto' });
document.body.style.margin = '0';
document.body.append(host);

createRoot(mount).render(<KeySettings />);
