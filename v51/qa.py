# Create a separate local QA page without changing the distributable build
import tempfile,subprocess,shutil,sys
from pathlib import Path
with tempfile.TemporaryDirectory() as d:
 for name in ['src','assets']:shutil.copytree(name,Path(d,name))
 for name in ['build.py','offline.py','gallery.html']:shutil.copy(name,d)
 for cmd in [['build.py','--qa'],['offline.py']]:subprocess.run([sys.executable,*cmd],cwd=d,check=True)
 shutil.copy(Path(d,'naru-complete.html'),'qa.html')
