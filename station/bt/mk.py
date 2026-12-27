import json,sys
# mk.py name t1 t2 ... : pictures of the tour at those seconds, split over 3 browsers
import subprocess
n=sys.argv[1];ts=[float(x) for x in sys.argv[2:]];size=[1500,844];k=min(3,len(ts));jobs=[[] for _ in range(k)];fs=[]
for i,t in enumerate(ts):
    f=f'bt/{n}{i+1}.jpg';fs.append(f);j=jobs[i*k//len(ts)]
    if not j: j.append({"js":"document.body.classList.add('bare');ring.TRY.boat();T.mode('pause');T.seek(%g)"%t,"wait":1800,"size":size})
    j.append({"js":f"T.seek({t})","wait":800,"size":size,"out":f})
ps=[]
for i,j in enumerate(jobs): open(f'bt/{n}-{i}.json','w').write(json.dumps(j));ps.append(subprocess.Popen(['node','shot.mjs',f'bt/{n}-{i}.json'],stdout=subprocess.PIPE,text=True))
for p in ps:
    o=p.communicate()[0].strip()
    if o!='no console output': print(o[:900])
for a in range(0,len(fs),4): subprocess.run(['./sheet.sh',f'bt/{n}-s{a//4+1}.png','2','960','540']+fs[a:a+4])
