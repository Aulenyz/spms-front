import {createRoot} from 'react-dom/client';
// Antes que index.css, que ajusta los estilos de los avisos.
import 'react-toastify/dist/ReactToastify.css';
import './styles/tokens.css';
import './index.css';
import App from './App.tsx';
import {installChunkRecovery} from './app/routing/chunkRecovery.ts';
import '@fortawesome/fontawesome-free/css/fontawesome.min.css';
import '@fortawesome/fontawesome-free/css/solid.min.css';
import '@fortawesome/fontawesome-free/css/regular.min.css';
import '@fortawesome/fontawesome-free/css/v4-shims.min.css';

installChunkRecovery();

createRoot(document.getElementById('root')!).render(
    <App />
)
