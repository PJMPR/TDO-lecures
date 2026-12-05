import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { lstat, mkdtemp, open, realpath } from 'node:fs/promises';
import { constants } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('../../', import.meta.url)).replace(/\/$/, '');
export const defaultDest = resolve(root, 'lectures/arc-k3s/screenshots');
export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
export const now = () => new Date().toISOString();
export class EvidenceError extends Error {}
export function need(condition, safeMessage) { if (!condition) throw new EvidenceError(safeMessage); }
// Select public receipts without modifying the append-only operator ledger.
// For Headlamp publish the collector's content hash from the signed-off receipt,
// rather than its authoring path. The original captured record stays byte-for-byte verifiable.
export function handoutLedger(ledger, register) {
  need(ledger.schema === 'arc-evidence/v1' && Array.isArray(ledger.entries), 'Nieznany rejestr obrazów.');
  const ids = new Set([...Object.keys(register.frames), ...(register.supplementary ?? [])]);
  const entries = ledger.entries.filter(e => ids.has(e.id)).map(e => {
    if (e.source?.method === 'headlamp/playwright-page' && e.source.producer === 'scripts/arc-headlamp.mjs') {
      const { producer, ...source } = e.source;
      return { ...e, source: { ...source, producerSha256: source.receipt.record.scriptSha256 } };
    }
    return e;
  });
  need(entries.every(e => !/\.mjs\b/.test(JSON.stringify(e))), 'Do materiałów wybrano kadr z wewnętrznym producentem zamiast polecenia z zajęć.');
  return { schema: ledger.schema, entries };
}
export const validId = id => typeof id === 'string' && id.length <= 80 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id);
export const isTime = s => typeof s === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(s) && Number.isFinite(Date.parse(s));

// Never interpolate unchecked content in an error. Playwright and child-process
// exceptions can contain selectors, argv, page text, URLs, paths or credentials.
const risks = [
  /-----\s*(?:BEGIN|END) [A-Z0-9 ]+-----/i,
  /\b(?:gh[pousr]_|github_pat_|glpat-|xox[baprs]-|sk-(?:live-|proj-)?)[\w-]{8,}/i,
  /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/, /\beyJ[\w-]{4,}\.[\w-]+\.[\w-]+/,
  /\bK10[\da-f]{64}::/i, /\b[a-z0-9]{6}\.[a-z0-9]{16}\b/, /\bssh-(?:rsa|ed25519)\s+AAAA/,
  /\b(?:bearer|basic)\s+[A-Za-z0-9+/=_~.-]{4,}/i,
  /(?:[\w.-]*(?:token|password|passwd|passphrase|has[lł]o|sekret|secret|api[-_]?key|private[-_]?key|access[-_]?key)|authorization|set-cookie|cookie|client-(?:key|certificate)-data|certificate-authority-data|current-context|clusters|contexts|users|\bdata|\bstringData)["']?\s*[:=]/i,
  /--(?:token|password|passwd|client-key|client-certificate|kubeconfig|header|cookie|user)(?:=|\s|$)/i,
  /\b(?:kind["']?\s*:\s*["']?(?:Secret|Config)\b|\.?kube\/config\b|[\w.-]+\.kubeconfig\b)/i,
  /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i, /s\d{4,}/i,
  /(?:list[aey]|list[-_ ]?of)[-_ ]+(?:student|uczestnik)|(?:student|class)[-_ ]+(?:roster|list)/i,
  /(?:https?:\/\/)[^\s/]*@/i, /[?&](?:code|key|sig|signature|auth|token|password)=[^\s]+/i,
  /(?:^|[\s'"=])(?:\/Users\/|\/home\/)/,
  /[A-Za-z0-9+/]{96,}={0,2}/, // encoded blobs; a normal Git SHA / image digest is shorter
];
const fold = s => s.normalize('NFKD').replace(/\p{M}/gu, '').replace(/[łŁ]/g, 'l').toLowerCase().replace(/\s+/g, ' ');
export function screen(s, denied = []) {
  need(typeof s === 'string' && !/[\x00-\x08\x0b-\x1f\x7f-\x9f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/u.test(s), 'Znaki sterujące / ANSI lub niepoprawny tekst. Wybierz zwykły tekst.');
  need(!risks.some(re => re.test(s.normalize('NFKC'))) && !denied.some(word => fold(s).includes(word)), 'Odmowa: możliwe poświadczenia lub dane osobowe. Zawęź odczyt u źródła.');
}
export function oneLine(value, denied, max = 500) {
  need(typeof value === 'string' && value.trim() && value.length <= max && !/[\n\r\t]/.test(value), 'Oczekiwano krótkiego, jednowierszowego opisu.');
  screen(value, denied);
  return value;
}

export async function readRegular(path, maxBytes, privateOnly = false) {
  const handle = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const st = await handle.stat();
    need(st.isFile() && st.size > 0 && st.size <= maxBytes, 'Plik pusty, za duży lub nie jest zwykłym plikiem.');
    if (privateOnly) need(st.uid === process.getuid() && !(st.mode & 0o077), 'Prywatny plik musi należeć do operatora i mieć uprawnienia 0600.');
    const data = await handle.readFile();
    need(data.length === st.size, 'Plik zmienił się w trakcie odczytu.');
    return data;
  } finally { await handle.close(); }
}
export async function outsideRepo(path) {
  const actual = await realpath(path);
  const repo = await realpath(root);
  need(actual !== repo && !actual.startsWith(repo + sep), 'Dane prywatne trzymaj poza repozytorium.');
  return actual;
}
export async function privateFile(path, maxBytes) {
  await outsideRepo(path);
  return readRegular(path, maxBytes, true);
}
export async function privateDir(path) {
  await outsideRepo(path);
  const st = await lstat(path);
  need(st.isDirectory() && st.uid === process.getuid() && !(st.mode & 0o077), 'Katalog roboczy musi być prywatny (0700).');
}
export async function scratch() {
  const parent = await outsideRepo(process.env.ARC_EVIDENCE_TMPDIR || tmpdir());
  if (process.env.ARC_EVIDENCE_TMPDIR) await privateDir(parent);
  return mkdtemp(join(parent, 'arc-evidence-'));
}
export async function loadDenied() {
  const path = process.env.ARC_EVIDENCE_DENYFILE;
  if (!path) return [];
  const text = new TextDecoder('utf-8', { fatal: true }).decode(await privateFile(path, 256 * 1024));
  return text.split(/\r?\n/).map(s => fold(s.trim())).filter(Boolean);
}
export function checkPixels(bytes, denied) {
  if (!process.env.ARC_EVIDENCE_OCR) return;
  need(process.env.ARC_EVIDENCE_OCR === '1', 'ARC_EVIDENCE_OCR: ustaw 1 lub odłącz zmienną.');
  const ocr = spawnSync('tesseract', ['stdin','stdout','-l','eng'], { input: bytes, encoding: 'utf8', stdio: ['pipe','pipe','ignore'], timeout: 20000, killSignal: 'SIGKILL', maxBuffer: 128 * 1024 });
  need(!ocr.error && ocr.status === 0, 'Wybrano OCR, ale lokalny tesseract nie odczytał obrazu.');
  screen(ocr.stdout.replaceAll('\f', '\n').replaceAll('\r\n', '\n'), denied);
}

// Accept static PNG and WebP (older K3s frames). Refuse text/EXIF chunks,
// animations, trailing payloads and LFS pointers. Do not reencode originals.
export function imageInfo(b) {
  const tag = i => b.toString('latin1', i, i + 4);
  let ext, width, height;
  if (b.length >= 45 && b.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' && tag(12) === 'IHDR' && b.readUInt32BE(8) === 13) {
    ext = 'png'; width = b.readUInt32BE(16); height = b.readUInt32BE(20);
    let data = false, end = false, i = 8;
    while (i + 12 <= b.length) {
      const size = b.readUInt32BE(i), type = tag(i + 4);
      need(!end && !['tEXt', 'iTXt', 'zTXt', 'eXIf', 'acTL'].includes(type), 'PNG zawiera metadane tekstowe/EXIF, animację lub zbędną treść.');
      data ||= type === 'IDAT' && size > 0;
      end = type === 'IEND' && size === 0;
      i += size + 12;
    }
    need(data && end && i === b.length, 'Niekompletny PNG.');
  } else if (b.length >= 30 && tag(0) === 'RIFF' && tag(8) === 'WEBP' && b.readUInt32LE(4) + 8 === b.length) {
    ext = 'webp'; let i = 12;
    while (i + 8 <= b.length) {
      const type = tag(i), size = b.readUInt32LE(i + 4), p = i + 8;
      need(p + size <= b.length && !['ANIM', 'ANMF', 'EXIF', 'XMP '].includes(type), 'Niepoprawny WebP lub animacja/metadane.');
      if (type === 'VP8 ' && size >= 10) { width = b.readUInt16LE(p + 6) & 0x3fff; height = b.readUInt16LE(p + 8) & 0x3fff; }
      if (type === 'VP8L' && size >= 5) { const n = b.readUInt32LE(p + 1); width = 1 + (n & 0x3fff); height = 1 + ((n >>> 14) & 0x3fff); }
      i = p + size + size % 2;
    }
    need(i === b.length, 'Niekompletny WebP.');
  }
  need(width > 0 && height > 0 && width <= 16384 && height <= 16384, 'Oczekiwano rzeczywistego statycznego PNG/WebP w obsługiwanym rozmiarze.');
  return { ext, width, height };
}
