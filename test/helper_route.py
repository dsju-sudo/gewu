# 小帮手找网络路线的测试：直连能通、全都不通、本机代理端口能通。用法：python3 -I test/helper_route.py
import importlib.util, importlib.machinery, os, sys, threading, http.server, socketserver, socket, pathlib
for k in list(os.environ):
    if k.lower().endswith('_proxy'): del os.environ[k]
src = pathlib.Path(__file__).resolve().parent.parent / 'helper' / 'gewu_helper.pyw'
ld = importlib.machinery.SourceFileLoader('gw', str(src)); spec = importlib.util.spec_from_loader('gw', ld)
gw = importlib.util.module_from_spec(spec); ld.exec_module(gw)
class H(http.server.BaseHTTPRequestHandler):
    def do_GET(s): s.send_response(200); s.send_header('Content-Length', '2'); s.end_headers(); s.wfile.write(b'{}')
    def log_message(*a): pass
def serve(port):
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', port), H); threading.Thread(target=srv.serve_forever, daemon=True).start(); return srv
fails = 0
def ok(c, name, extra=''):
    global fails
    print(('  ✓ ' if c else '  ✗ FAIL: ') + name + ('' if c else ' → ' + str(extra))); fails += 0 if c else 1
web = serve(0); gw.JWKS = f'http://127.0.0.1:{web.server_address[1]}/jwks'
ok(gw._probe()[0] == '直连', '直连能通时走直连')
gw.JWKS = 'http://auth.openai.invalid/jwks'
free = True
try: socket.create_connection(('127.0.0.1', 10808), timeout=.3).close(); free = False
except OSError: pass
if free:
    try: gw._probe(); ok(False, '全都不通时报错')
    except gw.UserIssue as e: ok('试过' in str(e) and '直连' in str(e), '全都不通时说清楚试过哪些路线', e)
    px = serve(10808)
    ok(gw._probe()[0].startswith('本机代理 127.0.0.1:10808'), '直连不通时自动用 v2rayN 的本机端口')
else: print('  （10808 端口已被占用，跳过代理端口测试）')
print(f'\n{fails} failed'); sys.exit(1 if fails else 0)
