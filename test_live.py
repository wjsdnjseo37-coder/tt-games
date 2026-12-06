import asyncio, json, os, shutil
from playwright.async_api import async_playwright

LIVE = "https://wjsdnjseo37-coder.github.io/tt-games/"
OUT = "/workspace/downloads/tt-games-hangame-v3"
ENV = dict(os.environ)
ENV["LD_LIBRARY_PATH"] = "/workspace/tmp/libs/usr/lib/x86_64-linux-gnu"
EXE = "/workspace/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
ERR = []

async def ensure_lobby(page):
    for _ in range(5):
        if await page.locator("#lobby-screen:not([hidden])").count():
            return
        if await page.locator("#sheet:not([hidden])").count():
            await page.click("#sheet:not([hidden]) .sheet-btns .gbtn:last-child"); await page.wait_for_timeout(400); continue
        if await page.locator("#table-screen:not([hidden])").count():
            await page.click("#tbar-back"); await page.wait_for_timeout(500); continue
        await page.wait_for_timeout(400)

async def leave_table(page):
    if await page.locator("#sheet:not([hidden])").count():
        await page.click("#sheet:not([hidden]) .sheet-btns .gbtn:last-child"); await page.wait_for_timeout(500)
    if await page.locator("#table-screen:not([hidden])").count():
        await page.click("#tbar-back"); await page.wait_for_timeout(450)
        if await page.locator("#sheet:not([hidden])").count():
            await page.click("#sheet:not([hidden]) .sheet-btns .gbtn:last-child"); await page.wait_for_timeout(500)

async def open_game(page, gid):
    await ensure_lobby(page)
    await page.evaluate("document.querySelector('#lobby-screen .screen-body').scrollTop = 0")
    await page.wait_for_timeout(200)
    await page.click(f".gcard[data-id='{gid}']")
    await page.wait_for_timeout(450)
    await page.click("[data-enter]")
    await page.wait_for_timeout(700)

async def main():
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=EXE, env=ENV, args=["--no-sandbox"])
        page = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        page.on("console", lambda m: ERR.append(f"[{m.type}] {m.text}") if m.type == "error" else None)
        page.on("pageerror", lambda e: ERR.append(f"[pageerror] {e}"))
        await page.goto(LIVE + "?reset=1", wait_until="networkidle")
        await page.wait_for_timeout(1200)
        await page.screenshot(path=f"{OUT}/01-lobby.png")
        print("live title:", await page.title())

        # room modal
        await page.click(".gcard[data-id='matgo']")
        await page.wait_for_timeout(500)
        await page.screenshot(path=f"{OUT}/02-rooms.png")
        await page.click(".room-close")
        await page.wait_for_timeout(300)

        # ── 신맞고
        await open_game(page, "matgo")
        await page.click("text=판 시작")
        await page.wait_for_timeout(2300)
        for i in range(9):
            try:
                await page.wait_for_selector("#mg-hand .hw.can", timeout=3500)
            except Exception:
                pass
            if await page.locator("#mg-hand .hw").count() == 0:
                await page.wait_for_timeout(700); break
            await page.evaluate("""() => {
                const c = document.querySelector('#mg-hand .hw.can') || document.querySelector('#mg-hand .hw');
                if (c) c.click();
            }""")
            await page.wait_for_timeout(950)
            if i == 4:
                await page.screenshot(path=f"{OUT}/02-matgo.png")
        await page.screenshot(path=f"{OUT}/02b-matgo-table.png")
        for i in range(40):
            if await page.locator(".gs-modal").count():
                await page.wait_for_timeout(300)
                await page.screenshot(path=f"{OUT}/03-matgo-gostop.png")
                await page.click("[data-gs='stop']")
                await page.wait_for_timeout(1000)
                break
            if await page.locator("#sheet:not([hidden])").count():
                break
            try:
                await page.wait_for_selector("#mg-hand .hw.can", timeout=3500)
            except Exception:
                pass
            if await page.locator("#mg-hand .hw").count() == 0:
                await page.wait_for_timeout(700); continue
            await page.evaluate("""() => {
                const c = document.querySelector('#mg-hand .hw.can') || document.querySelector('#mg-hand .hw');
                if (c) c.click();
            }""")
            await page.wait_for_timeout(900)
        await page.wait_for_timeout(700)
        await page.screenshot(path=f"{OUT}/04-matgo-result.png")
        print("matgo:", await page.evaluate("({errs: window.__ttErrors, my: document.querySelector('#mg-myscore')?.textContent, sheet: !!document.querySelector('.sheet-card')})"))
        await leave_table(page)

        # ── 섯다
        await open_game(page, "seotda")
        await page.click("text=패 돌리기")
        await page.wait_for_timeout(1300)
        if await page.locator("#sd-act .gbtn").count():
            await page.click("#sd-act .gbtn")
        await page.wait_for_timeout(800)
        await page.screenshot(path=f"{OUT}/05-seotda.png")
        for i in range(8):
            if await page.locator("#sheet:not([hidden])").count(): break
            btns = page.locator("#sd-act .gbtn")
            if await btns.count() == 0: break
            await btns.first.click()
            await page.wait_for_timeout(1100)
        await page.wait_for_timeout(600)
        await page.screenshot(path=f"{OUT}/05b-seotda-result.png")
        await leave_table(page)

        # ── 세븐포커
        await open_game(page, "sevenpoker")
        await page.click("text=게임 시작")
        await page.wait_for_timeout(1800)
        if await page.locator("#pk-actions .gbtn").count():
            await page.click("#pk-actions .gbtn")
            await page.wait_for_timeout(900)
        await page.screenshot(path=f"{OUT}/06-poker.png")
        for i in range(10):
            if await page.locator("#sheet:not([hidden])").count(): break
            btns = page.locator("#pk-actions .gbtn")
            if await btns.count() == 0: break
            await btns.first.click()
            await page.wait_for_timeout(900)
        await page.screenshot(path=f"{OUT}/06b-poker-result.png")
        await leave_table(page)

        # ── 로우바둑이
        await open_game(page, "lowbadugi")
        await page.click("text=게임 시작")
        await page.wait_for_timeout(1500)
        await page.evaluate("document.querySelectorAll('#bd-myhand .pc')[0]?.click()")
        await page.wait_for_timeout(250)
        await page.screenshot(path=f"{OUT}/07-badugi.png")
        for r in range(3):
            if await page.locator("#bd-act .gbtn").count():
                await page.locator("#bd-act .gbtn").first.click()
                await page.wait_for_timeout(900)
            for i in range(4):
                if await page.locator("#sheet:not([hidden])").count(): break
                btns = page.locator("#bd-act .gbtn")
                if await btns.count() == 0: break
                await btns.first.click()
                await page.wait_for_timeout(800)
            if await page.locator("#sheet:not([hidden])").count(): break
        await page.screenshot(path=f"{OUT}/07b-badugi-result.png")
        await leave_table(page)

        # ── 블랙잭
        await open_game(page, "blackjack")
        await page.click("text=딜 시작")
        await page.wait_for_timeout(1700)
        await page.screenshot(path=f"{OUT}/08-blackjack.png")
        for i in range(6):
            if await page.locator("#sheet:not([hidden])").count(): break
            btns = page.locator("#bj-act .gbtn")
            if await btns.count(): await btns.first.click()
            await page.wait_for_timeout(900)
        await page.screenshot(path=f"{OUT}/08b-blackjack-result.png")
        await leave_table(page)

        # ── 원카드
        await open_game(page, "onecard")
        await page.click("text=대전 시작")
        await page.wait_for_timeout(1500)
        await page.screenshot(path=f"{OUT}/09-onecard.png")
        for i in range(14):
            if await page.locator("#sheet:not([hidden])").count(): break
            decl = page.locator("#oc-act .gbtn")
            if await decl.count() and (await page.evaluate("document.querySelector('#oc-act .gbtn b')?.textContent")) == "원카드!":
                await decl.first.click(); await page.wait_for_timeout(250)
            await page.evaluate("""() => {
                const c = document.querySelector('#oc-hand .pc.playable') || document.querySelector('#oc-hand .pc');
                if (c) c.click();
            }""")
            await page.wait_for_timeout(1100)
        await page.screenshot(path=f"{OUT}/09b-onecard-play.png")
        await leave_table(page)

        # 기타
        await page.click("#lobby-screen .tab[data-tab='records']")
        await page.wait_for_timeout(400)
        await page.screenshot(path=f"{OUT}/10-records.png")
        await page.click("#records-screen .tab[data-tab='lobby']")
        await page.wait_for_timeout(300)
        await page.click("#btn-attend")
        await page.wait_for_timeout(400)
        await page.screenshot(path=f"{OUT}/11-attend.png")
        await page.click("#sheet:not([hidden]) .sheet-btns .gbtn:last-child")
        await page.wait_for_timeout(300)
        await page.click("#btn-mission")
        await page.wait_for_timeout(400)
        await page.screenshot(path=f"{OUT}/12-mission.png")

        print("ttErrors:", json.dumps(await page.evaluate("window.__ttErrors"), ensure_ascii=False))
        print("console:", json.dumps(ERR[-12:], ensure_ascii=False))
        print("overflow:", await page.evaluate("(()=>{const a=document.getElementById('app');return [a.scrollWidth,a.clientWidth,document.documentElement.scrollHeight,window.innerHeight]})()"))
        await b.close()

asyncio.run(main())
