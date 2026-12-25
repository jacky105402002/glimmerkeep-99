"""Receipt-driven combat. Only the temporary Docker stack may use the time fixture."""
import os
import re
import secrets
import subprocess
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

base = os.environ['FRONTEND_BASE_URL']
project = os.environ['COMPOSE_PROJECT_NAME']
url = urlsplit(base)
if (url.scheme != 'http' or url.hostname != '127.0.0.1' or url.port in (None, 3099)
        or not re.fullmatch('gk99-test-[a-f0-9]{16}', project)):
    raise RuntimeError('Use scripts/verify-local.py with the disposable database')
expect.set_options(timeout=10000)


def exercise(browser, width):
    reduced = width == 430
    ctx = browser.new_context(viewport={'width': width, 'height': 844}, has_touch=width < 800,
                              reduced_motion='reduce' if reduced else 'no-preference', timezone_id='Asia/Taipei')
    page = ctx.new_page()
    page.set_default_timeout(10000)
    account = 'lamp_'+secrets.token_hex(6)
    password = secrets.token_urlsafe(22)
    traffic, errors = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda req: traffic.append(req) if '/api/' in req.url else None)
    page.add_init_script("""window.plays = [];
      for (const type of ['animationstart','animationend'])
        document.addEventListener(type,e=>{if(e.animationName.startsWith('battle-'))
          window.plays.push([e.animationName,type,e.elapsedTime])},true)""")
    page.goto(base+'/#member')
    main = page.locator('main')
    fx = page.locator('.battle-fx')
    toggle = page.locator('.battle-toggle')

    def click(label):
        button = page.get_by_role('button', name=label, exact=True)
        button.tap() if width < 800 else button.click()
        expect(main).to_have_attribute('aria-busy','false')

    def check(label):
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), label
        assert main.locator('button:visible').evaluate_all(
            'els=>els.every(e=>e.getBoundingClientRect().height>=44)'), label
        if os.getenv('GK99_CAPTURE'):
            dest = Path(os.environ['GK99_CAPTURE'])
            dest.mkdir(parents=True, exist_ok=True)
            page.locator('.port').screenshot(path=dest/f'{width}-{label}.png')

    def fixture(values, phase):
        # Account is random hex and cannot refer to an existing player.
        sql = f"""UPDATE focus_days f SET {values} FROM journeys j JOIN players p ON j.player_id=p.id
          WHERE f.journey_id=j.id AND p.handle='{account}' AND f.phase='{phase}'
          AND f.local_day=(now() AT TIME ZONE j.time_zone)::date RETURNING f.id;"""
        result = subprocess.run(['docker','exec','-i',project+'-db-1','psql','-X','-v','ON_ERROR_STOP=1',
                                 '-U','gk99','-d','gk99_local','-Atq'], input=sql,
                                text=True, capture_output=True, check=True)
        assert len(result.stdout.strip())==36

    def confirm(seconds):
        click('開始專注')
        click('結束並回報')
        fixture('elapsed_ms='+str(seconds*1000),'confirm')
        page.reload()
        expect(main).to_contain_text('確認今天的專注')
        expect(fx).to_have_count(0)

    def idle():
        expect(main).to_have_attribute('aria-busy','false')
        expect(page.locator('.battle-fx,.reward-sequence')).to_have_count(0)
        assert not page.evaluate("document.getAnimations().some(a=>a.playState==='running')")

    def event_ids():
        return [r.post_data_json['event_id'] for r in traffic if r.url.endswith('/events')]

    def play_count():
        return page.evaluate("plays.filter(([k,t])=>k==='battle-duration' && t==='animationstart').length")

    click('建立測試帳號')
    for name,value in [('handle',account),('password',password),('again',password)]:
        page.fill('[name='+name+']',value)
    click('註冊並登入')
    page.fill('[name=goal]','每天讀一段故事' if width != 320 else '每天讀一段故事'*10)
    click('建立會員旅程')

    if width in (390,320):
        confirm(1499)
        click('確認部分完成（−4 HP）')
        expect(main).to_have_attribute('data-battle','partial')
        expect(main).to_contain_text('24 → 20 HP')
        expect(main.locator('.battle-cut')).to_have_count(0)
        expect(main.locator('.battle-stats')).not_to_contain_text('攻擊')
        expect(main.locator('.port-dots .lit')).to_have_count(0)
        idle()
        check('partial')
        fixture('local_day=local_day-1','report')
        page.reload()
        expect(main.locator('.first-lamp')).to_be_visible()

    confirm(1500)
    if width == 1280:
        # Two browser tabs share a session. A stale confirmation must only reload.
        other = ctx.new_page()
        other.goto(base+'/#member')
        expect(other.get_by_role('button',name='確認達標')).to_be_visible()
        def delayed(route):
            response = route.fetch()
            assert response.ok
            expect(main).to_contain_text('正在保存這次專注')
            expect(main.locator('.daily-report,.battle-fx')).to_have_count(0)
            page.evaluate("window.dispatchEvent(new Event('pagehide'))")
            route.fulfill(response=response)
        page.route('**/events', delayed, times=1)
        click('保留為未確認（不扣血）')
        expect(main).to_contain_text('今天先留白')
        assert play_count()==0
        click('重播戰況')
        expect(main).to_have_attribute('data-battle','unknown')
        expect(main).to_contain_text('24 → 24 HP')
        expect(main.locator('.battle-cut')).to_have_count(0)
        expect(main.locator('.port-dots .lit')).to_have_count(0)
        other.get_by_role('button',name='確認達標').click()
        expect(other.locator('main')).to_contain_text('另一個畫面已更新進度')
        expect(other.locator('.battle-fx')).to_have_count(0)
        expect(other.locator('main')).to_contain_text('今天先留白')
        other.close()
        idle()
        check('unknown')
        assert not errors, errors
        ctx.close()
        print('PASS desktop unknown at target and stale second tab')
        return

    if width == 390:
        def lost(route):
            result = route.fetch()
            assert result.ok and result.json()['receipt']['award']=='晨鐘碎片'
            route.abort()
        page.route('**/events',lost,times=1)
        before = len(event_ids())
        page.locator('.sail').evaluate('b=>{b.click();b.click()}')
        expect(main.get_by_role('alert')).to_contain_text('還沒確認是否保存')
        assert len(event_ids())==before+1
        expect(fx).to_have_count(0)
        expect(main.locator('.port-dots .lit')).to_have_count(0)
    click('確認達標')
    expect(main).to_contain_text('第一盞燈亮了')
    expect(main).to_contain_text('已收藏　晨鐘碎片')
    expect(main.locator('.port-dots .lit')).to_have_count(1)
    expect(main).to_contain_text('主卡封印 1 / 1')
    if width == 390:
        assert event_ids()[-2]==event_ids()[-1]
    if reduced:
        idle()
        expect(toggle).to_have_count(0)
        assert play_count()==0
        check('reduced')
    else:
        expect(main).to_have_attribute('data-battle','clear')
        expect(main).to_contain_text('20 → 24 HP')
        expect(main).to_contain_text('你回來了')
        expect(main.locator('.battle-guardian')).to_contain_text('晚鐘守衛')
        idle()
        assert page.evaluate("plays.some(([k,t])=>k==='battle-duration' && t==='animationend')")
        assert play_count()==1
        starts = page.evaluate("plays.filter(p=>p[1]==='animationstart').map(p=>p[0])")
        assert all(k in starts for k in ('battle-strike','battle-unlock','battle-ignite','battle-lamp'))
        assert starts.count('battle-ignite')==2
        check('clear')
        previous = len(traffic)
        toggle.focus()
        toggle.press('Enter')
        expect(toggle).to_have_text('略過演出')
        toggle.press('Space')
        expect(toggle).to_be_focused()
        idle()
        if width == 390:
            # Freeze each frame with the browser animation API, never change gameplay time.
            for ms, label in [(210,'strike'),(550,'seal'),(1030,'light')]:
                toggle.evaluate("""(button,time)=>{button.blur(); button.click(); return new Promise(resolve=>
                  requestAnimationFrame(()=>{for(const a of document.getAnimations()){
                    a.pause(); a.currentTime=time;
                  } resolve()}))}""",ms)
                expect(fx).to_have_count(1)
                check(label)
                click('略過演出')
        click('重播戰況')
        page.emulate_media(reduced_motion='reduce')
        expect(toggle).to_have_count(0)
        idle()
        page.emulate_media(reduced_motion='no-preference')
        expect(toggle).to_be_visible()
        idle()
        assert len(traffic)==previous, 'playback must not access the API'
        click('重播戰況')
        page.evaluate("window.dispatchEvent(new Event('pagehide'))")
        idle()
        click('重播戰況')
        click('神器卡冊')
        click('回到今天')
        idle()
        expect(main).to_contain_text('第一盞燈亮了')

    page.reload()
    expect(main).to_contain_text('已收藏　晨鐘碎片')
    idle()
    assert play_count()==0
    journey = ctx.request.get(base+'/api/v1/me').json()['journey']['id']
    root = base+'/api/v1/journeys/'+journey
    result = ctx.request.get(root+'/chapter').json()
    assert len(result['clears'])==1 and result['successes']==1
    assert ctx.request.get(root+'/today').json()['revision']==3
    if width == 390:
        # Read-only presentation checks. Older receipts have no attack or combo.
        def legacy(route):
            response = route.fetch()
            old = response.json()
            del old['receipt']['attack'], old['receipt']['combo']
            route.fulfill(response=response, json=old)
        page.route('**/today',legacy,times=1)
        page.reload()
        expect(main).to_contain_text('已收藏　晨鐘碎片')
        expect(main.locator('.battle-stats')).not_to_contain_text('攻擊')
        expect(toggle).to_have_count(0)
        idle()
        page.route('**/relic0.webp',lambda route:route.abort())
        page.reload()
        expect(main).to_contain_text('第一盞燈亮了')
        expect(main.locator('.battle-stats')).to_contain_text('攻擊 10 點')
        expect(toggle).to_have_count(0)
        idle()
    assert not errors, errors
    ctx.close()
    print('PASS',browser.browser_type.name,width,'settlement, animation policy, reload, unique reward')


with sync_playwright() as pw:
    for engine,widths in [(pw.chromium,[390,1280]),(pw.webkit,[320,430])]:
        browser=engine.launch(**({'executable_path':os.environ['CHROMIUM_PATH']} if engine==pw.chromium else {}))
        try:
            for width in widths:
                exercise(browser,width)
        finally:
            browser.close()
