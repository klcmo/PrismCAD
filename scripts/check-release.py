from pathlib import Path
import hashlib,json,re,sys,subprocess
root=Path(__file__).resolve().parent.parent
files=subprocess.check_output(['git','ls-files','-z'],cwd=root).decode().split('\0')
for name in filter(None,files):
 p=root/name
 if p.is_symlink() or p.name in ['pass','hosts.yml','.env'] or p.suffix.lower() in ['.apk','.jks','.p12','.key','.pem','.prt','.jt','.dwg','.zip'] or '.prism-signing' in p.parts:sys.exit('unexpected file: '+name)
 if re.search(rb'-----BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY-----|gh[opsu]_[A-Za-z0-9_]{32,}|github_pat_[A-Za-z0-9_]{30,}',p.read_bytes()):sys.exit('potential private data: '+name)
checks=json.loads((root/'docs/asset-checksums.json').read_text())
for file,digest in checks.items():
 if hashlib.sha256((root/file).read_bytes()).hexdigest()!=digest:sys.exit('asset digest mismatch: '+file)
print('checked',len(files)-1,'tracked files and',len(checks),'asset hashes')
