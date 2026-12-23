"""Build a variant of the supplied editable kit without saving over Segnali."""
import bpy
from pathlib import Path
from math import sqrt
ROOT = Path(__file__).resolve().parents[1]
source = ROOT/'art'/'segni.py'
# Reuse the actual swatches, sheet metal, clamp and binary export routines.
# Main geometry remains shared. Variant configuration is injected below.
src = source.read_text()
for old, new in [
  ("Segnali.blend","Highway1.blend"),("sign-kits.js","sign-kits-ca.js"),
  ("art/segni.py","art/canada-signs.py"),("Segnali / Passo Sera","Highway 1 / Canadian Rockies"),
  ("1.064*sqrt(3)/2,'triangle',.059","1.064,'diamond',.045"),
  (".712,.712,'round',.356",".677,.716,'rect',.043"),
  ("[(-.242,.566),(.105,.207)]","[(-.16,.44),(.16,.44)]"),
  ("    if shape=='triangle':","""    if shape=='diamond':
        q=w/2-sqrt(2)*offset
        return rounded([(0,-q),(q,0),(0,q),(-q,0)],r-offset,5)
    if shape=='triangle':""")]:
    if old not in src:
        raise ValueError("Review changed upstream generator near "+old)
    src=src.replace(old,new)
exec(compile(src,str(source),'exec'))
