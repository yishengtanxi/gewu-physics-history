export function lessonRoot() {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  if (/\/[^/]+\.html?$/i.test(url.pathname)) {
    url.pathname = url.pathname.slice(0, url.pathname.lastIndexOf('/') + 1);
  } else if (!url.pathname.endsWith('/')) {
    url.pathname += '/';
  }
  return url;
}

export function lessonUrl(path) {
  return new URL(path, lessonRoot()).href;
}

let student = null;
let revision = 0;
let snapshotKey;
let session;
let loginDispatching = false;

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
  }
  return value;
}

export function identityRevision() {
  return revision;
}

export function readIdentity() {
  return student;
}

export function confirmIdentity() {
  const current = ++revision;
  student = null;
  session = fetch(lessonUrl('api/session'), { credentials: 'same-origin', cache: 'no-store' })
    .then(async response => {
      if (!response.ok) throw new Error('session_unavailable');
      const result = await response.json();
      if (current === revision) student = result.student || null;
      return current === revision ? student : null;
    })
    .catch(() => null);
  return session;
}

export function requestLogin() {
  if (loginDispatching) return;
  loginDispatching = true;
  try {
    window.frameElement?.dispatchEvent(new CustomEvent('rdfz:lesson-identity'));
  } finally {
    queueMicrotask(() => { loginDispatching = false; });
  }
}

window.addEventListener('message', event => {
  if (event.source !== window.parent || event.origin !== window.location.origin ||
      event.data?.type !== 'rdfz:lesson-identity-changed') return;
  const key = JSON.stringify(canonical(event.data.student ?? null));
  if (key === snapshotKey) return;
  snapshotKey = key;
  void confirmIdentity();
});

// Install the listener before the initial asynchronous session read.
void confirmIdentity();

export async function requireIdentity() {
  for (;;) {
    const pending = session;
    await pending;
    if (pending !== session) continue;
    if (student) return true;
    requestLogin();
    return false;
  }
}
