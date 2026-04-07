import { describe, it, expect } from 'vitest';
import { isPDF } from '../pdfExtractor';

describe('isPDF', () => {
  it('returns true for application/pdf MIME type', () => {
    const file = new File([''], 'document.pdf', { type: 'application/pdf' });
    expect(isPDF(file)).toBe(true);
  });

  it('returns true for .pdf extension regardless of MIME type', () => {
    const file = new File([''], 'document.pdf', { type: '' });
    expect(isPDF(file)).toBe(true);
  });

  it('returns true for .PDF extension (case-insensitive)', () => {
    const file = new File([''], 'DOCUMENT.PDF', { type: '' });
    expect(isPDF(file)).toBe(true);
  });

  it('returns false for non-PDF files', () => {
    const file = new File([''], 'image.png', { type: 'image/png' });
    expect(isPDF(file)).toBe(false);
  });

  it('returns false for files with pdf in name but not as extension', () => {
    const file = new File([''], 'pdf-report.txt', { type: 'text/plain' });
    expect(isPDF(file)).toBe(false);
  });
});
