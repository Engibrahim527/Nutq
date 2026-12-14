// Fast background video for exports.
// Seeking a <video> element for every frame makes the browser decode from the last keyframe again and again (very slow).
// Here the file is read once and its frames are decoded in order with WebCodecs, so each output frame costs one decode.
import { createFile, DataStream, Endianness, MP4BoxBuffer } from './lib/mp4box.js';

function demux(buf) {
  return new Promise((res, rej) => {
    const mp = createFile(); let done = false;
    const fail = e => { if (!done) { done = true; rej(e); } };
    mp.onError = (m, msg) => fail(new Error(msg || m || 'demux'));
    mp.onReady = info => {
      const tr = info.videoTracks?.[0]; if (!tr) return fail(new Error('no video track'));
      const samples = [];
      mp.onSamples = (id, u, s) => { for (const x of s) samples.push(x); };
      mp.setExtractionOptions(tr.id, null, { nbSamples: 1e9 });
      mp.start(); mp.flush();
      setTimeout(() => { if (done) return; done = true; samples.length ? res({ mp, tr, samples }) : rej(new Error('no samples')); }, 0);
    };
    try { mp.appendBuffer(MP4BoxBuffer.fromArrayBuffer(buf, 0)); mp.flush(); } catch (e) { fail(e); }
    setTimeout(() => fail(new Error('demux timeout')), 10000);
  });
}

function description(mp, tr) {
  const trak = mp.getTrackById(tr.id);
  for (const en of trak.mdia.minf.stbl.stsd.entries) {
    const box = en.avcC || en.hvcC || en.vpcC || en.av1C;
    if (box) { const ds = new DataStream(undefined, 0, Endianness.BIG_ENDIAN); box.write(ds); return new Uint8Array(ds.buffer, 8); }
  }
}

// returns null when this file/codec can't be decoded here (the caller then falls back to seeking)
export async function openBgDecoder(file) {
  if (!file || typeof VideoDecoder === 'undefined' || typeof EncodedVideoChunk === 'undefined') return null;
  const { mp, tr, samples } = await demux(await file.arrayBuffer());
  const codec = tr.codec.startsWith('vp08') ? 'vp8' : tr.codec;
  const cfg = { codec, codedWidth: tr.video?.width || tr.track_width, codedHeight: tr.video?.height || tr.track_height, description: description(mp, tr) };
  if (!cfg.description) delete cfg.description;
  let sup = false; try { sup = (await VideoDecoder.isConfigSupported(cfg)).supported; } catch (e) { }
  if (!sup) return null;
  const m = tr.matrix || [65536, 0, 0, 0, 65536, 0, 0, 0, 1 << 30];
  const rot = ((Math.round(Math.atan2(m[1], m[0]) * 2 / Math.PI) % 4) + 4) % 4; // quarter turns
  const us = s => Math.round(s.cts * 1e6 / s.timescale);
  const t0 = Math.min(...samples.slice(0, 40).map(us));
  const dur = Math.max(1, Math.max(...samples.map(s => Math.round((s.cts + s.duration) * 1e6 / s.timescale))) - t0);
  let dec = null, idx = 0, q = [], cur = null, wake = null, err = null, flushed = false;
  const start = () => {
    try { dec?.close(); } catch (e) { }
    q.forEach(f => f.close()); q = []; idx = 0; flushed = false; err = null;
    dec = new VideoDecoder({ output: f => { q.push(f); wake?.(); }, error: e => { err = e; wake?.(); } });
    dec.configure(cfg);
  };
  const waitOut = ms => new Promise(r => { const tm = setTimeout(() => { wake = null; r(); }, ms); wake = () => { clearTimeout(tm); wake = null; r(); }; });
  start();
  async function frameAt(t) {
    const T = t0 + Math.round(t * 1e6) % dur;
    if (cur && cur.timestamp > T + 1000) { cur.close(); cur = null; start(); } // looped back to the start
    for (let guard = 0; guard < 4000; guard++) {
      while (q.length && q[0].timestamp <= T + 1000) { cur?.close(); cur = q.shift(); }
      if (q.length || flushed && !q.length && idx >= samples.length) break; // next frame is in the future (or the file ended)
      if (err) throw err;
      if (idx < samples.length) {
        for (let n = 0; n < 4 && idx < samples.length; n++, idx++) {
          const s = samples[idx];
          dec.decode(new EncodedVideoChunk({ type: s.is_sync ? 'key' : 'delta', timestamp: us(s), duration: Math.round(s.duration * 1e6 / s.timescale), data: s.data }));
        }
        if (!q.length && dec.decodeQueueSize > 2) await waitOut(200);
        else if (!q.length) await waitOut(20);
      } else if (!flushed) { flushed = true; await dec.flush().catch(e => { err = e; }); }
    }
    if (err) throw err;
    return cur;
  }
  return {
    rot, frameAt,
    close() { try { dec?.close(); } catch (e) { } q.forEach(f => f.close()); q = []; cur?.close(); cur = null; },
  };
}
