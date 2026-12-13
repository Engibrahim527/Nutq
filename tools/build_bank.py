# Builds app/data/bank.json and the voice files app/data/bank.mp3, bank1.mp3, bank2.mp3 ...
# (pre-rendered Kokoro clips, MP3; split into parts of 262 words so each file stays small)
import json, os, subprocess, sys, io, struct
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
K=sys.argv[1]  # dir with kokoro-v1.0.int8.onnx + voices-v1.0.bin
k=Kokoro(os.path.join(K,"kokoro-v1.0.int8.onnx"),os.path.join(K,"voices-v1.0.bin"))
rows=[];seen=set()
for line in open(os.path.join(ROOT,"src/bank.tsv"),encoding="utf8"):
    p=line.rstrip("\n").split("\t")
    if len(p)!=9 or p[0] in seen: continue
    seen.add(p[0])
    rows.append(dict(w=p[0],pos=p[1],ipa=p[2],pr=p[3],ar=p[4],lv=p[5],tp=p[6],ex=p[7],exar=p[8]))
VOICES=["af_heart","am_michael"]
PER=262
blobs=[]
def part(i):
    while len(blobs)<=i: blobs.append(io.BytesIO())
    return blobs[i]
def mp3(samples):
    wav=io.BytesIO(); sf.write(wav,samples,24000,format="WAV"); 
    r=subprocess.run(["ffmpeg","-loglevel","error","-f","wav","-i","-","-ac","1","-b:a","48k","-f","mp3","-"],input=wav.getvalue(),capture_output=True,check=True)
    return r.stdout
for i,r in enumerate(rows):
    r["a"]={}; si=i//PER; blob=part(si)
    for v in VOICES:
        for key,text,speed in (("w",r["w"]+".",0.85),("s",r["ex"],0.92)):
            s,_=k.create(text,voice=v,speed=speed,lang="en-us")
            b=mp3(s); off=blob.tell(); blob.write(b)
            r["a"][v+"_"+key]=[off,len(b)]+([si] if si else [])
    print(i+1,len(rows),r["w"],flush=True)
for si,b in enumerate(blobs): open(os.path.join(ROOT,"app/data/bank%s.mp3"%(si or "")),"wb").write(b.getvalue())
json.dump(rows,open(os.path.join(ROOT,"app/data/bank.json"),"w",encoding="utf8"),ensure_ascii=False,separators=(",",":"))
print("done",len(rows),[b.tell() for b in blobs])
