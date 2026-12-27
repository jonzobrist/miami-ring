# mk.py prefixfile : stdin lines, each prefixed with the shared set-up so every shot stands alone
import sys
p=open(sys.argv[1]).read().replace('\n','')
for l in sys.stdin:
    if l.strip(): print(p+l.rstrip())
