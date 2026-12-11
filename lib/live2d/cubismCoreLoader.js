const OFFICIAL_CDN_CORE_URL =
  'https://cubism.live2d.com/sdk-web/cubismcore/live2dcubismcore.min.js';

let loadPromise = null;

function injectScript(src) {
  return new Promise((resolve, reject) => {
    if (typeof document === 'undefined') {
      reject(new Error('Document is unavailable outside browser'));
      return;
    }

    const existing = document.querySelector(`script[data-live2d-core="${src}"]`);
    if (existing) {
      if (window.Live2DCubismCore) {
        resolve(src);
        return;
      }
      existing.addEventListener('load', () => resolve(src), { once: true });
      existing.addEventListener('error', () => reject(new Error(`Failed to load ${src}`)), {
        once: true,
      });
      return;
    }

    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.setAttribute('data-live2d-core', src);
    script.onload = () => {
      if (window.Live2DCubismCore) {
        resolve(src);
      } else {
        reject(new Error(`Script loaded from ${src} but window.Live2DCubismCore is missing`));
      }
    };
    script.onerror = () => {
      script.remove();
      reject(new Error(`Failed to load Live2D Cubism Core from ${src}`));
    };
    document.head.appendChild(script);
  });
}

async function resolveCoreScriptUrl(preferredUrl) {
  if (preferredUrl) return preferredUrl;
  try {
    const res = await fetch('/api/live2d-core');
    if (res.ok) {
      const data = await res.json();
      if (data?.url) return data.url;
    }
  } catch {
    // Fall back to official CDN
  }
  return OFFICIAL_CDN_CORE_URL;
}

/**
 * Ensures window.Live2DCubismCore is available before loading any Cubism 3/4 model.
 */
export async function ensureCubismCoreLoaded(preferredUrl) {
  if (typeof window === 'undefined') {
    throw new Error('Live2D Cubism Core can only load in the browser.');
  }

  if (window.Live2DCubismCore) {
    return { source: 'already-loaded' };
  }

  if (!loadPromise) {
    loadPromise = (async () => {
      const targetUrl = await resolveCoreScriptUrl(preferredUrl);
      await injectScript(targetUrl);
      return { source: targetUrl };
    })().catch((err) => {
      loadPromise = null;
      throw new Error(
        `Unable to load Live2D Cubism Core runtime (${err.message}). ` +
          `Download CubismSdkForWeb from https://www.live2d.com/en/sdk/download/web/ and place live2dcubismcore.min.js at public/live2d/live2dcubismcore.min.js.`
      );
    });
  }

  return loadPromise;
}
