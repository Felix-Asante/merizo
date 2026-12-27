/** Chrome and Edge only, so TypeScript doesn't know it. */
interface InstallPromptEvent extends Event {
  prompt: () => Promise<unknown>;
}

let promptEvent: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();

function setPromptEvent(event: InstallPromptEvent | null) {
  promptEvent = event;
  listeners.forEach((listener) => listener());
}

/** Runs at startup: the browser sends this event once, on the first page. */
export function watchInstallPrompt() {
  window.addEventListener("beforeinstallprompt", (event) => {
    // Otherwise the browser shows its own banner, and ours can't open it
    event.preventDefault();
    setPromptEvent(event as InstallPromptEvent);
  });
  window.addEventListener("appinstalled", () => setPromptEvent(null));
}

export function subscribeToInstall(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** How this browser can install the app. Null if it can't, or already did. */
export function getInstallMethod() {
  if (window.matchMedia("(display-mode: standalone)").matches) return null;
  if (promptEvent) return "button";
  // iPads say they're a Mac, but Macs have no touch screen
  const isApple =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  return isApple ? "steps" : null;
}

export async function openInstallPrompt() {
  const event = promptEvent;
  // Each event only works once. The browser sends a new one if they say no
  setPromptEvent(null);
  await event?.prompt();
}
