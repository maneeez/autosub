"""Validate and package AutoSub v1.1 using stdlib Python + installed Node.
No network access, build dependencies, Premiere automation or signing implied.
"""
from pathlib import Path
import hashlib, json, re, subprocess, sys, zipfile
import xml.etree.ElementTree as ET
from datetime import datetime, timezone

root = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(__file__).resolve().parents[1]
assert root.name == 'AutoSub_mr.h_v1.1'
checks = []
def passed(message): checks.append('PASS - ' + message)
def digest(data): return hashlib.sha256(data).hexdigest()

test_files = sorted(str(p.relative_to(root)) for p in (root/'tests').glob('*.test.js'))
run = subprocess.run(['node', '--test', *test_files], cwd=root, capture_output=True, text=True)
if run.returncode:
    print(run.stdout + run.stderr)
    raise SystemExit('FAIL - automated tests; no release ZIP created')
test_output = run.stdout + run.stderr
count_match = re.search(r'(?:#|\u2139) tests (\d+)', test_output)
count = int(count_match.group(1)) if count_match else len(re.findall(r'^.?\s*[\u2714]', test_output, flags=re.M))
passed(f'{count} automated tests (mocks explicitly identified below)')

required = ['extension/index.html','extension/CSXS/manifest.xml','extension/js/main.js',
            'extension/jsx/host.jsx','extension/core/credentials.ps1','INSTALL.bat','UPDATE.bat',
            'UNINSTALL.bat','README_INSTALL.txt','README_DEV.txt','TESTING.md','docs/API_CAPABILITIES.md',
            'baseline/AutoSub_mr.h_v1.0.zip','docs/V1_0_FILE_HASHES.json']
for name in required: assert (root/name).is_file(), 'Missing '+name
passed('Required runtime, installer, source and documentation files present')
for p in root.rglob('*'):
    assert not p.is_symlink(), 'Unexpected symlink '+str(p)

package = json.loads((root/'package.json').read_text())
assert package['version'] == '1.1.0'
assert not package.get('dependencies'), 'Unexpected runtime dependency'
xml = ET.parse(root/'extension/CSXS/manifest.xml').getroot()
assert xml.attrib['ExtensionBundleVersion'] == '1.1.0'
assert xml.attrib['ExtensionBundleId'] == 'com.mrh.autosub.v11'
for ext in xml.findall('./ExtensionList/Extension'): assert ext.attrib['Version']=='1.1.0'
for tag in ['MainPath','ScriptPath']:
    entry = xml.find('.//'+tag)
    assert entry is not None and (root/'extension'/entry.text).is_file()
assert xml.find('.//Menu').text == 'AutoSub mr.h v1.1'
assert '<span class="version">1.1</span>' in (root/'extension/index.html').read_text()
passed('JSON/XML parse, IDs, version 1.1.0, panel label, and manifest resource paths')

# The node suite parses each JS/JSX. Also prohibit modern syntax in host JSX.
host = (root/'extension/jsx/host.jsx').read_text()
code = re.sub(r'/\*.*?\*/|//[^\n]*', '', host, flags=re.S)
assert not re.search(r'\b(?:const|let|class)\s|=>|\?\.', code), 'Non-ES3 JSX token'
passed('JS/JSX Node syntax; host ExtendScript ES3 token guard (not an Adobe runtime test)')

builtins = {'fs','os','path','https','crypto','child_process','url'}
for p in (root/'extension').rglob('*.js'):
    text = p.read_text()
    for _, name in re.findall(r"require\((['\"])([^'\"]+)\1\)", text):
        if name.startswith('.'):
            q = p.parent/name
            assert q.is_file() or q.with_suffix('.js').is_file() or (q/'index.js').is_file(), (p,name)
        else: assert name in builtins, (p,'Unknown dependency',name)
    assert not re.search(r'gsk_[A-Za-z0-9]{12,}', text), 'Possible API key'
    assert not re.search(r'console\.(?:log|info|error|debug)\s*\(',text), 'Runtime console logging'
for name in re.findall(r"local\('([^']+)'\)",(root/'extension/js/main.js').read_text()):
    assert (root/'extension'/name).is_file(), name
html=(root/'extension/index.html').read_text()
for ref in re.findall(r'(?:src|href)="([^"#]+)"', html):
    assert not re.match(r'https?:',ref), 'Unexpected remote UI dependency'
    assert (root/'extension'/ref).is_file(),ref
passed('Static require/local/HTML asset paths resolve; no absent npm/CDN dependency or hardcoded key')

for bat, ps in [('INSTALL.bat','install.ps1'),('UPDATE.bat','install.ps1'),('UNINSTALL.bat','uninstall.ps1')]:
    data = (root/bat).read_bytes()
    assert b'\r\n' in data
    assert ('%~dp0installer\\'+ps).encode() in data
    assert (root/'installer'/ps).is_file()
passed('Windows BAT CRLF, quoted launcher path, bundled PowerShell file references')

old_hashes=json.loads((root/'docs/V1_0_FILE_HASHES.json').read_text())
changes=[]
for p in sorted((root/'extension').rglob('*')):
    if not p.is_file(): continue
    name=str(p.relative_to(root)).replace('\\','/')
    sha=digest(p.read_bytes());prior=old_hashes.get(name)
    changes.append({'path':name,'status':'unchanged' if sha==prior else ('modified' if prior else 'added'),'sha256':sha,'v1_0_sha256':prior})
(root/'docs/CHANGES.json').write_text(json.dumps({'baseline':'AutoSub_mr.h_v1.0.zip','version':'1.1.0','files':changes},indent=2)+'\n')
assert digest((root/'baseline/AutoSub_mr.h_v1.0.zip').read_bytes())=='0b240782794fe5c1a3a7bcb3e97b74dd8935daf76422d3d8777bd24965bbe80e'
passed('Uploaded v1.0 archive SHA256 unchanged; per-file change manifest generated')

report='''AutoSub mr.h v1.1 - TEST_REPORT
Date: DATE
Environment: Linux / NODE

STATUS DEFINITIONS
PASS: checks actually run in this environment, with the scope stated.
FAIL: executed checks currently failing.
NOT TESTED: target Windows/Premiere/live provider behavior not executed here.
User confirms uploaded v1.0 worked; this is not a runtime pass for v1.1.

PASS
CHECKS

FAIL
None in the executed suite. Prior transient assertion issues were fixed before
packaging. Unsupported features are disabled, not counted as implemented passes.

NOT TESTED
- Live Premiere 26.3 export/import, playback and editing of v1.1 results.
- Live Indonesian/English/Auto Detect speech recognition with a real Groq key.
- Native Progressive Words appearance, including frame coalescing and near Out.
- Save/reopen of native caption tracks after automatic temporary SRT cleanup.
- Actual Windows installer/update/uninstall execution and DPAPI roundtrip.
- Real 5/10-minute native render/import performance and network time.
- Chromium/CEP visual rendering: no Chromium executable available here.
- Graphic Text, animation, word-color/scale and Progressive Color rendering:
  explicitly disabled because no supported authoring path was verified.

AUTOMATED TEST SCOPE
Tests execute real segmentation, canonical timing, native Progressive Words SRT
serialization, WAV PCM conversion, file creation/deletion and capability guards.
Premiere DOM and HTTPS responses are simulated. UI controller runs against a
minimal DOM mock, not Chromium. Current-word and progressive-color tests exercise
the data model only; they do not enable or validate a Premiere graphic renderer.
Windows script locations/backup rules are statically inspected, not executed.

AUTOMATED OUTPUT
__TEST_OUTPUT__
'''.replace('DATE',datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')).replace('NODE',subprocess.check_output(['node','--version'],text=True).strip()).replace('CHECKS','\n'.join(checks)).replace('__TEST_OUTPUT__',test_output)
(root/'TEST_REPORT.txt').write_text(report,encoding='utf-8')

# Hash all package bytes after tests/reports. Integrity only, not signing.
hashes={str(p.relative_to(root)).replace('\\','/'):digest(p.read_bytes()) for p in sorted(root.rglob('*')) if p.is_file() and p.name!='SHA256SUMS.json'}
(root/'SHA256SUMS.json').write_text(json.dumps(hashes,indent=2)+'\n')
archive=root.parent/'AutoSub_mr.h_v1.1.zip'
with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
    for p in sorted(root.rglob('*')):
        if p.is_file():z.write(p,str(Path(root.name)/p.relative_to(root)))
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None
    for name,sha in hashes.items():assert digest(z.read(root.name+'/'+name))==sha,name
    file_count=len(z.namelist())
print(json.dumps({'archive':str(archive),'bytes':archive.stat().st_size,'sha256':digest(archive.read_bytes()),'files':file_count,'tests_passed':count,'failed':0,'zip_crc_and_hashes':'PASS','windows_premiere_live':'NOT TESTED'},indent=2))
