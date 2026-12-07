#!/bin/sh
# Genera index.html (web instalable, GitHub Pages) y app/src/main/assets/index.html (APK)
# a partir de web/src.html + web/parse.js
python3 - <<'PY'
s=open('web/src.html').read()
import re; p=re.sub(r"if\(typeof module.*\n?","",open('web/parse.js').read())
html=s.replace('/*PARSE*/',p)
import datetime,zoneinfo
now=datetime.datetime.now(zoneinfo.ZoneInfo('Europe/Madrid'))
mes=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'][now.month-1]
html=html.replace('__BUILD__',f'{now.day} {mes}, {now:%H:%M}')
html=html.replace('__TS__',str(int(now.timestamp())))
cdn='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/'
cdn2='https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.2/'
open('index.html','w').write(html.replace(cdn,'vendor/').replace(cdn2,'vendor/'))
open('app/src/main/assets/index.html','w').write(html.replace(cdn,'').replace(cdn2,''))
PY
