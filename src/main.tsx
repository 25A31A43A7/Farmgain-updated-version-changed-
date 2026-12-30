import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

// Detect Google Maps auth/quota/cross-origin script failures for graceful fallback banner
declare global {
  interface Window {
    gm_authFailure?: () => void;
    __farmgainMapsFailed?: boolean;
  }
}

const notifyMapsIssue = () => {
  window.__farmgainMapsFailed = true;
  window.dispatchEvent(new CustomEvent('farmgain:maps-error'));
};

window.gm_authFailure = notifyMapsIssue;

// Prevent masked cross-origin script errors (e.g. Google Maps JS inside sandboxed iframes)
// from bubbling up as fatal "Script error." alerts; fall back cleanly to the directory list.
window.addEventListener('error', (event) => {
  const isCrossOriginScriptError =
    event.message === 'Script error.' && !event.filename && event.lineno === 0;
  const isMapsScriptError =
    typeof event.filename === 'string' && event.filename.includes('maps.googleapis.com');
  if (isCrossOriginScriptError || isMapsScriptError) {
    event.preventDefault();
    notifyMapsIssue();
  }
});

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
