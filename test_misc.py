import asyncio, functools, http.server, socketserver, threading, os, json
from playwright.async_api import async_playwright
ROOT="/workspace/work/tt-games"; OUT="/workspace/downloads/tt-games-hangame-v4"; PORT=8821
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
        errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
        pg.on("console", lambda m: errs.append(m.text) if m.type=="error" else None)
        await pg.goto(f"http://127.0.0.1:{PORT}/index.html"); await pg.wait_for_timeout(900)
        for gid,name,start in [("blackjack","bj","딜 시작"),("onecard","oc","대전 시작")]:
            await pg.evaluate("document.querySelector('#lobby-screen .screen-body').scrollTop=9999")
            await pg.click(f".gcard[data-id='{gid}']"); await pg.wait_for_timeout(400)
            await pg.click("#ch-enter"); await pg.wait_for_timeout(800)
            await pg.screenshot(path=f"{OUT}/dbg-{name}-idle.png")
            await pg.click(f"text={start}"); await pg.wait_for_timeout(1800)
            await pg.screenshot(path=f"{OUT}/33-{name}-play.png")
            for i in range(6):
                if await pg.locator("#sheet:not([hidden]) .sheet-card").count(): break
                btns = pg.locator(".actionbar .gbtn")
                if await btns.count()==0:
                    await pg.wait_for_timeout(600); continue
                await btns.first.click(); await pg.wait_for_timeout(900)
            await pg.screenshot(path=f"{OUT}/34-{name}-result.png")
            if await pg.locator("#sheet:not([hidden]) .sheet-card").count():
                await pg.click("#sheet:not([hidden]) .sheet-btns .gbtn:last-child"); await pg.wait_for_timeout(500)
            if await pg.locator("#table-screen:not([hidden])").count():
                await pg.click("#tbar-back"); await pg.wait_for_timeout(400)
                if await pg.locator("#sheet:not([hidden]) .sheet-card").count():
                    await pg.click("#sheet:not([hidden]) .sheet-btns .gbtn:last-child"); await pg.wait_for_timeout(400)
        print("errors:", errs)
        await b.close()
asyncio.run(main())
