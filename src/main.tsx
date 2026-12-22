import { createRoot } from 'react-dom/client';
import App from './App';
import { startDataSync } from './api';
import './global-styles.css';
import './shadcn.css';
import './pages/card-glow.css';
import './native-ui.css';
import './card-padding.css';
import './pages/interactions.css';
import './liquid-glass.css';

/* Com VITE_API_URL: login real e dados no banco. Sem ela: demonstração no navegador, como sempre. */
startDataSync();

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Elemento raiz do Grupo G+ não encontrado.');
}

createRoot(rootElement).render(<App />);
