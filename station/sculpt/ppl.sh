#!/bin/zsh
# ppl.sh [parts...]: carve the named parts four at a time, then photograph four figures
run(){ for n in "$@"; do node bake.mjs make $n > tl_$n.txt 2>&1 & done; wait; }
A=("$@"); while (( ${#A} )); do run ${A[1,4]}; A=(${A[5,-1]}); done
grep -h -v -E '_hi|^[a-z0-9]+_(mid|lo) [0-9]{1,3}$' tl_*.txt
M1='headm1_hi+slick_hi+bodym_hi+tee_hi+jacket_hi+slacks_hi+loafer_hi'
M2='headm2_hi+full_hi+bodym_hi+shirt_hi+legsm_hi+shorts_hi+sneaker_hi'
F1='headf1_hi+long_hi+bodyf_hi+dress_hi+legsf_hi+flat_hi'
F2='headf2_hi+tail_hi+bodyf_hi+ftee_hi+fjeans_hi+fsneaker_hi'
node clay.mjs p1.png 460 900 4 "$M1|35,4,5.2,0,.9,0,22" "$M2|35,4,5.2,0,.9,0,22" "$F1|35,4,5.2,0,.85,0,22" "$F2|35,4,5.2,0,.85,0,22" &
node clay.mjs p2.png 460 460 4 "$M1|35,2,1.9,0,1.55,0,16" "$M2|10,2,1.9,0,1.55,0,16" "$F1|35,2,1.9,0,1.44,0,16" "$F2|75,2,1.9,0,1.44,0,16" & wait
