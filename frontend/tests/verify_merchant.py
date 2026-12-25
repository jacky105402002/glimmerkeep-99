"""Local Docker only. Exercise both floors with synthetic time on new accounts."""
import os
import secrets
import subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

url = "http://127.0.0.1:3099/#member"
expect.set_options(timeout=12000)


def exercise(browser, profile, width):
    handle = "fog_" + secrets.token_hex(7)
    password = secrets.token_urlsafe(24)
    errors = []
    settings = {**profile, "viewport":{"width":width, "height":812}, "timezone_id":"Asia/Taipei"}
    settings.pop("default_browser_type", None)
    ctx = browser.new_context(**settings)
    page = ctx.new_page()
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.set_default_timeout(14000)
    page.goto(url)
    main = page.locator("main")

    def tap(label):
        page.evaluate("window.tapped=false; addEventListener('touchstart',()=>window.tapped=true,{once:true})")
        page.get_by_role("button", name=label, exact=True).tap()
        assert page.evaluate("window.tapped")
        expect(main).to_have_attribute("aria-busy","false")

    def check(name):
        expect(main).to_have_attribute("aria-busy","false")
        expect(page.locator(".port-city img")).to_be_visible()
        expect(page.locator(".port-foe > img")).to_be_visible()
        page.locator(".port img").evaluate_all("els=>Promise.all(els.map(img=>img.decode()))")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert page.locator('button:visible').evaluate_all("els=>els.every(e=>e.getBoundingClientRect().height>=43)")
        if os.environ.get("GK99_CAPTURE"):
            dest = Path(os.environ["GK99_CAPTURE"])
            dest.mkdir(parents=True,exist_ok=True)
            page.screenshot(path=dest/f"{width}-{name}.png", full_page=True, animations="disabled",scale="css")

    def fixture(change, phase):
        result = subprocess.run(["docker","compose","exec","-T","db","psql","-X","-v","ON_ERROR_STOP=1",
            "-U","gk99","-d","gk99_local","-Atq"], check=True, capture_output=True, text=True,
            input=f"""UPDATE focus_days f SET {change} FROM journeys j JOIN players p ON p.id=j.player_id
            WHERE p.handle='{handle}' AND f.journey_id=j.id AND f.phase='{phase}'
            AND f.local_day=(now() AT TIME ZONE j.time_zone)::date RETURNING f.id;""")
        assert len(result.stdout.strip())==36

    def complete():
        tap("開始專注")
        tap("結束並回報")
        fixture("elapsed_ms=1500000","confirm")
        page.reload()
        tap("確認達標")

    tap("建立測試帳號")
    for key,value in [("handle",handle),("password",password),("again",password)]:
        page.fill("[name="+key+"]",value)
    tap("註冊並登入")
    page.fill("[name=goal]","每天讀一段故事")
    tap("建立會員旅程")
    complete()
    expect(main).to_contain_text("晨鐘碎片")
    tap("重新讀取今日進度")
    expect(main).to_contain_text("第一盞燈亮了")
    fixture("local_day=local_day-2","report")
    tap("重新讀取今日進度")
    expect(page.get_by_role("heading",name="霧港商人")).to_be_visible()
    expect(main).to_contain_text("主卡封印 0 / 2")
    tap("清空桌面")
    expect(main).to_contain_text("關掉通知")
    check("merchant")
    complete()
    expect(main).to_contain_text("第一道封印解開了")
    expect(main).to_contain_text("商人 10 HP")
    check("seal")
    fixture("local_day=local_day-1","report")
    page.reload()
    expect(main).to_contain_text("主卡封印 1 / 2")
    complete()
    expect(main).to_contain_text("已收藏　守夜燈芯")
    expect(page.locator(".nl-lights .lit")).to_have_count(2)
    check("wick")
    page.reload()
    expect(main).to_contain_text("26 / 26")
    expect(main).to_contain_text("空下來的桌子")
    tap("登出")
    assert not errors
    ctx.close()
    print("PASS",browser.browser_type.name,width,"touch / first clear / merchant / two days / wick / reload")


with sync_playwright() as pw:
    for engine, profile, width in [(pw.chromium, "Pixel 7", 320),(pw.webkit, "iPhone 15", 393)]:
        opts = {"executable_path": os.environ["CHROMIUM_PATH"]} if engine.name=="chromium" else {}
        browser = engine.launch(**opts)
        try:
            exercise(browser,pw.devices[profile],width)
        finally:
            browser.close()
