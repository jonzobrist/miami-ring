#!/bin/bash
g(){ [ -s "$1.json" ] || ./get.sh "$1" "$2"; sleep 2; }
g coast '[out:json][timeout:40];way["natural"="coastline"](25.70,-80.25,25.95,-80.08);out geom;'
g hotels '[out:json][timeout:30];nwr["tourism"~"hotel|motel"]["name"](25.76,-80.146,25.885,-80.115);out tags center;'
g roads '[out:json][timeout:45];way["highway"~"^(motorway|trunk|primary|secondary|tertiary|residential|unclassified|living_street|motorway_link|trunk_link|primary_link|secondary_link)$"](25.756,-80.205,25.888,-80.112);out tags geom;'
g green '[out:json][timeout:40];(way["leisure"~"^(park|golf_course|garden|pitch)$"](25.756,-80.205,25.888,-80.112);way["landuse"~"^(cemetery|grass|recreation_ground)$"](25.756,-80.205,25.888,-80.112););out tags geom;'
g water '[out:json][timeout:40];(way["natural"="water"](25.756,-80.205,25.888,-80.112);relation["natural"="water"](25.756,-80.205,25.888,-80.112););out tags geom;'
i=0; for b in "25.756,-80.150,25.800,-80.112" "25.800,-80.150,25.888,-80.112" "25.756,-80.180,25.888,-80.150" "25.756,-80.205,25.800,-80.180" "25.800,-80.205,25.888,-80.180"; do i=$((i+1)); g "b$i" "[out:json][timeout:45];way[\"building\"]($b);out tags geom;"; done
echo DONE; ls -la *.json
