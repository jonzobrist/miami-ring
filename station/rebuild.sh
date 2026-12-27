#!/bin/sh
# start again from the saved step-one shaders, apply the materials edit, build
cd "$(dirname "$0")" && /bin/cp -f v3/_s1.js v3/shaders.js && /bin/cp -f v3/_f2.js v3/frame.js && python3 edit_shaders2.py && python3 edit_shaders3.py && python3 edit_shaders4.py && node build.mjs test
