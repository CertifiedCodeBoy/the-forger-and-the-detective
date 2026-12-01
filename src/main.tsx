import { createRoot } from 'react-dom/client';
import '@fontsource/newsreader/400.css';
import '@fontsource/newsreader/600.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/800.css';
import '@fontsource/league-gothic/400.css';
import './styles.css';
import { App } from './App';
import { loadManifest } from './demo/store';

void loadManifest();

const root = document.getElementById('root');
if (root) createRoot(root).render(<App />);
