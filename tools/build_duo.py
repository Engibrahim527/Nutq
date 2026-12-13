# usage: build_duo.py en PART START END   |  build_duo.py ar
import json, io, subprocess, sys, re, wave
S='/tmp/claude-0/s/800667472591/scratchpad'; A='/home/user/nutq-studio/app/data/'
rows=json.load(open(A+'bank.json'))
INTRO=[("Hey Bolbol, ready for a quick quiz?","أكيد، يلا اسألني!"),("Bolbol, I have some new words for you.","جاهز، هات الكلمات!"),("Let's see how smart you are today!","أنا جاهز دائماً!")]
OUTRO=[("Wow, you got them all!","تابعونا لتتعلموا كلمة جديدة كل يوم!"),("Not bad, Bolbol!","اكتبوا جملة بكلمة منها في التعليقات!"),("That's all for today!","تابعوا الصفحة للمزيد!")]
def mp3(wavbytes):
    return subprocess.run(['ffmpeg','-loglevel','error','-f','wav','-i','-','-ac','1','-b:a','48k','-f','mp3','-'],input=wavbytes,capture_output=True,check=True).stdout
def meaning1(ar): return re.split(r'\s*/\s*',ar)[0].strip()
def pausal(s):
    s=re.sub(r'ة(?=[\s\.\!،,؟?]|$)','ه',s)
    return re.sub(r'([ء-ي])(?=[\s\.\!،,؟?]|$)', lambda m: m.group(1) if m.group(1) in 'اىويآه' else m.group(1)+'ْ', s)
if sys.argv[1]=='en':
    import soundfile as sf, onnxruntime as ort
    from kokoro_onnx import Kokoro
    part,a,b=sys.argv[2],int(sys.argv[3]),int(sys.argv[4])
    so=ort.SessionOptions(); so.intra_op_num_threads=1; so.inter_op_num_threads=1
    k=Kokoro.from_session(ort.InferenceSession(S+'/kok/kokoro-v1.0.int8.onnx',so,providers=['CPUExecutionProvider']),S+'/kok/voices-v1.0.bin')
    def syn(t):
        s,_=k.create(t,voice='am_michael',speed=0.95,lang='en-us'); w=io.BytesIO(); sf.write(w,s,24000,format='WAV'); return mp3(w.getvalue())
    items=[(r['w'],f"What does {r['w']} mean?") for r in rows[a:b]]
    if part=='0': items+= [('#intro%d'%i,e) for i,(e,_) in enumerate(INTRO)]+[('#outro%d'%i,e) for i,(e,_) in enumerate(OUTRO)]
else:
    from piper_tts import PiperVoice
    M=S+'/piper/vits-piper-ar_JO-kareem-medium/ar_JO-kareem-medium.onnx'
    v=PiperVoice.load(M,config_path=M+'.json')
    def syn(t):
        w=io.BytesIO()
        with wave.open(w,'wb') as wf: v.synthesize_wav(pausal(t),wf)
        return mp3(w.getvalue())
    part='ar'
    items=[(r['w'],meaning1(r['ar'])) for r in rows]+[('#intro%d'%i,a) for i,(_,a) in enumerate(INTRO)]+[('#outro%d'%i,a) for i,(_,a) in enumerate(OUTRO)]
blob=io.BytesIO(); idx={}
for i,(key,text) in enumerate(items):
    m=syn(text); idx[key]=[blob.tell(),len(m)]; blob.write(m)
    if i%50==0: print(part,i,len(items),key,flush=True)
open(f'{S}/duo/{part}.mp3','wb').write(blob.getvalue()); json.dump(idx,open(f'{S}/duo/{part}.json','w'))
print('done',part,len(items),blob.tell(),flush=True)
