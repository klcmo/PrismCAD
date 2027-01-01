"""Write public metadata from the final signed APK, never from an unverified URL."""
from pathlib import Path
import hashlib, re, subprocess, xml.etree.ElementTree as ET
root=Path(__file__).resolve().parents[1]
manifest=ET.parse(root/'AndroidManifest.xml').getroot()
ns='{http://schemas.android.com/apk/res/android}'
v=manifest.attrib[ns+'versionName']; code=manifest.attrib[ns+'versionCode']
assert re.fullmatch(r'\d+\.\d+\.\d+(-beta\.[1-9]\d*)?',v)
apk=root.parent/('TenonCAD-'+v+'.apk')
subprocess.run(['apksigner','verify',str(apk)],check=True)
line=subprocess.check_output(['aapt','dump','badging',str(apk)]).decode().splitlines()[0]
assert "name='io.github.local.prismview'" in line and f"versionCode='{code}'" in line and f"versionName='{v}'" in line
raw=apk.read_bytes();digest=hashlib.sha256(raw).hexdigest()
assert 0<len(raw)<=100*1024*1024
out=root/'updates';out.mkdir(exist_ok=True)
html=(root/'assets/index.html').read_text()
notes=re.search(r'<template id="installedChanges">(.*?)</template>',html,re.S).group(1).strip().replace('\\','\\\\').replace('\n','\\n')
for channel in (['beta'] if '-beta.' in v else ['stable','beta']):
 (out/(channel+'.properties')).write_text(f'repo=klcmo/TenonCAD\nversion={v}\ncode={code}\nsize={len(raw)}\nsha256={digest}\nnotes={notes}\n',encoding='utf-8')
 assert (out/(channel+'.properties')).stat().st_size<=2048
apk.with_suffix('.sha256').write_text(digest+'  '+apk.name+'\n',encoding='ascii')
