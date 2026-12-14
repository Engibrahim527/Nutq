# Arabic meanings + dialogue lines with neural voices (female → data/ar.mp3, male → data/arm.mp3)
# usage: SSL_CERT_FILE=... python3 build_neural.py   (uses edge-tts through $HTTPS_PROXY)
import json, re, os, sys, asyncio, subprocess, edge_tts
S = '/tmp/claude-0/s/800667472591/scratchpad/neural/'; os.makedirs(S, exist_ok=True)
A = '/home/user/nutq-studio/app/data/'
VO = {'ar': 'ar-SA-ZariyahNeural', 'arm': 'ar-SA-HamedNeural'}
LINES = {'#ma': 'ما معنى كلمة'}
def meaning1(ar): return re.split(r'\s*/\s*', ar)[0].strip()
def clean(mp3):
    af = 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm=I=-16:TP=-1.5:LRA=7,apad=pad_dur=0.06'
    return subprocess.run(['ffmpeg','-loglevel','error','-i','-','-af',af,'-ac','1','-ar','24000','-b:a','40k','-f','mp3','-'], input=mp3, capture_output=True, check=True).stdout
async def syn(text, voice, rate):
    for i in range(6):
        try:
            c = edge_tts.Communicate(text, voice, rate=rate, proxy=os.environ.get('HTTPS_PROXY'))
            b = bytearray()
            async for ch in c.stream():
                if ch['type'] == 'audio': b += ch['data']
            if b: return bytes(b)
        except Exception as e: err = e
        await asyncio.sleep(2 + i * 3)
    raise RuntimeError(f'failed {text}: {err}')
async def main():
    rows = json.load(open(A + 'bank.json'))
    items = [(r['w'], meaning1(r['ar'])) for r in rows] + list(LINES.items())
    for part, voice in VO.items():
        cache = S + part + '.json'
        done = json.load(open(cache)) if os.path.exists(cache) else {}
        sem = asyncio.Semaphore(6)
        async def one(k, t):
            if k in done: return
            async with sem:
                raw = await syn(t, voice, '-4%')
                done[k] = clean(raw).hex()
        tasks = [one(k, t) for k, t in items]
        for n in range(0, len(tasks), 60):
            await asyncio.gather(*tasks[n:n+60]); json.dump(done, open(cache, 'w')); print(part, n, flush=True)
        blob = bytearray(); idx = {}
        for k, _ in items: d = bytes.fromhex(done[k]); idx[k] = [len(blob), len(d)]; blob += d
        open(S + part + '.mp3', 'wb').write(blob); json.dump(idx, open(S + part + '.idx.json', 'w'), ensure_ascii=False)
        print('done', part, len(blob), flush=True)
asyncio.run(main())
