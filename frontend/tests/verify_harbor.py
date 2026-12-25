"""Member harbor, simulated interruptions and a real local API in a disposable Compose project."""
import os
import secrets
import time
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

base = os.environ['FRONTEND_BASE_URL']
url = urlsplit(base)
if (url.hostname != '127.0.0.1' or url.scheme != 'http' or url.port in (3099, None)
        or not os.environ.get('COMPOSE_PROJECT_NAME','').startswith('gk99-test-')):
    raise RuntimeError('Use scripts/verify-local.py with its temporary database')
expect.set_options(timeout=10000)


def exercise(browser, width, height):
    ctx = browser.new_context(viewport=dict(width=width, height=height), has_touch=True,
                              timezone_id='Asia/Taipei', reduced_motion='reduce')
    p = ctx.new_page()
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.set_default_timeout(12000)
    p.goto(base+'/#member')
    main = p.locator('main')
    def idle():
        expect(main).to_have_attribute('aria-busy','false')
    def tap(label):
        p.get_by_role('button', name=label, exact=True).tap()
        idle()
    def check(label):
        idle()
        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'), label
        assert p.locator('button:visible').evaluate_all('els=>els.every(e=>e.getBoundingClientRect().height>=43)'), label
        assert not p.locator('.port-picker,.port-switch').count()
        p.locator('img').evaluate_all('els=>Promise.all(els.map(e=>e.decode()))')
        if os.getenv('GK99_CAPTURE'):
            root=Path(os.environ['GK99_CAPTURE'])
            root.mkdir(parents=True,exist_ok=True)
            p.locator('.port').screenshot(path=root/f'{width}-{label}.png', animations='disabled')
    tap('建立測試帳號')
    password=secrets.token_urlsafe(22)
    for key, value in [('handle','port_'+secrets.token_hex(5)),('password',password),('again',password)]:
        p.fill('[name='+key+']',value)
    tap('註冊並登入')
    p.fill('[name=goal]','每天讀一段故事')
    tap('建立會員旅程')
    expect(main.locator('.port-dots .lit')).to_have_count(0)
    expect(main.locator('.port-city')).to_have_attribute('data-lights','0')
    expect(main.locator('.port-lamp')).to_have_count(0)
    check('ready')
    box = p.locator('.sail').bounding_box()
    assert box['y']+box['height']<=height, box
    tap('修改目標')
    goal=('LearningPythonWithoutSpaces'*4)[:80]
    p.fill('[name=edited_goal]',goal+'X')
    expect(p.locator('[name=edited_goal]')).to_have_value(goal)
    tap('儲存目標')
    expect(p.locator('.my-goal')).to_have_text(goal)
    p.locator('.port-expand').tap()
    expect(p.locator('.port-expand')).to_have_attribute('aria-expanded','true')
    check('long')
    p.locator('.port-expand').tap()
    tap('修改目標')
    p.fill('[name=edited_goal]','每天讀一段故事')
    tap('儲存目標')
    p.route('**/events',lambda route:route.abort(),times=1)
    tap('開始專注')
    expect(main.get_by_role('alert')).to_be_visible()
    expect(main.get_by_role('timer')).to_have_count(0)
    tap('重新讀取')
    tap('開始專注')
    expect(p.get_by_role('timer')).not_to_have_text('00:00')
    assert p.locator('.port-city').evaluate('e=>!e.getAnimations({subtree:true}).length')
    before = p.get_by_role('timer').inner_text()
    p.close()
    time.sleep(2.1)
    p = ctx.new_page()
    p.set_default_timeout(12000)
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.goto(base+'/#member')
    main = p.locator('main')
    expect(p.get_by_role('timer')).to_be_visible()
    assert p.get_by_role('timer').inner_text()>before
    tap('燈塔')
    expect(main).to_contain_text('專注仍在計時')
    tap('回到今天')
    expect(main.get_by_role('timer')).to_be_visible()
    tap('暫停')
    paused=main.get_by_role('timer').inner_text()
    check('paused')
    p.reload()
    expect(main.get_by_role('timer')).to_have_text(paused)
    tap('結束並回報')
    expect(main).to_contain_text('確認今天的專注')
    tap('返回繼續挑戰')
    expect(main.get_by_role('timer')).to_have_text(paused)
    tap('結束並回報')
    tap('保留為未確認（不扣血）')
    expect(main).to_contain_text('今天先留白')
    expect(main).to_contain_text('24 → 24 HP')
    expect(main.locator('.port-dots .lit')).to_have_count(0)
    expect(main.locator('.sail')).to_have_count(0)
    check('unknown')
    p.route('**/today',lambda route:route.abort(),times=1)
    p.reload()
    expect(main.get_by_role('alert')).to_be_visible()
    expect(main.locator('.port-city')).to_have_count(0)
    tap('重新讀取')
    expect(main).to_contain_text('今天先留白')
    tap('登出')
    expect(main.locator('.port')).to_have_count(0)
    assert not errors,errors
    ctx.close()
    print('PASS',browser.browser_type.name,width,'ready, goal, outage, retry, timer after closed tab, tower, reload, unknown, logout')


with sync_playwright() as pw:
    for engine,w,h in [(pw.chromium,390,844),(pw.webkit,320,640)]:
        browser=engine.launch(**({'executable_path':os.environ['CHROMIUM_PATH']} if engine==pw.chromium else {}))
        try:
            exercise(browser,w,h)
        finally:
            browser.close()
