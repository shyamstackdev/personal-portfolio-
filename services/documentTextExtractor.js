const { unzipSync, strFromU8 } = require('fflate');
const parsePdf = require('pdf-parse');

const MAX_EXTRACTED_CHARACTERS = 100000;

function decodeXml(value) {
  return value
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

function extractDocx(files) {
  const document = files['word/document.xml'];
  if (!document) throw new Error('The Word document is missing its document text.');
  return [...strFromU8(document).matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g)]
    .map(match => decodeXml(match[1]))
    .join(' ')
    .trim();
}

function extractXlsx(files) {
  const sharedStrings = files['xl/sharedStrings.xml']
    ? [...strFromU8(files['xl/sharedStrings.xml']).matchAll(/<si(?:\s[^>]*)?>([\s\S]*?)<\/si>/g)]
      .map(match => [...match[1].matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)]
        .map(text => decodeXml(text[1]))
        .join(''))
    : [];
  const sheets = Object.keys(files)
    .filter(name => /^xl\/worksheets\/sheet\d+\.xml$/.test(name))
    .sort();
  return sheets.map(name => {
    const xml = strFromU8(files[name]);
    return [...xml.matchAll(/<c\b([^>]*)>([\s\S]*?)<\/c>/g)].map(([, attributes, cell]) => {
      if (/t="inlineStr"/.test(attributes)) {
        return [...cell.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)]
          .map(text => decodeXml(text[1]))
          .join('');
      }
      const value = cell.match(/<v>([\s\S]*?)<\/v>/)?.[1];
      if (value === undefined) return '';
      if (/t="s"/.test(attributes)) return sharedStrings[Number(value)] || '';
      return decodeXml(value);
    }).filter(Boolean).join('\t');
  }).filter(Boolean).join('\n');
}

async function extractDocumentText(file) {
  const extension = file.originalname.toLowerCase().split('.').pop();
  let text;

  try {
    if (extension === 'pdf') {
      if (!file.buffer.subarray(0, 5).equals(Buffer.from('%PDF-'))) {
        const error = new Error('The uploaded file is not a valid PDF.');
        error.status = 400;
        throw error;
      }
      text = (await parsePdf(file.buffer)).text;
    } else {
      if (!file.buffer.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04]))) {
        const error = new Error('The uploaded file is not a valid Office document.');
        error.status = 400;
        throw error;
      }
      const files = unzipSync(file.buffer);
      text = extension === 'docx' ? extractDocx(files) : extractXlsx(files);
    }
  } catch (cause) {
    if (cause.status === 400) throw cause;
    const error = new Error(`Could not read this ${extension.toUpperCase()} document. Check that the file is valid and not password protected.`);
    error.status = 400;
    error.cause = cause;
    throw error;
  }

  const normalized = String(text || '').replace(/\u0000/g, '').replace(/[ \t]+\n/g, '\n').trim();
  if (!normalized) {
    const error = new Error('No readable text was found in this document.');
    error.status = 400;
    throw error;
  }
  return normalized.slice(0, MAX_EXTRACTED_CHARACTERS);
}

module.exports = { extractDocumentText, MAX_EXTRACTED_CHARACTERS };
