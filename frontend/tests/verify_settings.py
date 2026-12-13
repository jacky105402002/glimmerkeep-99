"""Touch regression on isolated test accounts. No saved credentials or recovery-code screenshots."""
import base64
import os
import secrets
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

base = os.environ.get('FRONTEND_BASE_URL','http://127.0.0.1:3099').rstrip('/')
preview = os.environ.pop('GK99_CHECK_PASSWORD','')
if base != ('https://gk99-web-gk99-staging.up.railway.app' if preview else 'http://127.0.0.1:3099'):
    raise ValueError('Unexpected test origin')
auth = {'http_credentials':{'username':'tester','password':preview,'origin':base}} if preview else {}
captures = os.environ.get('GK99_CAPTURE') if not preview else None
expect.set_options(timeout=15000)

def webkit_preview(route):
    # Windows WebKit does not answer the HTTP Basic challenge in this profile.
    # Authenticate only the fixed HTTPS staging origin. Keep browser cookie handling.
    if not route.request.url.startswith(base+'/'):
        return route.abort()
    token = base64.b64encode(('tester:'+preview).encode()).decode('ascii')
    route.continue_(headers={**route.request.headers,'Authorization':'Basic '+token})

def tap(p, label):
    button = p.get_by_role('button',name=label,exact=True)
    p.evaluate("""() => {
      window.receivedTouch = false;
      window.addEventListener('touchstart', () => {window.receivedTouch = true}, {once:true});
    }""")
    button.tap()
    assert p.evaluate('window.receivedTouch'), 'touch event missing: '+label
    expect(p.locator('main')).to_have_attribute('aria-busy','false')

def check(p, step, capture=True):
    expect(p.locator('main')).to_have_attribute('aria-busy','false')
    assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"), step
    assert p.locator('button:visible').evaluate_all('els=>els.every(e=>e.getBoundingClientRect().height>=43)'), step
    if captures and capture:
        dest = Path(captures)
        dest.mkdir(exist_ok=True,parents=True)
        p.screenshot(path=dest/(step+'.png'),animations='disabled',full_page=True,scale='css')

def exercise(browser, descriptor, device, zone, width):
    errors=[]
    def new():
        settings={**descriptor, 'viewport':{'width':width,'height':812}, 'timezone_id':zone, **auth}
        settings.pop('default_browser_type',None)
        use_header = preview and browser.browser_type.name == 'webkit'
        if use_header:
            settings.pop('http_credentials')
        ctx=browser.new_context(**settings)
        if use_header:
            ctx.route('**/*', webkit_preview)
        page=ctx.new_page()
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_default_timeout(18000)
        page.goto(base+'/#member')
        expect(page.get_by_role('heading',name='登入你的旅程')).to_be_visible()
        return page

    def fill(p,key,value):
        p.fill('[name="'+key+'"]',value)

    def sign_in(p,pw):
        fill(p,'handle',handle)
        fill(p,'password',pw)
        tap(p,'登入')
        expect(p.locator('.my-goal')).to_be_visible()

    handle='touch_'+secrets.token_hex(5)
    first,second,third=[secrets.token_urlsafe(24) for _ in range(3)]
    p=new()
    check(p,device+'-login')
    tap(p,'建立測試帳號')
    expect(p.locator('main')).to_contain_text('台灣時間 UTC+8')
    check(p,device+'-register')
    fill(p,'handle',handle)
    fill(p,'password',first)
    fill(p,'again',first)
    tap(p,'註冊並登入')
    fill(p,'goal','讀完小說')
    tap(p,'建立會員旅程')
    expect(p.locator('.identity')).to_contain_text('台灣時間 UTC+8')
    check(p,device+'-ready')
    tap(p,'開始專注')
    expect(p.get_by_role('timer')).not_to_have_text('00:00')
    tap(p,'暫停')
    before=p.get_by_role('timer').inner_text()

    b=new()
    sign_in(b,first)
    tap(b,'修改目標')
    fill(b,'edited_goal','保留這段草稿')
    tap(p,'修改目標')
    fill(p,'edited_goal','每天學習語言')
    check(p,device+'-edit')
    tap(p,'儲存目標')
    expect(p.locator('.my-goal')).to_have_text('每天學習語言')
    tap(b,'儲存目標')
    expect(b.locator('.goal-conflict')).to_contain_text('每天學習語言')
    expect(b.locator('[name=edited_goal]')).to_have_value('保留這段草稿')
    check(b,device+'-conflict')
    tap(b,'保留最新目標')
    expect(b.locator('.my-goal')).to_have_text('每天學習語言')
    expect(b.get_by_role('timer')).to_have_text(before)
    print('PASS',device,width,zone,'touch / time zone / concurrent goal / paused timer',flush=True)

    tap(p,'帳號設定')
    check(p,device+'-settings')
    tap(p,'修改密碼')
    check(p,device+'-change')
    fill(p,'current_password',first)
    fill(p,'new_password',second)
    fill(p,'again',second)
    tap(p,'儲存新密碼')
    expect(p.locator('.member-notice')).to_contain_text('密碼已更新')
    b.reload()
    expect(b.get_by_role('heading',name='登入你的旅程')).to_be_visible()
    sign_in(p,second)
    tap(p,'帳號設定')
    tap(p,'建立復原碼')
    fill(p,'current_password',second)
    tap(p,'產生復原碼')
    code=p.locator('.recovery-code').inner_text()
    assert len(code.replace('-',''))==40
    check(p,device+'-single-code',False)
    tap(p,'已保存，返回旅程')
    assert p.locator('.recovery-code').count()==0
    stored=p.evaluate('Object.values(localStorage).concat(Object.values(sessionStorage)).join("")')
    assert not any(value in stored for value in (code,first,second))
    tap(b,'忘記密碼？')
    check(b,device+'-recover')
    fill(b,'handle',handle)
    fill(b,'code',code)
    fill(b,'new_password',third)
    fill(b,'again',third)
    tap(b,'重設並返回登入')
    expect(b.get_by_role('heading',name='登入你的旅程')).to_be_visible()
    p.reload()
    expect(p.get_by_role('heading',name='登入你的旅程')).to_be_visible()
    sign_in(b,third)
    expect(b.locator('.my-goal')).to_have_text('每天學習語言')
    expect(b.get_by_role('timer')).to_have_text(before)
    tap(b,'繼續計時')
    tap(b,'結束並回報')
    tap(b,'保留為未確認（不扣血）')
    expect(b.locator('main')).to_contain_text('24 → 24 HP')
    tap(b,'登出')
    assert not errors, 'unexpected page errors'
    p.context.close()
    b.context.close()
    print('PASS',device,'password / one-time recovery / session invalidation / goal and time retained',flush=True)

with sync_playwright() as pw:
    for engine,name,zone,width in [(pw.chromium,'Pixel 7','Etc/GMT-8',320),(pw.webkit,'iPhone 15','Asia/Taipei',393)]:
        if len(sys.argv)>1 and engine.name!=sys.argv[1]: continue
        options={'executable_path':os.environ['CHROMIUM_PATH']} if engine.name=='chromium' else {}
        browser=engine.launch(**options)
        try:
            exercise(browser,pw.devices[name],name,zone,width)
        finally:
            browser.close()
