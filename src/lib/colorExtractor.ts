/**
 * Extract dominant colors from an image using canvas
 */

interface ExtractedColor {
  hex: string;
  hsl: string;
  count: number;
}

interface ColorExtractionResult {
  primary: string;
  secondary: string;
  accent: string;
  dark: string;
  light: string;
}

function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  r /= 255;
  g /= 255;
  b /= 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
        break;
      case g:
        h = ((b - r) / d + 2) / 6;
        break;
      case b:
        h = ((r - g) / d + 4) / 6;
        break;
    }
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => n.toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function getColorBrightness(r: number, g: number, b: number): number {
  return (r * 299 + g * 587 + b * 114) / 1000;
}

function adjustLightness(hsl: { h: number; s: number; l: number }, newL: number): string {
  return `hsl(${hsl.h}, ${hsl.s}%, ${newL}%)`;
}

export async function extractColorsFromImage(imageSource: string | File): Promise<ColorExtractionResult> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not get canvas context'));
          return;
        }

        // Scale down for performance
        const maxSize = 100;
        const scale = Math.min(maxSize / img.width, maxSize / img.height, 1);
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;

        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const pixels = imageData.data;

        // Collect colors with their frequencies
        const colorMap: Map<string, { r: number; g: number; b: number; count: number }> = new Map();

        for (let i = 0; i < pixels.length; i += 4) {
          const r = pixels[i];
          const g = pixels[i + 1];
          const b = pixels[i + 2];
          const a = pixels[i + 3];

          // Skip transparent pixels
          if (a < 128) continue;

          // Skip near-white and near-black pixels
          const brightness = getColorBrightness(r, g, b);
          if (brightness > 245 || brightness < 10) continue;

          // Quantize colors to reduce noise (round to nearest 16)
          const qr = Math.round(r / 16) * 16;
          const qg = Math.round(g / 16) * 16;
          const qb = Math.round(b / 16) * 16;

          const key = `${qr},${qg},${qb}`;
          const existing = colorMap.get(key);
          if (existing) {
            existing.count++;
          } else {
            colorMap.set(key, { r: qr, g: qg, b: qb, count: 1 });
          }
        }

        // Convert to array and sort by frequency
        const colors = Array.from(colorMap.values())
          .filter(c => {
            // Filter out grays (low saturation)
            const hsl = rgbToHsl(c.r, c.g, c.b);
            return hsl.s > 15 || (hsl.l > 20 && hsl.l < 80);
          })
          .sort((a, b) => b.count - a.count);

        if (colors.length === 0) {
          // Fallback to defaults if no colors found
          resolve({
            primary: 'hsl(220, 70%, 50%)',
            secondary: 'hsl(220, 60%, 60%)',
            accent: 'hsl(45, 90%, 55%)',
            dark: 'hsl(220, 40%, 20%)',
            light: 'hsl(220, 30%, 95%)',
          });
          return;
        }

        // Pick diverse colors
        const primaryColor = colors[0];
        const primaryHsl = rgbToHsl(primaryColor.r, primaryColor.g, primaryColor.b);

        // Find a contrasting secondary color
        let secondaryColor = colors[1] || primaryColor;
        for (const c of colors.slice(1)) {
          const hsl = rgbToHsl(c.r, c.g, c.b);
          const hueDiff = Math.abs(hsl.h - primaryHsl.h);
          if (hueDiff > 30 || Math.abs(hsl.l - primaryHsl.l) > 20) {
            secondaryColor = c;
            break;
          }
        }
        const secondaryHsl = rgbToHsl(secondaryColor.r, secondaryColor.g, secondaryColor.b);

        // Find an accent color (preferably warm/gold if available)
        let accentColor = colors[2] || secondaryColor;
        for (const c of colors) {
          const hsl = rgbToHsl(c.r, c.g, c.b);
          // Look for warm colors (yellows, oranges, reds)
          if ((hsl.h >= 30 && hsl.h <= 60) || (hsl.h >= 0 && hsl.h <= 30)) {
            if (hsl.s > 50) {
              accentColor = c;
              break;
            }
          }
        }
        const accentHsl = rgbToHsl(accentColor.r, accentColor.g, accentColor.b);

        const result: ColorExtractionResult = {
          primary: `hsl(${primaryHsl.h}, ${primaryHsl.s}%, ${primaryHsl.l}%)`,
          secondary: `hsl(${secondaryHsl.h}, ${secondaryHsl.s}%, ${secondaryHsl.l}%)`,
          accent: accentHsl.s > 30 
            ? `hsl(${accentHsl.h}, ${accentHsl.s}%, ${accentHsl.l}%)`
            : `hsl(45, 85%, 55%)`, // Default gold if no good accent found
          dark: adjustLightness(primaryHsl, Math.min(primaryHsl.l, 25)),
          light: adjustLightness(primaryHsl, Math.max(primaryHsl.l, 95)),
        };

        resolve(result);
      } catch (error) {
        reject(error);
      }
    };

    img.onerror = () => {
      reject(new Error('Failed to load image'));
    };

    // Handle both File and URL sources
    if (typeof imageSource === 'string') {
      img.src = imageSource;
    } else {
      const reader = new FileReader();
      reader.onload = (e) => {
        img.src = e.target?.result as string;
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(imageSource);
    }
  });
}

export function generateThemeFromColors(colors: ColorExtractionResult) {
  // Parse the primary HSL to create variations
  const primaryMatch = colors.primary.match(/hsl\((\d+),\s*(\d+)%,\s*(\d+)%\)/);
  const accentMatch = colors.accent.match(/hsl\((\d+),\s*(\d+)%,\s*(\d+)%\)/);
  
  if (!primaryMatch) {
    return null;
  }

  const pH = parseInt(primaryMatch[1]);
  const pS = parseInt(primaryMatch[2]);
  const pL = parseInt(primaryMatch[3]);

  const aH = accentMatch ? parseInt(accentMatch[1]) : 45;
  const aS = accentMatch ? parseInt(accentMatch[2]) : 85;
  const aL = accentMatch ? parseInt(accentMatch[3]) : 55;

  return {
    primaryColor: colors.primary,
    secondaryColor: colors.secondary,
    accentColor: colors.accent,
    gradientStart: `hsl(${pH}, ${Math.min(pS + 10, 100)}%, ${Math.min(pL + 10, 60)}%)`,
    gradientEnd: `hsl(${pH}, ${pS}%, ${Math.max(pL - 15, 20)}%)`,
    darkBg: `hsl(${pH}, ${Math.max(pS - 20, 20)}%, 18%)`,
    lightBg: `hsl(${pH}, ${Math.max(pS - 40, 10)}%, 96%)`,
    borderColor: `hsl(${pH}, ${Math.max(pS - 50, 10)}%, 85%)`,
  };
}
