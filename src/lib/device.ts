/**
 * Decides how much a device is asked to do. Weak devices, and anyone saving
 * data, start in "lite" mode: smaller photos, fewer points and plain glass.
 * A device that turns out to be slow is moved there while it runs.
 */
type Hints = Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };

let lite: boolean | null = null;

export function isLite() {
  if (lite === null) {
    const n = navigator as Hints;
    lite = (n.deviceMemory ?? 8) <= 2 || (n.hardwareConcurrency || 8) <= 2 || Boolean(n.connection?.saveData);
    if (lite) document.documentElement.dataset.lite = "";
  }
  return lite;
}

export function goLite() {
  lite = true;
  document.documentElement.dataset.lite = "";
  dispatchEvent(new Event("lite"));
}

/**
 * Hands a WebGL context back at once. Browsers allow only a few, and otherwise
 * keep old ones until they get round to tidying up. Waits a moment, because
 * React may be about to use the same canvas again.
 */
export function release(gl: WebGL2RenderingContext, canvas: HTMLCanvasElement) {
  setTimeout(() => {
    if (canvas.isConnected) return;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    canvas.width = canvas.height = 0;
  }, 50);
}
