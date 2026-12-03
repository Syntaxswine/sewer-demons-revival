"""Finite read-only allowlist server for one byte-verified portable workshop."""
from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from urllib.parse import urlsplit,unquote
from datetime import datetime,timezone,timedelta
import argparse,hashlib,json,os,threading,mimetypes,time
p=argparse.ArgumentParser();p.add_argument('--root',required=True);p.add_argument('--record',required=True);p.add_argument('--ttl',type=int,default=1200);p.add_argument('--port',type=int,default=0);a=p.parse_args()
assert 1<=a.ttl<=1800
root=Path(a.root).resolve(strict=True);record=Path(a.record).resolve(strict=True);assert not root.is_symlink() and not (record/'start.json').exists()
audit=Path(str(root)+'.audit.json');data=json.loads(audit.read_text());content={}
for r in data['files']:
 f=(root/r['path']).resolve(strict=True);assert f.is_relative_to(root) and not f.is_symlink();b=f.read_bytes();assert len(b)==r['bytes'] and hashlib.sha256(b).hexdigest()==r['sha256'];content['/'+r['path']]=(b,mimetypes.guess_type(f.name)[0] or 'application/octet-stream')
assert '/index.html' in content
for key,(b,mime) in list(content.items()):
 if key.endswith(('.mjs','.js')):content[key]=(b,'text/javascript')
 if key.endswith('.gltf'):content[key]=(b,'model/gltf+json')
stop=record/'stop.flag';reason={'value':'explicit stop'}
class Handler(BaseHTTPRequestHandler):
 def log_message(self,*args):pass
 def do_POST(self):self.send_error(405)
 def do_PUT(self):self.send_error(405)
 def do_DELETE(self):self.send_error(405)
 def do_GET(self):self.reply(False)
 def do_HEAD(self):self.reply(True)
 def reply(self,head):
  url=urlsplit(self.path)
  if url.query or url.fragment:self.send_error(400);return
  key=unquote(url.path,errors='strict');key='/index.html' if key=='/' else key
  if key=='/favicon.ico':self.send_response(204);self.end_headers();return
  entry=content.get(key)
  if entry is None:self.send_error(404);return
  b,mime=entry;self.send_response(200);self.send_header('Content-Type',mime);self.send_header('Content-Length',str(len(b)));self.send_header('Cache-Control','no-store');self.send_header('X-Content-Type-Options','nosniff');self.end_headers()
  if not head:
   try:self.wfile.write(b)
   except (BrokenPipeError,ConnectionResetError):pass
server=ThreadingHTTPServer(('127.0.0.1',a.port),Handler);server.daemon_threads=True
now=datetime.now(timezone.utc)
start={'pid':os.getpid(),'port':server.server_port,'startedUtc':now.isoformat(),'expiresUtc':(now+timedelta(seconds=a.ttl)).isoformat(),'root':str(root),'filesVerified':len(content),'siteSHA256':data['siteSHA256'],'auditSHA256':hashlib.sha256(audit.read_bytes()).hexdigest(),'stopFile':str(stop),'automaticDeadlineSeconds':a.ttl,'purpose':'actual native-workshop browser round trip; GET/HEAD only; bytes pinned in memory'}
(record/'start.json').write_text(json.dumps(start,indent=2)+'\n')
done=threading.Event()
def expire():reason['value']='automatic deadline';server.shutdown()
def watch():
 while not done.wait(.2):
  if stop.exists():server.shutdown();return
timer=threading.Timer(a.ttl,expire);timer.daemon=True;timer.start();threading.Thread(target=watch,daemon=True).start()
try:server.serve_forever(poll_interval=.2)
finally:
 done.set();timer.cancel();server.server_close();(record/'cleanup.json').write_text(json.dumps({'pid':os.getpid(),'port':start['port'],'exitedUtc':datetime.now(timezone.utc).isoformat(),'reason':reason['value'],'serverClosed':True},indent=2)+'\n')
