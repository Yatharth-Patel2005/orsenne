#!/bin/bash
set -e
for name in ${@:-serein brume rive dune anse lande orme vol roux marin terre nuit selve sol piste cap}; do
  blender -b -t 7 -P scripts/lookbook.py -- "$name" 1200
  convert /tmp/orsenne/"$name".png -resize 960x960 -quality 89 public/look/"$name".webp
  convert /tmp/orsenne/"$name".png -resize 192x192 -quality 86 public/look/"$name"-sm.webp
done
