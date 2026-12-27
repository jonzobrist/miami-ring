# shots.py name cols : stdin lines "js || waitMs" -> parallel headless runs (max 3 browsers), one contact sheet
import sys,json,subprocess
name=sys.argv[1];size=json.loads(sys.argv[2]) if len(sys.argv)>2 else [1500,844];bare=len(sys.argv)<4
L=[l for l in sys.stdin.read().split('\n') if l.strip()];n=min(3,len(L));fs=[];jobs=[[] for _ in range(n)]
for i,l in enumerate(L):
    js,w=(l.rsplit('||',1)+['1200'])[:2];f=f'{name}{i+1}.jpg';fs.append(f);k=i*n//len(L)
    if not jobs[k]: jobs[k].append({"js":"document.body.classList.add('bare');" if bare else "0","wait":300,"size":size})
    jobs[k].append({"js":js,"out":f,"wait":int(w),"size":size,"mobile":size[0]<500})
ps=[]
for k,j in enumerate(jobs):
    open(f'{name}-{k}.json','w').write(json.dumps(j));ps.append(subprocess.Popen(['node','shot.mjs',f'{name}-{k}.json'],stdout=subprocess.PIPE,text=True))
for p in ps:
    o=p.communicate()[0].strip()
    if o!='no console output': print(o[:900])
w=960 if size[0]>size[1] else 480;h=round(w*size[1]/size[0]);C=2 if size[0]>size[1] else 4
for a in range(0,len(fs),4): subprocess.run(['./sheet.sh',f'{name}-s{a//4+1}.png',str(C),str(w),str(h)]+fs[a:a+4])
