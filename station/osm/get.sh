#!/bin/bash
# get.sh name query : polite fetch with exponential backoff, one request at a time
w=5; for i in 1 2 3 4; do
 c=$(curl -sS -m 45 -A "ring-demo/1.0" -o "$1.tmp" --data-urlencode "data=$2" https://overpass-api.de/api/interpreter -w "%{http_code}")
 if [ "$c" = 200 ] && head -c 1 "$1.tmp" | grep -q '{'; then mv "$1.tmp" "$1.json"; echo "$1 ok $(wc -c < "$1.json") bytes, try $i"; exit 0; fi
 echo "$1 http $c, waiting ${w}s"; sleep $w; w=$((w*2)); done; exit 1
