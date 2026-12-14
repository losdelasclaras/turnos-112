#!/usr/bin/env python3
"""Publica la cartelera del grupo cifrada en compartida/cartelera.json.

Uso: [GRUPO='contraseña'] python3 tools/publicar_cartelera.py hojas.json "etiqueta" [fecha]
  hojas.json: lista de hojas tal como las devuelve readPdf() de la app
              ([{month, year, src, people:[{name, days, pos?}]}]).
  etiqueta:   texto que verán (p. ej. "diciembre 2026, actualizada a 14/12/2026").
  fecha:      marca de la publicación (por defecto, ahora). Cada publicación nueva debe tener otra.
El formato interior es el mismo que el del enlace del cuadrante (#cq=), comprimido con deflate-raw.
Los nombres solo viajan cifrados: sin la contraseña no se pueden leer.
"""
import base64, calendar, datetime, json, os, sys, zlib
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives import hashes

b64u = lambda b: base64.urlsafe_b64encode(b).decode().rstrip('=')
src, label = sys.argv[1], sys.argv[2]
at = sys.argv[3] if len(sys.argv) > 3 else datetime.datetime.now().strftime('%Y-%m-%d %H:%M')
import re
# Sin GRUPO, la clave de la propia app (GRP_APP en web/src.html): llega a todos sin contraseña.
pw = os.environ.get('GRUPO') or re.search(r"const GRP_APP='([^']+)'", open('web/src.html').read()).group(1)
sheets = json.load(open(src))
names, m = [], {}
for sh in sheets:
    for p in sh['people']:
        if p['name'] not in names: names.append(p['name'])
for sh in sheets:
    y, mo = sh['year'], sh['month']
    nd = calendar.monthrange(y, mo + 1)[1]
    idx = {p['name']: p for p in sh['people']}
    rows = []
    for n in names:
        p = idx.get(n)
        if not p: rows.append(None); continue
        pos = p.get('pos') or {}
        rows.append(','.join((p['days'].get(str(d), '') + (pos.get(str(d), '') if p['days'].get(str(d)) else '')) for d in range(1, nd + 1)))
    m[f'{y}-{mo+1:02d}'] = {'s': sh.get('src') or 'cartelera', 'r': rows}
raw = json.dumps({'v': 1, 'n': names, 'm': m}, ensure_ascii=False, separators=(',', ':')).encode()
c = zlib.compressobj(9, zlib.DEFLATED, -15); z = c.compress(raw) + c.flush()
salt, iv, it = os.urandom(16), os.urandom(12), 200000
key = PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=salt, iterations=it).derive(pw.encode())
ct = AESGCM(key).encrypt(iv, z, None)
os.makedirs('compartida', exist_ok=True)
json.dump({'v': 1, 'at': at, 'label': label, 'it': it, 'salt': b64u(salt), 'iv': b64u(iv), 'data': b64u(ct)},
          open('compartida/cartelera.json', 'w'), ensure_ascii=False)
print('compartida/cartelera.json', len(names), 'personas', list(m))
