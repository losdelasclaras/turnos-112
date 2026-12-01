#!/bin/sh
# Rebuilds app/src/main/assets/index.html from web/src.html + web/parse.js
python3 - <<'PY'
s=open('web/src.html').read()
p=open('web/parse.js').read().replace("if(typeof module!=='undefined')module.exports={parseSheet};","")
html=s.replace('/*PARSE*/',p).replace('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/','')
open('app/src/main/assets/index.html','w').write(html)
PY
