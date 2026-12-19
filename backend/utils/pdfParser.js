import fs from 'fs/promises';
import { PDFParse } from 'pdf-parse';

/**
 * Extract text from a PDF file, page by page.
 * @param {string} filePath
 * @returns {Promise<{text: string, numPages: number, pages: {num: number, text: string}[]}>}
 */
export const extractTextFromPDF = async (filePath) => {
  let parser;
  try {
    const dataBuffer = await fs.readFile(filePath);

    // pdf-parse v2 takes an options object
    parser = new PDFParse({ data: new Uint8Array(dataBuffer) });
    const result = await parser.getText();

    const pages = (result.pages || []).map((p) => ({
      num: p.num,
      text: (p.text || '').trim(),
    }));

    return {
      // join pages ourselves so the "-- 1 of N --" markers are not included
      text: pages.map((p) => p.text).join('\n\n'),
      numPages: result.total ?? pages.length,
      pages,
    };
  } catch (error) {
    console.error('PDF parsing error:', error);
    throw new Error('Failed to extract text from PDF');
  } finally {
    if (parser) await parser.destroy().catch(() => {});
  }
};
