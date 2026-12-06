import asyncio, json, os
from playwright.async_api import async_playwright
ENV=dict(os.environ); ENV["LD_LIBRARY_PATH"]="/workspace/tmp/libs/usr/lib/x86_64-linux-gnu"
EXE="/workspace/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
OUT="/workspace/downloads/tt-games-hangame-v4"
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=EXE,env=ENV)
        pg=await b.new_page(viewport={"width":390,"height":844},device_scale_factor=2)
        errs=[]; fails=[]
        pg.on("console", lambda m: errs.append(m.text) if m.type=="error" else None)
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("requestfailed", lambda r: fails.append(r.url))
        await pg.goto("https://wjsdnjseo37-coder.github.io/tt-games/", wait_until="networkidle")
        await pg.wait_for_timeout(1600)
        await pg.screenshot(path=f"{OUT}/live-01-lobby.png")
        imgs = await pg.evaluate("() => [...document.images].map(i=>i.complete&&i.naturalWidth>0)")
        print("images ok:", all(imgs), len(imgs))
        # shop buy
        await pg.click(".screen:not([hidden]) .tab[data-tab='shop']")
        await pg.wait_for_timeout(500)
        await pg.screenshot(path=f"{OUT}/live-02-shop.png")
        before = await pg.evaluate("() => window.TT.state.points")
        btn = pg.locator(".si-btn.buy").first
        if await btn.count():
            await btn.click(); await pg.wait_for_timeout(600)
        after = await pg.evaluate("() => window.TT.state.points")
        av = await pg.evaluate("() => window.TT.state.avatarIdx")
        print("points", before, "->", after, "avatarIdx", av)
        await pg.screenshot(path=f"{OUT}/live-03-shop-buy.png")
        # matgo
        await pg.click(".screen:not([hidden]) .tab[data-tab='lobby']"); await pg.wait_for_timeout(400)
        await pg.click(".poster[data-poster='matgo']"); await pg.wait_for_timeout(500)
        await pg.screenshot(path=f"{OUT}/live-04-channels.png")
        await pg.click("#ch-enter"); await pg.wait_for_timeout(700)
        await pg.click("text=판 시작"); await pg.wait_for_timeout(2800)
        await pg.screenshot(path=f"{OUT}/live-05-matgo.png")
        # poker
        await pg.evaluate("() => window.TT.closeGame(true)"); await pg.wait_for_timeout(600)
        await pg.click(".screen:not([hidden]) .tab[data-tab='lobby']"); await pg.wait_for_timeout(400)
        await pg.click(".poster[data-poster='sevenpoker']"); await pg.wait_for_timeout(500)
        await pg.click("#ch-enter"); await pg.wait_for_timeout(700)
        await pg.click("text=게임 시작"); await pg.wait_for_timeout(2200)
        await pg.screenshot(path=f"{OUT}/live-06-poker-peel.png")
        print("errors:", errs)
        print("failed:", fails[:3])
        await b.close()
asyncio.run(main())
