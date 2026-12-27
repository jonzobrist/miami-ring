# ed.py file : reads pairs from stdin separated by lines '=>' and '---'
import sys
p=sys.argv[1];t=open(p).read();bad=0
for blk in sys.stdin.read().split('\n---\n'):
    a,b=blk.split('\n=>\n') if '\n=>\n' in blk else (blk.replace('\n=>',''),'')
    a=a.strip('\n');b=b.strip('\n');n=t.count(a)
    if n!=1: print('MATCH',n,':',a[:90]);bad=1;continue
    t=t.replace(a,b)
open(p,'w').write(t);sys.exit(bad)
