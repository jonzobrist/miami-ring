#!/bin/bash
# like get.sh, but a file only counts once it parses as whole JSON with no server remark
[ -s "$1.json" ] && python3 -I -c "import json,sys;d=json.load(open(sys.argv[1]));sys.exit(1 if d.get('remark') else 0)" "$1.json" 2>/dev/null && { echo "$1 have"; exit 0; }
w=6; for i in 1 2 3 4 5 6; do
 c=$(curl -sS -m 80 --compressed -A "ring-demo/1.0" -o "$1.tmp" --data-urlencode "data=$2" https://overpass-api.de/api/interpreter -w "%{http_code}" 2>&1)
 if python3 -I -c "import json,sys;d=json.load(open(sys.argv[1]));sys.exit(1 if d.get('remark') else 0)" "$1.tmp" 2>/dev/null; then mv "$1.tmp" "$1.json"; echo "$1 ok $(wc -c < "$1.json") try $i"; exit 0; fi
 echo "$1 http $c, waiting ${w}s"; sleep $w; w=$((w*2)); done; echo "$1 GAVE UP"; exit 1
