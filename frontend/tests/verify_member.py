"""Only generated test accounts. Passwords stay out of logs and screenshots."""
import os
import secrets
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

base = os.getenv("FRONTEND_BASE_URL", "http://127.0.0.1:3099").rstrip("/")
preview = os.environ.pop("GK99_CHECK_PASSWORD", "")
if preview:
    assert base == "https://gk99-web-gk99-staging.up.railway.app"
handle = 'test_' + secrets.token_hex(6)
password = secrets.token_urlsafe(24)
errors = []

def visit(browser, width):
    auth = {"http_credentials": {"username": "tester", "password": preview, "origin": base}} if preview else {}
    ctx = browser.new_context(viewport={"width": width, "height": 844}, timezone_id="Asia/Taipei", **auth)
    page = ctx.new_page()
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_default_timeout(10000)
    page.goto(base + '/#welcome')
    page.get_by_role('link', name='會員旅程 · 登入或註冊').click()
    expect(page.get_by_role("heading", name="登入你的旅程")).to_be_visible()
    return page

def check(page, label):
    expect(page.locator("main")).to_have_attribute("aria-busy", "false")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), label
    if not preview and os.getenv("GK99_CAPTURE"):
        dest = Path(os.environ["GK99_CAPTURE"])
        dest.mkdir(exist_ok=True, parents=True)
        page.screenshot(path=dest / (label + '.png'), full_page=True, animations='disabled')

def click(page, label):
    page.get_by_role("button", name=label, exact=True).click()
    expect(page.locator("main")).to_have_attribute("aria-busy","false",timeout=15000)

def fill(page):
    page.fill('[name=handle]',handle)
    page.fill('[name=password]',password)

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"))
    first = visit(browser,390)
    check(first,'signin')
    click(first,'建立測試帳號')
    fill(first)
    first.fill('[name=again]',password)
    click(first,'註冊並登入')
    expect(first.locator('input[name=goal]')).to_be_visible()
    session = next(c for c in first.context.cookies() if c['name'] in ['__Host-gk99','gk99_local'])
    assert session['httpOnly'] and session['sameSite']=='Strict'
    if preview:
        assert session['secure'] and session['name']=='__Host-gk99'
    check(first,'create')
    first.fill('[name=goal]','讀完第一本日文小說')
    click(first,'建立會員旅程')
    expect(first.locator('main')).to_contain_text('讀完第一本日文小說')
    check(first,'goal')
    click(first,'燈塔')
    expect(first.locator('.chapter-grid .locked')).to_have_count(8)
    click(first,'查看神器卡冊')
    expect(first.locator('.chapter-grid .owned')).to_have_count(0)
    click(first,'回到今天')
    click(first,'開始專注')
    expect(first.get_by_role('timer')).not_to_have_text('00:00')
    click(first,'暫停')
    frozen = first.get_by_role('timer').inner_text()
    first.reload()
    expect(first.get_by_role('timer')).to_have_text(frozen)
    check(first,'paused')

    second = visit(browser,320)
    fill(second)
    click(second,'登入')
    expect(second.get_by_role('timer')).to_have_text(frozen)
    check(second,'second')
    click(second,'繼續計時')
    click(second,'結束並回報')
    check(second,'confirm')
    click(second,'確認部分完成（−4 HP）')
    expect(second.locator('main')).to_contain_text('24 → 20 HP')
    check(second,'report')
    first.reload()
    expect(first.locator('main')).to_contain_text('24 → 20 HP')
    click(second,'登出')
    second.reload()
    expect(second.get_by_role("heading", name="登入你的旅程")).to_be_visible()
    first.set_viewport_size({"width":430,"height":844})
    first.reload()
    expect(first.locator('main')).to_contain_text('讀完第一本日文小說')
    check(first,'report430')
    click(first,'登出')
    assert not errors,errors
    browser.close()
    print('PASS member: sign-up, goal, tower, locked collection, timer, pause, reload, second browser, report, separate logouts, 320/390/430')
