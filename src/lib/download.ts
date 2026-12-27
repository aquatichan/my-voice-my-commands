/** Trigger a real browser download of a text file. Throws if the browser blocks it. */
export function downloadTextFile(filename: string, text: string, mime: string): void {
  if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
    throw new Error('Downloads are not available in this browser.');
  }
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const revoke = typeof URL.revokeObjectURL === 'function' ? URL.revokeObjectURL.bind(URL) : null;
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  try {
    anchor.click();
  } finally {
    anchor.remove();
    window.setTimeout(() => {
      try {
        revoke?.(url);
      } catch {
        /* the object URL will be released when the page unloads */
      }
    }, 1000);
  }
}
