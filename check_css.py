import asyncio, functools, http.server, socketserver, threading, os, json
from playwright.async_api import async_playwright
ROOT="/workspace/work/tt-games"; PORT=8819
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
socketserver.TCPServer.allow_reuse_address=True
httpd=socketserver.TCPServer(("127.0.0.1",PORT),functools.partial(Q,directory=ROOT))
threading.Thread(target=httpd.serve_forever,daemon=True).start()
ENV=dict(os.environ); ENV["LD_LIBRARY_PATH"]="/workspace/tmp/libs/usr/lib/x86_64-linux-gnu"
EXE="/workspace/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=EXE,env=ENV)
        pg=await b.new_page(viewport={"width":390,"height":844},device_scale_factor=2)
        await pg.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="networkidle"); await pg.wait_for_timeout(900)
        print(await pg.evaluate("() => { const e=document.querySelector('.hg-herocard'); const cs=getComputedStyle(e); return {img:cs.backgroundImage.slice(0,200), size:cs.backgroundSize, pos:cs.backgroundPosition}; }"))
        await pg.screenshot(path="/workspace/scratch/v4shots/check-lobby.png")
        await b.close()
asyncio.run(main())
