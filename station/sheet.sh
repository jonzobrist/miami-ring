#!/bin/bash
# sheet.sh out.jpg cols w h files...
o=$1;c=$2;w=$3;h=$4;shift 4;n=$#;r=$(( (n+c-1)/c ))
{ echo "<body style='margin:0;display:grid;grid-template-columns:repeat($c,${w}px);background:#444;gap:4px;font:14px sans-serif;color:#fff'>";for f in "$@";do echo "<div style='position:relative'><img src='$PWD/$f' style='width:${w}px;height:${h}px;object-fit:cover;display:block'><b style='position:absolute;left:4px;bottom:2px;text-shadow:0 0 3px #000'>$f</b></div>";done;echo "</body>";} > sheet-$$.html
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars --allow-file-access-from-files --window-size=$(( c*w+(c-1)*4 )),$(( r*(h+4) )) --screenshot="$PWD/$o" "file://$PWD/sheet-$$.html" >/dev/null 2>&1
rm -f sheet-$$.html
