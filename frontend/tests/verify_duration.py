"""One real 25-minute run. No clock or database manipulation. Test accounts only."""
import os
import secrets
import time
from datetime import datetime, timezone
from playwright.sync_api import sync_playwright, expect

base = os.environ.get('FRONTEND_BASE_URL','http://127.0.0.1:3099').rstrip('/')
password = os.environ.pop('GK99_CHECK_PASSWORD','')
assert base == ('https://gk99-web-gk99-staging.up.railway.app' if password else 'http://127.0.0.1:3099')
auth = {'http_credentials':{'username':'tester','password':password,'origin':base}} if password else {}
handle='elapsed_'+secrets.token_hex(5)
secret=secrets.token_urlsafe(24)

def log(*s):
    print(datetime.now(timezone.utc).isoformat(), *s, flush=True)

def open_member(browser, register=False):
    ctx=browser.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,timezone_id='Asia/Taipei',**auth)
    p=ctx.new_page()
    p.set_default_timeout(18000)
    p.goto(base+'/#member')
    if register:
        tap(p,'建立測試帳號')
    p.fill('[name=handle]',handle)
    p.fill('[name=password]',secret)
    if register:
        p.fill('[name=again]',secret)
        tap(p,'註冊並登入')
        p.fill('[name=goal]','長時間專注測試')
        tap(p,'建立會員旅程')
    else:
        tap(p,'登入')
    return p

def tap(p,label):
    p.get_by_role('button',name=label,exact=True).tap()
    expect(p.locator('main')).to_have_attribute('aria-busy','false',timeout=15000)

def elapsed(p):
    expect(p.get_by_role('timer')).to_be_visible(timeout=15000)
    m,s=p.get_by_role('timer').inner_text().split(':')
    return int(m)*60+int(s)

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'])
    p=open_member(browser,True)
    tap(p,'開始專注')
    start=time.monotonic()
    log('started', base, elapsed(p))
    p.context.close()
    # The server owns the timer. Reopen from a different isolated browser context.
    for checkpoint in (300,900,1502):
        time.sleep(max(0,checkpoint-(time.monotonic()-start)))
        for attempt in range(3):
            try:
                p=open_member(browser)
                actual=elapsed(p)
                break
            except Exception:
                if attempt==2: raise
                time.sleep(10)
        measured=time.monotonic()-start
        log('server seconds',actual,'wall seconds',round(measured,1))
        assert abs(actual-measured)<12
        if checkpoint<1500:
            p.context.close()
    tap(p,'結束並回報')
    assert elapsed(p)>=1500
    tap(p,'確認達標')
    expect(p.locator('main')).to_contain_text('晨鐘碎片')
    p.reload()
    expect(p.locator('main')).to_contain_text('晨鐘碎片',timeout=18000)
    tap(p,'登出')
    log('PASS real 25 min, server persistence, first clear, reload')
    browser.close()
