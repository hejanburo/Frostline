import http.server as h,os,sys
root=os.path.abspath(sys.argv[1]);shots=os.path.abspath(sys.argv[2])
class R(h.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=root,**k)
    def end_headers(s):s.send_header('Cache-Control','no-store');super().end_headers()
    def translate_path(s,p):
        if p.startswith('/__ref/'):return os.path.join(shots,'ref',os.path.normpath(p[7:].split('?')[0]).lstrip('\\/.'))
        return super().translate_path(p)
    def do_PUT(s):
        base,p=(os.path.join(shots,'shots'),s.path[7:]) if s.path.startswith('/shots/') else (root,s.path)
        t=os.path.abspath(os.path.join(base,p.lstrip('/')))
        if not t.startswith(base):s.send_error(403);return
        os.makedirs(os.path.dirname(t),exist_ok=True);open(t,'wb').write(s.rfile.read(int(s.headers['Content-Length'])));s.send_response(204);s.end_headers()
    def log_message(s,f,*a):
        if len(a)>1 and str(a[1])[:1] in '45':super().log_message(f,*a)
R.extensions_map.update({'.js':'text/javascript','.webp':'image/webp','.woff2':'font/woff2'})
h.ThreadingHTTPServer(('127.0.0.1',8102),R).serve_forever()
