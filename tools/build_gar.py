# Arabic meanings with Google's free Arabic voice → data/ar.mp3 + index
import json, re, sys, subprocess, urllib.parse, urllib.request, time, concurrent.futures as cf
S = '/tmp/claude-0/s/800667472591/scratchpad/gar/'
def meaning1(ar): return re.split(r'\s*/\s*', ar)[0].strip()
def fetch(text):
    u = 'https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=ar&q=' + urllib.parse.quote(text)
    for i in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=20) as r: return r.read()
        except Exception as e: time.sleep(2 + i * 3); err = e
    raise err
def clean(mp3):
    af = 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm=I=-17:TP=-1.5:LRA=7,apad=pad_dur=0.06'
    return subprocess.run(['ffmpeg','-loglevel','error','-i','-','-af',af,'-ac','1','-ar','24000','-b:a','48k','-f','mp3','-'], input=mp3, capture_output=True, check=True).stdout
def one(item):
    k, text = item
    time.sleep(.15); return k, clean(fetch(text))
if __name__ == '__main__':
    rows = json.load(open('/home/user/nutq-studio/app/data/bank.json'))
    items = [(r['w'], meaning1(r['ar'])) for r in rows] + [('#ma', 'ما معنى كلمة')]
    if len(sys.argv) > 1: items = items[:int(sys.argv[1])]
    out = {}
    with cf.ThreadPoolExecutor(4) as ex:
        for n, (k, b) in enumerate(ex.map(one, items)):
            out[k] = b
            if n % 100 == 0: print(n, k, flush=True)
    blob = bytearray(); idx = {}
    for k, _ in items: idx[k] = [len(blob), len(out[k])]; blob += out[k]
    open(S + 'ar.mp3', 'wb').write(blob); json.dump(idx, open(S + 'ar.json', 'w'), ensure_ascii=False)
    print('done', len(items), len(blob))
