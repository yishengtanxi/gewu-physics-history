import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { lessonUrl } from './platform.js';

export function mount(page) {
  try {
    localStorage.removeItem('gewu-ai');
  } catch {
    // Storage may be disabled in private browsing.
  }
  const root = createRoot(document.getElementById('root'));
  // Canvas controllers need their elements as soon as this returns.
  flushSync(() => root.render(page));
  // Resolve real page links against the current lesson directory, including
  // teacher mounts and a lesson root opened without a trailing slash.
  document.querySelectorAll('a[href]').forEach(anchor => {
    const target = anchor.getAttribute('href');
    if (['index.html', 'game-friction.html', 'game-coulomb.html'].includes(target)) {
      anchor.href = lessonUrl(target);
    }
  });
}
