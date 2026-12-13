// Nutq Studio — free neural English voice (Kokoro-82M, int8) running inside the browser with ONNX Runtime Web.
// Nothing is sent to a server: the model is downloaded once from this app's own files.
// the model is stored as base64 text (4 parts) because the host serves text, not raw binary
const PARTS = ['model/kokoro.part0.txt', 'model/kokoro.part1.txt', 'model/kokoro.part2.txt', 'model/kokoro.part3.txt'];
const TOTAL = 92361271, TOTAL_TXT = 31999996 * 3 + 27148376;
function b64into(str, out, off) {
  if (Uint8Array.fromBase64) { const u = Uint8Array.fromBase64(str); out.set(u, off); return u.length; }
  let n = 0; const step = 1 << 20; // multiple of 4
  for (let i = 0; i < str.length; i += step) {
    const bin = atob(str.slice(i, i + step));
    for (let j = 0; j < bin.length; j++) out[off + n + j] = bin.charCodeAt(j);
    n += bin.length;
  }
  return n;
}
export const VOICES = {
  af_heart: { name: 'هارت — أنثى (أمريكي)', g: 'f', lang: 'en-us' },
  am_michael: { name: 'مايكل — ذكر (أمريكي)', g: 'm', lang: 'en-us' },
  bf_emma: { name: 'إيما — أنثى (بريطاني)', g: 'f', lang: 'en' },
  bm_george: { name: 'جورج — ذكر (بريطاني)', g: 'm', lang: 'en' },
};
let session = null, ort = null, phon = null, vocab = null, loading = null;
const styles = {}, cache = new Map();

function idb() {
  return new Promise((res, rej) => { try { const r = indexedDB.open('nutq-studio', 1); r.onupgradeneeded = () => r.result.createObjectStore('files'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } });
}
async function idbGet(k) { try { const db = await idb(); return await new Promise(r => { const q = db.transaction('files').objectStore('files').get(k); q.onsuccess = () => r(q.result || null); q.onerror = () => r(null); }); } catch (e) { return null; } }
async function idbPut(k, v) { try { const db = await idb(); await new Promise(r => { const tx = db.transaction('files', 'readwrite'); tx.objectStore('files').put(v, k); tx.oncomplete = r; tx.onerror = r; }); } catch (e) { } }

export function ready() { return !!session; }
export async function cached() { return !!(await idbGet('kokoro-int8-v1')); }

async function fetchModel(onProgress) {
  const hit = await idbGet('kokoro-int8-v1');
  if (hit && hit.byteLength === TOTAL) { onProgress?.(1, 'from-cache'); return new Uint8Array(hit); }
  const buf = new Uint8Array(TOTAL); let got = 0, txt = 0;
  for (const p of PARTS) {
    const r = await fetch(p); if (!r.ok) throw new Error('model ' + r.status);
    const rd = r.body.getReader(), chunks = []; let len = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; chunks.push(value); len += value.length; onProgress?.((txt + len) / TOTAL_TXT * .97, 'download'); }
    txt += len;
    const all = new Uint8Array(len); let o = 0; for (const c of chunks) { all.set(c, o); o += c.length; }
    got += b64into(new TextDecoder('ascii').decode(all), buf, got);
  }
  if (got !== TOTAL) throw new Error('model size');
  idbPut('kokoro-int8-v1', buf.buffer);
  return buf;
}

export function load(onProgress) {
  if (session) return Promise.resolve();
  if (loading) return loading;
  loading = (async () => {
    const base = new URL('./lib/', document.baseURI).href;
    ort = await import('./lib/ort.wasm.min.mjs');
    ort.env.wasm.wasmPaths = base;
    ort.env.wasm.numThreads = 1;
    phon = await import('./lib/phonemizer.js');
    vocab = await (await fetch('model/vocab.json')).json();
    const model = await fetchModel(onProgress);
    onProgress?.(1, 'init');
    session = await ort.InferenceSession.create(model, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
  })();
  loading.catch(() => { loading = null; });
  return loading;
}

async function style(voice) {
  if (!styles[voice]) { const t = (await (await fetch(`model/${voice}.txt`)).text()).trim(), u = new Uint8Array(t.length * 3 / 4); const n = b64into(t, u, 0); styles[voice] = new Float32Array(u.buffer, 0, n / 4); }
  return styles[voice];
}

// text normalisation + phonemes, following the reference Kokoro JS pipeline
const PUNCT = /(\s*[;:,.!?¡¿—…"«»“”(){}\[\]]+\s*)+/g;
async function phonemes(text, lang) {
  text = text.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').replace(/\bMr\./g, 'Mister').replace(/\bMrs\./g, 'Mrs').replace(/\bDr\.(?= [A-Z])/g, 'Doctor')
    .replace(/(\d),(\d)/g, '$1$2').replace(/(\d)-(\d)/g, '$1 to $2').trim();
  const parts = []; let last = 0;
  for (const m of text.matchAll(PUNCT)) { if (last < m.index) parts.push([false, text.slice(last, m.index)]); parts.push([true, m[0]]); last = m.index + m[0].length; }
  if (last < text.length) parts.push([false, text.slice(last)]);
  const out = (await Promise.all(parts.map(async ([p, s]) => p ? s : (await phon.phonemize(s, lang)).join(' ')))).join('');
  let r = out.replace(/ʲ/g, 'j').replace(/r/g, 'ɹ').replace(/x/g, 'k').replace(/ɬ/g, 'l').replace(/(?<=[a-zɹː])(?=hˈʌndɹɪd)/g, ' ').replace(/ z(?=[;:,.!?¡¿—…"«»“” ]|$)/g, 'z');
  if (lang === 'en-us') r = r.replace(/(?<=nˈaɪn)ti(?!ː)/g, 'di');
  return r.trim();
}

// returns {data: Float32Array, sampleRate: 24000}
export async function synth(text, voice = 'af_heart', speed = 1) {
  const key = voice + '|' + speed + '|' + text;
  if (cache.has(key)) return cache.get(key);
  await load();
  const lang = VOICES[voice]?.lang || 'en-us';
  const ph = await phonemes(text, lang);
  const ids = [...ph].map(c => vocab[c]).filter(x => x != null).slice(0, 510);
  if (!ids.length) throw new Error('no-phonemes');
  const st = await style(voice), row = Math.min(ids.length, 510) - 1;
  const tokens = new ort.Tensor('int64', BigInt64Array.from([0, ...ids, 0].map(BigInt)), [1, ids.length + 2]);
  const out = await session.run({ tokens, style: new ort.Tensor('float32', st.slice(row * 256, row * 256 + 256), [1, 256]), speed: new ort.Tensor('float32', [speed], [1]) });
  const data = out[session.outputNames[0]].data;
  // trim leading/trailing near-silence
  let a = 0, b = data.length - 1; const th = .004;
  while (a < b && Math.abs(data[a]) < th) a++; while (b > a && Math.abs(data[b]) < th) b--;
  const res = { data: data.slice(Math.max(0, a - 1200), Math.min(data.length, b + 2400)), sampleRate: 24000 };
  cache.set(key, res);
  return res;
}
