#!/bin/sh
# Genera index.html (web instalable, GitHub Pages) y app/src/main/assets/index.html (APK)
# a partir de web/src.html + web/parse.js
python3 - <<'PY'
s=open('web/src.html').read()
p=open('web/parse.js').read().replace("if(typeof module!=='undefined')module.exports={parseSheet};","")
html=s.replace('/*PARSE*/',p)
cdn='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/'
open('index.html','w').write(html.replace(cdn,'vendor/'))
open('app/src/main/assets/index.html','w').write(html.replace(cdn,''))
PY
