export function downloadFile(file: File): void {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
  // Some browsers read the file after the click: leave them time before freeing it.
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 60_000);
}

/**
 * Opens the share menu of the phone, where WhatsApp appears when installed. Must be called right after a
 * tap, with a file that is already prepared. Falls back to a download.
 */
export async function shareFile(file: File): Promise<'shared' | 'cancelled' | 'downloaded'> {
  // Missing outside HTTPS and in some browsers, despite their types.
  const { canShare } = navigator as Partial<Navigator>;
  if (canShare?.call(navigator, { files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
    }
  }
  downloadFile(file);
  return 'downloaded';
}
