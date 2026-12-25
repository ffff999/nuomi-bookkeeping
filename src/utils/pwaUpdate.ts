/**
 * Safe in-app PWA update checker for iOS Home Screen standalone mode.
 * Only clears static Workbox HTTP caches when a newer index.html bundle is confirmed online;
 * NEVER touches localStorage or IndexedDB user data.
 */

function extractEntryScript(html: string): string | null {
  const match = html.match(/src="(\.\/assets\/index-[^"]+\.js)"/i);
  return match ? match[1] : null;
}

function getCurrentEntryScript(): string | null {
  const scripts = Array.from(document.querySelectorAll('script[type="module"][src]'));
  for (const s of scripts) {
    const src = s.getAttribute('src') || '';
    if (src.includes('/assets/index-')) {
      return src.startsWith('.') ? src : `./assets/${src.split('/assets/').pop()}`;
    }
  }
  return null;
}

export async function checkAndApplyAppUpdate(): Promise<
  'updating' | 'up-to-date' | 'offline' | 'error'
> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return 'offline';
  }

  try {
    const res = await fetch(`./index.html?t=${Date.now()}`, {
      cache: 'no-store',
    });
    if (!res.ok) return 'error';
    const latestHtml = await res.text();
    const latestScript = extractEntryScript(latestHtml);
    const currentScript = getCurrentEntryScript();

    // Also ask any active Service Worker to check for updates
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.update().catch(() => undefined)));

      const hasWaitingOrInstalling = regs.some((r) => Boolean(r.waiting || r.installing));
      const hasNewBundle = Boolean(latestScript && currentScript && latestScript !== currentScript);

      if (!hasNewBundle && !hasWaitingOrInstalling) {
        return 'up-to-date';
      }

      // Clear only static HTTP caches (never touches localStorage / IndexedDB)
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k).catch(() => false)));
      }
      // Unregister old SW so fresh reload registers the new SW cleanly
      await Promise.all(regs.map((r) => r.unregister().catch(() => false)));
    } else if (latestScript && currentScript && latestScript === currentScript) {
      return 'up-to-date';
    }

    setTimeout(() => {
      const cleanUrl = `${window.location.origin}${window.location.pathname}?u=${Date.now()}`;
      window.location.replace(cleanUrl);
    }, 450);

    return 'updating';
  } catch {
    return 'error';
  }
}
