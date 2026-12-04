import { identityRevision, lessonUrl, requestLogin, requireIdentity } from './platform.js';

export async function review(answer) {
  const initialRevision = identityRevision();
  if (!await requireIdentity()) return null;
  if (initialRevision !== identityRevision()) return null;
  const current = identityRevision();
  try {
    const response = await fetch(lessonUrl('api/review'), {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(answer),
      signal: AbortSignal.timeout(15000),
    });
    if (current !== identityRevision()) return null;
    if (response.status === 401) {
      requestLogin();
      return null;
    }
    if (response.ok) {
      const { feedback } = await response.json();
      if (current === identityRevision() && typeof feedback === 'string') return feedback;
    }
  } catch {
    // Preserve the existing local guidance when online review is unavailable.
  }
  return null;
}
