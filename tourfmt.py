import sys,json
for l in sys.stdin:
    if l.startswith('eval {'):
        for k,v in json.loads(l[5:]).items():
            c=v.pop('caps');print(k,v);[print('    ',x) for x in c]
    else: print(l[:900],end='')
