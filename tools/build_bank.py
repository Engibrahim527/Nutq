# Builds app/data/bank.json and app/data/bank.bin (pre-rendered Kokoro voice clips, MP3)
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
blob=io.BytesIO()
def mp3(samples):
    wav=io.BytesIO(); sf.write(wav,samples,24000,format="WAV"); 
    r=subprocess.run(["ffmpeg","-loglevel","error","-f","wav","-i","-","-ac","1","-b:a","48k","-f","mp3","-"],input=wav.getvalue(),capture_output=True,check=True)
    return r.stdout
for i,r in enumerate(rows):
    r["a"]={}
    for v in VOICES:
        for key,text,speed in (("w",r["w"]+".",0.85),("s",r["ex"],0.92)):
            s,_=k.create(text,voice=v,speed=speed,lang="en-us")
            b=mp3(s); off=blob.tell(); blob.write(b)
            r["a"][v+"_"+key]=[off,len(b)]
    print(i+1,len(rows),r["w"],flush=True)
open(os.path.join(ROOT,"app/data/bank.bin"),"wb").write(blob.getvalue())
json.dump(rows,open(os.path.join(ROOT,"app/data/bank.json"),"w",encoding="utf8"),ensure_ascii=False,separators=(",",":"))
print("done",len(rows),blob.tell())
