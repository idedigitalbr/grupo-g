import { createRoot } from 'react-dom/client';
import App from './App';
import '../assets/css/tailwind.css';
import '../assets/css/styles.css';
import '../assets/css/premium.css';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Elemento raiz do Grupo G+ não encontrado.');
}

createRoot(rootElement).render(<App />);
