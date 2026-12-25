import { FirstLight } from './first-light.js';
import { Member } from './member.js';
import * as React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';

type IconPaths = Record<string, string>;
type View = {
  route: string;
  title: string;
  section: string;
  scenario: string;
  content: string;
  seconds: number;
  timer: { running: boolean; display: string } | null;
  icons: IconPaths;
};

document.documentElement.dataset.react = React.version;
const h = React.createElement;
const destinations = [
  ['today', 'sun', '今天'], ['tower', 'tower', '燈塔'],
  ['album', 'cards', '卡冊'], ['review', 'review', '回顧']
] as const;

function Icon({ name, paths }: { name: string; paths: IconPaths }) {
  return h('svg', { className: 'icon', viewBox: '0 0 24 24', 'aria-hidden': true },
    h('path', { d: paths[name] }));
}

function Header({ paths }: { paths: IconPaths }) {
  return h('header', { className: 'app-top' },
    h('a', { className: 'app-brand', href: '#today' }, h(Icon, { name: 'light', paths }), '99 微光成塔'),
    h('a', { className: 'voyage-link', href: '#nine' }, '九燈初航'),
    h('a', { className: 'icon-button', href: '#settings', 'aria-label': '開啟偏好設定' },
      h(Icon, { name: 'settings', paths })));
}

function Navigation({ view }: { view: View }) {
  return h('nav', { className: 'bottom-nav', 'aria-label': '主要導覽' },
    destinations.map(([id, name, label]) => h('a', {
      href: '#' + id, key: id, className: view.section === id ? 'active' : '',
      'aria-current': view.route === id ? 'page' : view.section === id ? 'location' : undefined
    }, h(Icon, { name, paths: view.icons }), label)));
}

function FocusTimer({ view }: { view: View }) {
  const timer = view.timer!;
  const icon = (name: string) => h(Icon, { name, paths: view.icons });
  return h(React.Fragment, null,
    h('a', { className: 'back', href: '#today' }, icon('back'), '今天'),
    h('p', { className: 'kicker' }, '今日主卡 / 持續時間'),
    h('h1', null, '學習 25 分鐘'),
    h('p', { className: 'lead' }, '先把眼前這一小段做完。有效區段會累積，暫停的時間不計入。'),
    view.scenario === 'returning' && h('div', { className: 'notice' }, '上次做了 18 分鐘。今天成功接回，會觸發一次回歸反制。'),
    h('div', { className: 'timer' },
      h('small', { role: 'status' }, timer.running ? '正在累積' : '已暫停 · 隨時接著做'),
      h('div', { className: 'digits', role: 'timer', 'aria-label': '本場有效時間' }, timer.display),
      h('small', null, '目標 25:00')),
    h('div', { className: 'center' }, h('span', { className: 'pill dim' }, '同一場次 · 暫停不丟進度')),
    h('div', { className: 'actions' },
      h('button', { className: 'primary', type: 'button', 'data-action': 'timer-toggle' },
        icon(timer.running ? 'pause' : 'play'), timer.running ? '暫停' : '繼續計時'),
      h('a', { className: 'secondary', href: '#result' }, '結束並回報')),
    h('dl', { className: 'detail-list' },
      h('div', null, h('dt', null, '本場有效時間'), h('dd', null, timer.display)),
      h('div', null, h('dt', null, '延長計時'), h('dd', null, '保留分鐘，不增加攻擊次數'))),
    h('p', { className: 'footnote' }, '若需要中斷，先暫停並保留做到哪裡。延長仍屬於同一場次。'));
}

function Welcome({ view }: { view: View }) {
  const arrow = h(Icon, { name: 'arrow', paths: view.icons });
  return h('div', { className: 'landfall' },
    h('div', { className: 'welcome-hero' },
      h('img', { src: './first-light/harbor.webp', alt: '港城入夜，燈塔照亮回港的航道' }),
      h('span', { className: 'app-brand' }, h(Icon, { name: 'light', paths: view.icons }), '99 微光成塔'),
      h('div', { className: 'landfall-title' },
        h('span', null, '第一章　／　九燈初航'),
        h('h1', null, '把你的人生目標，', h('br'), '變成一場可以破關的冒險。'))),
    h('p', { className: 'landfall-intro' }, '每天留 25 分鐘給想學的事。完成第一次專注，回報達標，點亮港城的第一盞燈。'),
    h('a', { className: 'primary', href: '#member', 'aria-describedby': 'member-save' }, '會員旅程 · 登入或註冊', arrow),
    h('p', { id: 'member-save' }, '用帳號保存進度，換裝置也能繼續。'),
    h('a', { className: 'voyage-invite', href: '#nine', 'aria-describedby': 'trial-save' },
      h('small', null, '挑戰晚鐘守衛'),
      h('strong', null, '免登入試玩第一關', arrow),
      h('span', { id: 'trial-save' }, '可快轉，僅存於此瀏覽器。', h('br'), '進度不會轉入會員旅程。')),
    h('details', { className: 'other-voyages' },
      h('summary', null, '其他體驗'),
      h('a', { href: '#goal' }, '建立我的旅程（本機體驗）', arrow),
      h('a', { href: '#today' }, '看看今天的樣子（畫面預覽）', arrow),
      h('a', { href: '#settings' }, '本機體驗偏好設定', arrow)));
}

function ReportForm({ view }: { view: View }) {
  const choices = [
    ['record', '依實際時間回報', '達標：主攻擊＋1 封印，回復 2 HP。部分完成：本場受 4 傷。'],
    ['notdone', '這次明確沒有執行', '本場受 8 傷；不代替你推測。']
  ];
  return h(React.Fragment, null,
    h('a', { className: 'back', href: '#timer' }, h(Icon, { name: 'back', paths: view.icons }), '計時'),
    h('p', { className: 'kicker' }, '這次做到哪裡？'), h('h1', null, '如實記下，就很好。'),
    h('p', { className: 'lead' }, '每次紀錄都會留下。今天的狀態，不會抹去已經走過的路。'),
    h('form', { 'data-form': 'result', noValidate: true },
      h('label', { className: 'form-field' }, '本場有效時間（分鐘）',
        h('input', { name: 'minutes', type: 'number', min: 0, step: 'any', defaultValue: (view.seconds / 60).toFixed(2) }),
        h('small', null, '25:00 達標；24:59 仍是部分完成。')),
      choices.map(([value, label, hint]) => h('label', { key: value, className: 'choice' },
        h('input', { type: 'radio', name: 'result', value, defaultChecked: value === 'record' }),
        h('span', null, label, h('small', null, hint)))),
      h('label', { className: 'form-field' }, '想留一句原因嗎？（選填）',
        h('textarea', { name: 'reason' }), h('small', null, '不用替失手辯解，只為下次更理解自己。')),
      h('p', { className: 'form-error', role: 'alert', hidden: true }),
      h('button', { type: 'submit', className: 'primary' }, '確認本次回報', h(Icon, { name: 'arrow', paths: view.icons })),
      h('a', { className: 'text-button', href: '#today' }, '先保留為待確認')));
}

function Screen({ view }: { view: View }) {
  if (view.timer) return h(FocusTimer, { view });
  if (view.scenario === 'default') {
    if (view.route === 'welcome') return h(Welcome, { view });
    if (view.route === 'result') return h(ReportForm, { view });
  }
  // The approved templates escape form data and share the atlas's local event handlers.
  return h('div', { dangerouslySetInnerHTML: { __html: view.content } });
}

function App({ view }: { view: View }) {
  const main = React.useRef<HTMLElement>(null);
  React.useLayoutEffect(() => {
    if (main.current) main.current.focus({ preventScroll: true });
  }, [view.route]);
  const submitting = view.scenario === 'submitting';
  return h(React.Fragment, null,
    view.route !== 'welcome' && h(Header, { paths: view.icons }),
    view.scenario === 'offline' && h('div', { className: 'offline-banner', role: 'status' }, '離線模式 · 此次回報保存在本機'),
    h('main', { ref: main, id: 'screen-content', className: 'app-body', 'data-screen': view.route, 'data-state': view.scenario, tabIndex: -1, 'aria-label': view.title },
      submitting && h('div', { className: 'submit-curtain', role: 'status' }, '正在送出這次回報…',
        h('button', { className: 'inline-button', 'data-action': 'normal' }, '返回')),
      h('div', { inert: submitting },
        h(Screen, { key: view.route, view }))),
    view.route !== 'welcome' && h(Navigation, { view }),
    h('div', { id: 'toast', className: 'toast', role: 'status', 'aria-live': 'polite' }));
}

const root = createRoot(document.getElementById('root')!);
Object.assign(window, {
  GlimmerkeepClient: { draw: (view: View) => {
    const nine = location.hash === '#nine';
    const member = location.hash === '#member';
    if (member) document.title = '會員旅程 · 九燈初航';
    if (nine) document.title = '九燈初航 · 晚鐘守衛';
    flushSync(() => root.render(member ? h(Member) : nine ? h(FirstLight) : h(App, { view })));
  } }
});
const screensModule = './shared-screens.js';
await import(screensModule);
