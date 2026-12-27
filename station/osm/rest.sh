#!/bin/bash
g(){ ./get2.sh "$1" "$2"; sleep 2; }
H='"highway"~"^(motorway|trunk|primary|secondary|tertiary|residential|unclassified|living_street|motorway_link|trunk_link|primary_link|secondary_link)$"'
i=0; for b in "25.756,-80.150,25.820,-80.112" "25.820,-80.150,25.888,-80.112" "25.756,-80.205,25.820,-80.150" "25.820,-80.205,25.888,-80.150"; do i=$((i+1)); g "r$i" "[out:json][timeout:60];way[$H]($b);out tags geom;"; done
i=0; for b in "25.800,-80.150,25.845,-80.112" "25.845,-80.150,25.888,-80.112" "25.800,-80.205,25.845,-80.180" "25.845,-80.205,25.888,-80.180"; do i=$((i+1)); g "c$i" "[out:json][timeout:60];way[\"building\"]($b);out tags geom;"; done
echo DONE
