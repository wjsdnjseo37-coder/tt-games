import asyncio, os
from playwright.async_api import async_playwright
ENV=dict(os.environ); ENV["LD_LIBRARY_PATH"]="/workspace/tmp/libs/usr/lib/x86_64-linux-gnu"
EXE="/workspace/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
OUT="/workspace/downloads/tt-games-hangame-v4"
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=EXE,env=ENV)
        pg=await b.new_page(viewport={"width":390,"height":844},device_scale_factor=2)
        errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("https://wjsdnjseo37-coder.github.io/tt-games/", wait_until="networkidle")
        await pg.wait_for_timeout(1200)
        info = await pg.evaluate("""() => {
          const c=document.getElementById('fx-canvas');
          if(!c) return {canvas:false};
          window.FX.burst(195,420,{count:50,speed:7});
          window.FX.gold(195,360,{count:30,w:200});
          window.FX.shock(195,420,{speed:18});
          return {canvas:true,w:c.width,h:c.height};
        }""")
        await pg.wait_for_timeout(320)
        await pg.screenshot(path=f"{OUT}/live-07-canvas-fx.png")
        px = await pg.evaluate("""() => {
          const c=document.getElementById('fx-canvas');
          const g=c.getContext('2d');
          const d=g.getImageData(0,0,c.width,c.height).data;
          let n=0; for(let i=3;i<d.length;i+=4) if(d[i]>10) n++;
          return n;
        }""")
        print("canvas:", info, "colored px:", px, "errors:", errs)
        await b.close()
asyncio.run(main())
