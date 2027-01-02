#!/usr/bin/env python3
import http.server as http,sys,webbrowser,os,pathlib,socket,urllib.parse
os.chdir(pathlib.Path(__file__).resolve().parent)
class Game(http.SimpleHTTPRequestHandler):
 extensions_map={**http.SimpleHTTPRequestHandler.extensions_map,'.webp':'image/webp','.glb':'model/gltf-binary','.js':'text/javascript'}
 def do_GET(self):
  name=urllib.parse.unquote(urllib.parse.urlsplit(self.path).path)
  if name not in allowed or pathlib.Path(name[1:] or 'index.html').is_symlink() or self.headers.get('Host')!='127.0.0.1:'+str(self.server.server_port):
   return self.send_error(404)
  super().do_GET()
 do_HEAD=do_GET
 def end_headers(self):
  self.send_header('Cache-Control','private, max-age=7200' if self.path.endswith(('.glb','.png')) else 'no-cache')
  self.send_header('Content-Security-Policy',"default-src 'self'; media-src 'self' blob:; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; connect-src 'self' blob:; frame-ancestors 'none'; object-src 'none'")
  super().end_headers()
 def log_message(self,*a):pass
allowed={"/"}|{"/"+f.name for f in pathlib.Path(".").iterdir() if f.suffix in {".html",".js",".css",".png",".glb",".txt",".jpg",".mp4"}}
try:
 s=http.ThreadingHTTPServer(('127.0.0.1',50973),Game)
except OSError:sys.exit('Prototype port 50973 unavailable. Wait for the previous session to close.')
url='http://127.0.0.1:50973/'
print(url,flush=True)
print('Save in the game menu. Close the tab and press Control-C here to stop.')
try:
 if '--no-open' not in sys.argv:webbrowser.open(url)
 s.serve_forever()
except KeyboardInterrupt:pass
finally:s.server_close()
