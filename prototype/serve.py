from http.server import HTTPServer, BaseHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlsplit
html=Path(__file__).resolve().parent.parent/'design.html'
class Preview(BaseHTTPRequestHandler):
    def do_GET(self):
        if urlsplit(self.path).path not in ('/','/design.html'):
            self.send_error(404); return
        data=html.read_bytes()
        self.send_response(200)
        self.send_header('Content-Type','text/html; charset=utf-8')
        self.send_header('Content-Length',str(len(data)))
        self.send_header('Cache-Control','no-store')
        self.end_headers(); self.wfile.write(data)
if __name__=='__main__':
    print('Sign Korean preview: http://127.0.0.1:8791',flush=True)
    HTTPServer(('127.0.0.1',8791),Preview).serve_forever()
