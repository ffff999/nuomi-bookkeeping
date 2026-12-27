/**
 * Platform & display-mode detection for targeted HarmonyOS / browser-tab UI refinement
 * without altering the approved iPhone standalone PWA appearance.
 */
export function applyPlatformClasses(): void {
  if (typeof document === 'undefined' || typeof navigator === 'undefined') return;

  const ua = navigator.userAgent || '';
  const search = typeof window !== 'undefined' ? window.location.search : '';
  const forceHarmony = search.includes('preview=harmony');

  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  const isHarmony =
    forceHarmony ||
    (!isIOS &&
      (/OpenHarmony|HarmonyOS|HuaweiBrowser|HMSCore|ArkWeb/i.test(ua) ||
        (window.innerWidth > 0 && window.innerWidth <= 372 && !isIOS)));

  const isStandalone =
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone) ||
    window.matchMedia?.('(display-mode: standalone)').matches === true;

  const root = document.documentElement;
  root.classList.toggle('platform-harmony', isHarmony);
  root.classList.toggle('browser-tab-mode', !isStandalone);
}
