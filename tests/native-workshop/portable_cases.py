"""Regression for the actual Windows deep-notice failure; no browser or server."""
from pathlib import Path
import importlib.util,os,tempfile,unittest
helper=Path(__file__).resolve().parents[2]/'tools/native-workshop/paths.py'
spec=importlib.util.spec_from_file_location('workshop_paths',helper);paths=importlib.util.module_from_spec(spec);spec.loader.exec_module(paths)

class Paths(unittest.TestCase):
 def test_long_regular_resource_keeps_exact_bytes(self):
  with tempfile.TemporaryDirectory(prefix='native-paths-',dir=str(paths.extended(tempfile.gettempdir()))) as folder:
   root=paths.canonical_root(folder);relative='/'.join(['notices','vendor']+['retained-source-'+str(i) for i in range(18)]+['LICENSE.original'])
   f=root/relative;f.parent.mkdir(parents=True);f.write_bytes(b'Original selected notice.\n')
   self.assertGreater(len(str(f)),260);self.assertEqual(paths.checked_resource(root,relative).read_bytes(),b'Original selected notice.\n')
 def test_escape_and_nonfile_refusals(self):
  with tempfile.TemporaryDirectory(prefix='native-paths-') as folder:
   root=paths.canonical_root(folder)
   for value in ['../secret','/absolute','a\\b','a//b','a/./b','C:bad','']:
    with self.assertRaises(ValueError):paths.checked_resource(root,value)
   with self.assertRaises(ValueError):paths.checked_resource(root,'.')
 def test_hardlink_is_not_silently_adopted(self):
  with tempfile.TemporaryDirectory(prefix='native-paths-') as folder:
   root=paths.canonical_root(folder);a=root/'a';b=root/'b';a.write_bytes(b'x');os.link(a,b)
   with self.assertRaises(ValueError):paths.checked_resource(root,'b')

if __name__=='__main__':unittest.main()
