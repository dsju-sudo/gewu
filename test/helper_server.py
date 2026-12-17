# 测试用：在本机（非 Windows 也行）启动构建好的小帮手服务，打印带口令的地址。
import sys, importlib.util, importlib.machinery, pathlib, tempfile, threading
dist = pathlib.Path(__file__).resolve().parent.parent / 'dist' / '格物-小帮手.pyw'
ld = importlib.machinery.SourceFileLoader('gewu_helper', str(dist)); spec = importlib.util.spec_from_loader('gewu_helper', ld)
m = importlib.util.module_from_spec(spec); ld.exec_module(m)
app = pathlib.Path(tempfile.mkdtemp(prefix='gewu-app-'))
srv = m.LocalServer(('127.0.0.1', 0), app / 'chatgpt.dpapi', display=lambda u: print('DISPLAY', u, flush=True))
print('URL', srv.bound, flush=True)
srv.serve()
