import json,subprocess
def job(size,js,out,wait,**k): return dict(js=js,out=out,wait=wait,size=size,**k)
ov="const r=id=>{const e=document.getElementById(id);if(e.hidden||getComputedStyle(e).display==='none'||(id==='say'&&!e.classList.contains('on')))return null;return e.getBoundingClientRect()},n=['where','say','player','help','credit','head'].map(i=>[i,r(i)]).filter(x=>x[1]&&x[1].width),v=document.getElementById('view').getBoundingClientRect(),bad=[];for(const [a,p] of n){if(p.left<v.left-1||p.right>v.right+1||p.top<v.top-1||p.bottom>v.bottom+1)bad.push(a+' outside');for(const [b,q] of n)if(a<b&&!(a==='head'&&b==='where')&&p.left<q.right-1&&q.left<p.right-1&&p.top<q.bottom-1&&q.top<p.bottom-1)bad.push(a+' over '+b)}return [innerWidth,document.documentElement.scrollWidth,bad]"
A=[[job([1280,800],"document.getElementById('more').click();ring.TRY.float()","L1.jpg",5600),job([1280,800],ov,"L1.jpg",100),job([1280,800],"ring.TRY.cruise();T.seek(52.5);T.wind(-1);T.wind(-1)","L2.jpg",700),job([1500,900],"document.getElementById('more').click();"+ov,"L2b.jpg",300)],
[job([720,800],"ring.TRY.orbit();T.seek(32);","L3.jpg",900),job([720,800],ov,"L3.jpg",100),job([720,800],"T.mode('pause')","L3.jpg",100),job([900,500],ov,"L3b.jpg",500)],
[job([390,844],"0","x.jpg",100,mobile=True,touch=True),job([390,844],"location.reload()","x.jpg",3600,mobile=True,touch=True),job([390,844],"ring.TRY.run();T.seek(18)","L4.jpg",900,mobile=True,touch=True),job([390,844],ov,"L4.jpg",100,mobile=True,touch=True),job([360,640],ov,"L4b.jpg",500,mobile=True,touch=True)]]
ps=[]
for i,a in enumerate(A):
    json.dump(a,open(f'lj{i}.json','w'));ps.append(subprocess.Popen(['node','shot.mjs',f'lj{i}.json'],stdout=subprocess.PIPE,text=True))
for p in ps: print(p.communicate()[0].strip())
subprocess.run(['./sheet.sh','La.png','2','960','600','L1.jpg','L2.jpg']);subprocess.run(['./sheet.sh','Lb.png','4','440','720','L3.jpg','L4.jpg','L4b.jpg','L3b.jpg'])
