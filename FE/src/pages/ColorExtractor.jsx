import { useRef, useState } from 'react';
import '../styles/ColorExtractor.css';

export default function ColorExtractor() {
  const canvas = useRef(null);
  const selection = useRef(0);
  const [result, setResult] = useState('');

  async function extractColor(event) {
    const file = event.target.files?.[0];
    const version = ++selection.current;
    setResult('');
    if (!file) return;

    try {
      const image = await createImageBitmap(file);
      try {
        if (version !== selection.current || !canvas.current) return;
        const context = canvas.current.getContext('2d');
        context.clearRect(0, 0, 1, 1);
        context.drawImage(image, 10, 10, 1, 1, 0, 0, 1, 1);
        const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
        const hex = [red, green, blue].map(channel => channel.toString(16).padStart(2, '0')).join('');
        setResult('#' + hex);
      } finally {
        image.close();
      }
    } catch {
      if (version === selection.current && canvas.current) setResult('Could not read the selected image.');
    }
  }

  return (
    <main className="color-extractor">
      <label htmlFor="color-image">Choose an image</label>
      <input id="color-image" type="file" accept="image/*" onChange={extractColor} />
      <canvas ref={canvas} width="1" height="1" hidden />
      <output htmlFor="color-image">{result}</output>
    </main>
  );
}
