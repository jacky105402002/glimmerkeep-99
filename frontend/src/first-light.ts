import * as React from 'react';
import { change, clock, elapsed, fresh, methods, reports, restore, rule, submission, submit, target } from './journey.js';
import type { Action, Journey, Submission } from './journey.js';

const h = React.createElement;
const key = 'trial';
type Update = (previous: Journey) => Journey;

// Read, check the caller's revision, and write in one IndexedDB transaction.
// Never replace a malformed save with a new game.
function transact(expected?: Journey, update?: Update): Promise<Journey> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('glimmerkeep-first-light', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('progress');
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('BLOCKED'));
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction('progress', 'readwrite');
      const store = tx.objectStore('progress');
      const read = store.get(key);
      let result: Journey;
      let failure: unknown;
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(failure || tx.error);
      db.close();
      read.onsuccess = () => {
        try {
          const current = read.result === undefined ? fresh(crypto.randomUUID()) : restore(read.result);
          if (expected && (expected.id !== current.id || expected.revision !== current.revision)) {
            throw new Error('CONFLICT');
          }
          result = update ? update(current) : current;
          if (update || read.result === undefined) store.put(restore(result), key);
        } catch (e) {
          failure = e;
          tx.abort();
        }
      };
    };
  });
}

function art(name: string, alt: string, caption: string, title: string) {
  return h('div', { className: 'nl-art' },
    h('img', { src: './first-light/' + name + '.webp', alt }),
    h('div', null, h('small', null, caption), h('h1', null, title)));
}

function metrics(rows: [string, string][]) {
  return h('dl', { className: 'nl-metrics' }, rows.map(([label, value]) =>
    h('div', { key: label }, h('dt', null, label), h('dd', null, value))));
}

const results = { partial: '部分完成', unknown: '未確認', success: '主卡達標' };
type Page = 'game' | 'relic' | 'harbor' | 'restart';
export function FirstLight() {
  const [j, setJourney] = React.useState<Journey>();
  const [page, setPage] = React.useState<Page>('game');
  const [error, setError] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [now, setNow] = React.useState(Date.now);
  const [effect, setEffect] = React.useState('');
  const [floor, setFloor] = React.useState({ guardian: '晚鐘守衛', prompt: '總想等準備好了再開始？今天，先翻開第一頁。' });
  const lock = React.useRef(false);
  const main = React.useRef<HTMLElement>(null);

  async function commit(update?: Update, animate = false) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      const next = await transact(update ? j : undefined, update);
      setNow(Date.now());
      setJourney(next);
      setEffect(animate ? reports(next).at(-1)!.effect_id : '');
      setPage('game');
      setError('');
    } catch (e) {
      setError(e instanceof Error && e.message === 'CONFLICT'
        ? '另一個分頁已更新進度。請先讀取最新紀錄，這次操作沒有寫入。'
        : '無法讀寫本機存檔。請確認瀏覽器允許儲存，再重新讀取。原有資料未被覆蓋。');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  React.useEffect(() => { void commit(); }, []);
  React.useEffect(() => {
    const controller = new AbortController();
    fetch('./api/v1/trial/first-light', { signal: controller.signal })
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data?.rule_id === rule && typeof data.guardian === 'string' && typeof data.prompt === 'string') {
          setFloor({ guardian: data.guardian, prompt: data.prompt });
        }
      })
      .catch(() => { /* Static preview and offline play retain the bundled copy. */ });
    return () => controller.abort();
  }, []);
  React.useEffect(() => {
    if (j?.startedAt == null) return;
    const timer = window.setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(timer);
  }, [j?.startedAt]);
  React.useLayoutEffect(() => {
    main.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [page, j?.phase, error]);
  const history = React.useMemo(() => j ? reports(j) : [], [j]);
  const last = history.at(-1);
  const hp = last?.hp ?? 24;
  const day = history.length + (j?.phase === 'report' ? 0 : 1);

  function button(label: string, onClick: () => void, style = 'primary') {
    return h('button', { type: 'button', className: style, disabled: busy, onClick }, label);
  }
  const act = (action: Action) => () => {
    const time = Date.now();
    void commit(state => change(state, action, time));
  };
  const send = (kind: Submission['kind']) => () => {
    const event = submission(j!, kind, crypto.randomUUID(), Date.now());
    void commit(state => submit(state, event).journey, true);
  };
  const open = (view: Page) => () => { setEffect(''); setPage(view); };
  const note = (text: string) => h('p', { className: 'nl-note' }, text);
  const panel = (...items: React.ReactNode[]) => h('section', { className: 'nl-panel' }, ...items);
  const foot = (...items: React.ReactNode[]) => h('div', { className: 'nl-actions' }, ...items);

  function screen(state: Journey) {
    const seconds = Math.floor(elapsed(state, now) / 1000);
    const duration = clock(seconds);
    const running = state.startedAt !== null;
    if (page === 'restart') return panel(h('h1', null, '重新試玩第一關？'),
      note('這會清除這次試玩的日報和晨鐘碎片。舊版的旅程與獨立 DEMO 不受影響。'),
      foot(button('保留這次旅程', open('game')),
        button('清除本次試玩並重來', () => void commit(() => fresh(crypto.randomUUID())), 'secondary')));
    if (page === 'relic' && last?.award) return h(React.Fragment, null,
      art('relic0', '晨鐘碎片', '首通神器　／　01', last.award),
      panel(h('h2', null, '收藏攻擊加成 ＋1%'), note('已收入卡冊。加成會在計算傷害時取整，重看不會重複領取。'),
        metrics([['取得日', '第 ' + day + ' 天'], ['首通行動', '學習 ' + clock(last.seconds)]])),
      foot(button('聽見第一聲鐘', open('harbor')), button('回到日結', open('game'), 'secondary')));
    if (page === 'harbor' && last?.award) return h(React.Fragment, null,
      art('harbor', '夜港與亮起的燈火', '九燈初航　／　港城故事', '第一聲鐘'),
      panel(h('h2', null, '「我等過很多想準備好才來的人。」'),
        note('守衛把鐘繩交給你。鐘聲響起，港口有了一個新的早晨。'),
        h('div', { className: 'nl-lights', 'aria-label': '第一章已點亮一盞燈' },
          Array.from({ length: 9 }, (_, i) => h('i', { key: i }))),
        note('第一盞燈已亮。這次試玩到此為止，下一關是霧港商人。')),
      foot(button('重看日結', open('game')), button('重新試玩', open('restart'), 'secondary')));

    switch (state.phase) {
      case 'home':
        return h(React.Fragment, null,
          art('warden', '提燈的晚鐘守衛', '第 1 層　／　建立習慣', floor.guardian),
          h('div', { className: 'nl-stat' }, h('span', null, '守衛　10 / 10 HP'), h('span', null, '◇　封印 0 / 1')),
          panel(h('small', null, '第 ' + day + ' 天　·　主卡'),
            h('h2', null, '學習 25 分鐘'),
            note(last?.result === 'partial'
              ? '上次讀了 ' + clock(last.seconds) + '。今天重新開始，達標就能反制。'
              : floor.prompt),
            h('div', { className: 'nl-plan' }, methods[state.method], button('換個方法', act('method'), 'text-button'))),
          foot(button(last?.result === 'partial' ? '接續挑戰' : '開始專注', act('start'))));
      case 'timer':
      case 'confirm': {
        const confirm = state.phase === 'confirm';
        const ready = seconds >= target;
        return h(React.Fragment, null,
          art('desk', '燈下的書桌', '第 ' + day + ' 天　／　' + methods[state.method],
            confirm ? '確認這次回報' : '學習 25 分鐘'),
          panel(h('div', { className: 'nl-clock', role: 'timer' }, duration),
            h('progress', { max: target, value: Math.min(seconds, target), 'aria-label': '今日專注進度' }),
            note(ready ? '已達標，確認回報後點亮封印。' : confirm ? '未滿 25 分鐘，回報後記為部分完成。'
              : running ? '計時中，切換分頁會繼續累積。' : '已暫停，還差 ' + clock(target - seconds) + '。')),
          confirm ? foot(button(ready ? '確認達標' : '確認部分完成', send('report')),
            button('回到計時', act('back'), 'secondary'),
            button('今天保留為未確認', send('unknown'), 'text-button'))
          : foot(button(running ? '暫停' : '繼續計時', act(running ? 'pause' : 'start')),
            button('結束並回報', act('finish'), 'secondary'),
            seconds < target - 1 && button('試玩快轉至 24:59', act('skipTime'), 'text-button')));
      }
      case 'report': {
        const r = last!;
        const title = r.award ? '第一層通關' : r.result === 'partial' ? '記下這次努力' : '今天先留白';
        return h(React.Fragment, null,
          art(r.award ? 'warden' : 'desk', '', '第 ' + day + ' 天　／　' +
            (r.returning ? '回歸反制 · ' : '') + results[r.result], title),
          panel(metrics([['有效時間', clock(r.seconds)], ['晚鐘守衛', '10 → ' + r.enemy + ' HP'],
            ['本層封印', r.seals + ' / 1'], ['你的生命', r.before + ' → ' + r.hp + ' HP']]),
            note(r.award ? '鐘聲響起，生命回滿。晨鐘碎片已收藏。' :
              r.result === 'partial' ? '下一個排程日再回來，達標就能反制。' : '這一天保留為未知，沒有攻防。')),
          r.award ? foot(button('查看晨鐘碎片', open('relic')), button('前往港城', open('harbor'), 'secondary'))
            : foot(button('模擬下一個排程日', act('advance'))));
      }
    }
  }

  return h('main', { className: 'nl', ref: main, tabIndex: -1, 'data-screen': 'nine', 'aria-busy': busy },
    h('header', null, h('a', { href: '#welcome' }, '‹　九燈初航'),
      j && !error && h('span', { 'aria-label': '生命 ' + hp + ' / 24' }, '♡　' + hp + ' / 24')),
    error ? panel(h('h1', null, '暫時無法繼續'), h('p', { role: 'alert' }, error),
      button('讀取最新紀錄', () => void commit())) :
      !j ? h('p', { role: 'status' }, '正在讀取本機紀錄…') :
      h('div', { className: effect ? (last?.award ? 'nl-clear' : 'nl-daily') : '' }, screen(j)),
    !error && history.length > 0 && h('details', null, h('summary', null, '旅程紀錄　·　' + history.length + ' 天'),
      metrics(history.map(r => ['第 ' + r.day + ' 天', clock(r.seconds) + '　' + results[r.result]]))),
    h('footer', null, '第一關試玩　·　模擬排程　·　僅存於此瀏覽器'));
}
