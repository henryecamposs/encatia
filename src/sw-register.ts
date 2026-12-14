// Fecha y hora: 2026-12-14 15:35:00-04:00 (America/Caracas)
let activeBuildId = 'prod';
let registrationPromise: Promise<ServiceWorkerRegistration | null> | null = null;
let listenersBound = false;

function performSwRegister(buildId: string): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return Promise.resolve(null);
  }
  const swUrl = `/sw.js?v=${encodeURIComponent(buildId)}`;
  return navigator.serviceWorker
    .register(swUrl, { scope: '/', updateViaCache: 'none' })
    .then((registration) => {
      if (registration.waiting) {
        registration.waiting.postMessage({ type: 'SKIP_WAITING' });
      }

      registration.addEventListener('updatefound', () => {
        const worker = registration.installing;
        if (!worker) return;
        worker.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) {
            worker.postMessage({ type: 'SKIP_WAITING' });
          }
        });
      });

      if (!listenersBound) {
        listenersBound = true;
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            void registration.update().catch(() => undefined);
          }
        });
      }

      return registration;
    })
    .catch(() => null);
}

export function registerServiceWorker(buildId: string): void {
  activeBuildId = buildId || 'prod';
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  if (import.meta.env.DEV || import.meta.env.MODE === 'test') return;

  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (refreshing) return;
    refreshing = true;
    window.location.reload();
  });

  // Registro inmediato sin esperar exclusivamente a window.load (evita hangs en PushManager)
  if (!registrationPromise) {
    registrationPromise = performSwRegister(activeBuildId);
  }
}

/**
 * Garantiza un ServiceWorkerRegistration activo dentro de un tiempo máximo acotado
 * para que `pushManager.subscribe()` nunca se quede colgado indefinidamente.
 */
export async function ensureServiceWorkerReady(
  timeoutMs = 8000,
): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }

  try {
    let existing = await navigator.serviceWorker.getRegistration('/');
    if (!existing) {
      existing = await navigator.serviceWorker.getRegistration();
    }
    if (!existing) {
      if (!registrationPromise) {
        registrationPromise = performSwRegister(activeBuildId);
      }
      existing = (await registrationPromise) ?? undefined;
    }

    if (existing?.active) {
      return existing;
    }

    if (existing?.waiting) {
      existing.waiting.postMessage({ type: 'SKIP_WAITING' });
    }

    const ready = await Promise.race<ServiceWorkerRegistration | null>([
      navigator.serviceWorker.ready.then((reg) => reg),
      new Promise<null>((resolve) => {
        window.setTimeout(() => resolve(null), timeoutMs);
      }),
    ]);

    if (ready?.active) {
      return ready;
    }
    return existing?.active ? existing : ready;
  } catch {
    return null;
  }
}
