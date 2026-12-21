"""Exercise the real compressed release and file-level navigation."""
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
import threading,tempfile,shutil,os
from pathlib import Path
from playwright.sync_api import sync_playwright,expect

ROOT=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def run():
    out=ROOT/'browser-checks'
    out.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as root, sync_playwright() as pw:
        shutil.copytree(ROOT/'dist',Path(root)/'federalcompetitions')
        s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root))
        threading.Thread(target=s.serve_forever,daemon=True).start()
        base=f'http://127.0.0.1:{s.server_port}/federalcompetitions/'
        b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or None)
        try:
            for width in (1280,360,320):
                p=b.new_page(viewport={'width':width,'height':930})
                errors=[]
                p.on('pageerror',lambda e:errors.append(str(e)))
                p.goto(base)
                expect(p.locator('.num').first).to_have_text('412')
                assert '154.5' in p.inner_text('#record')
                assert p.locator('.bars .bar').count()==12
                p.screenshot(path=str(out/f'page{width}.png'))
                if width==1280:
                    p.screenshot(path=str(out/'file.png'),clip={'x':0,'y':0,'width':1280,'height':800})
                assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
                p.locator('.tools button').first.click()
                p.locator('.ticket').first.click()
                assert '412 submitted' in p.inner_text('#pinned')
                p.fill('#query','RCM25J-180517-000004')
                assert '1 matching file entry' in p.inner_text('#status')
                p.locator('[data-preset=inv]').click()
                assert p.locator('.history button').count()>=3
                p.locator('.history button').first.click()
                assert 'Withheld' in p.inner_text('#record')
                p.locator('[data-preset=hidden]').click()
                assert p.locator('.supp').count()==2
                assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
                p.fill('#query','<svg onload=alert(1)>')
                assert p.locator('#record').is_hidden()
                p.goto(base+'?class=AS-02')
                expect(p.locator('#query')).to_have_value('AS-02')
                p.goto(base+'classifications/it-02/')
                assert 'IT-02' in p.title()
                p.locator('li a[href*="?ad="]').first.click()
                expect(p.locator('#status')).to_contain_text('record link')
                assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
                assert not errors,errors
                p.close()
        finally:
            b.close();s.shutdown()
if __name__=='__main__': run()
