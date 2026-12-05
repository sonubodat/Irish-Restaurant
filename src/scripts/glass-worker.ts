/** Fetches and converts one glass view off the main thread, so scrolling never waits for it.
 *  The glass is rendered as light on black: brightness becomes opacity, so black is clear. */
self.onmessage = async ({ data: url }: MessageEvent<string>) => {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(url);
    const image = await createImageBitmap(await response.blob());
    const sheet = new OffscreenCanvas(image.width, image.height).getContext('2d', { willReadFrequently: true })!;
    sheet.drawImage(image, 0, 0);
    const pixels = sheet.getImageData(0, 0, image.width, image.height);
    const p = pixels.data;
    for (let i = 0; i < p.length; i += 4) {
      const a = Math.max(p[i], p[i + 1], p[i + 2]);
      if (a) for (let k = 0; k < 3; k++) p[i + k] = (p[i + k] * 255) / a;
      p[i + 3] = a;
    }
    const frame = await createImageBitmap(pixels);
    postMessage(frame, { transfer: [frame] });
  } catch {
    postMessage(null);
  }
};
