window.__ModuleLoader__.load({
  id: 'dsh-close-restart',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const NS = 'close-restart';
    const DEFAULT_HOLD_MS = 1000;
    const MAX_HOLD_MS = 10000;
    const HOLD_STEP_MS = 100;
    const STORAGE_KEY = 'dsh.close-restart.hold-ms.v1';

    const zh = {
      dockLabel: 'Harness 重启与退出',
      restart: '重启 Harness', restartHint: '关闭并重新打开 Harness',
      quit: '退出 Harness', quitHint: '完全退出 Harness，不保留在系统托盘',
      working: '正在处理…', restarting: '正在重启…', quitting: '正在退出…',
      slow: '操作已发送，但应用没有退出。请稍后重试。',
      failed: '操作失败：',
      settingsNav: '重启与退出', settingsKicker: '按钮保护',
      settingsTitle: '重启与退出按钮',
      settingsSubtitle: '设置标题栏按钮需要悬停多久才允许执行。',
      holdTitle: '悬停启用时间',
      holdDesc: '达到设定时长后，按钮会显示功能说明并接受点击；时间未到时点击不会生效。',
      holdNote: '范围 0–10 秒，最小调整单位 0.1 秒；设为 0 秒时悬停立即启用。修改会立即生效，并保存在当前浏览器。',
      holdRangeLabel: '悬停启用时间（秒）', resetHold: '恢复默认 1.0 秒', unit: '秒',
    };
    const en = {
      dockLabel: 'Harness restart and exit',
      restart: 'Restart Harness', restartHint: 'Close and reopen Harness',
      quit: 'Exit Harness', quitHint: 'Fully exit Harness without leaving it in the tray',
      working: 'Working…', restarting: 'Restarting…', quitting: 'Exiting…',
      slow: 'The action was sent, but the app did not exit. Try again in a moment.',
      failed: 'The action failed: ',
      settingsNav: 'Restart & Exit', settingsKicker: 'Button guard',
      settingsTitle: 'Restart and exit buttons',
      settingsSubtitle: 'Choose how long a titlebar button must be hovered before it can act.',
      holdTitle: 'Hover-to-arm time',
      holdDesc: 'When the hover reaches this duration, the button shows its description and accepts a click. Earlier clicks do nothing.',
      holdNote: 'Range 0–10 s in 0.1 s steps; 0 s arms immediately on hover. Changes apply immediately and are saved in this browser.',
      holdRangeLabel: 'Hover-to-arm time in seconds', resetHold: 'Reset to 1.0 s', unit: 's',
    };

    const CSS = `
.ecr-root.ecr-root{position:fixed;inset:0;z-index:2147483000;pointer-events:none;font-family:var(--dsw-font-family,inherit)}
.ecr-dock{position:absolute;top:0;right:140px;display:flex;align-items:center;gap:2px;height:var(--dsh-windows-titlebar-height,40px);padding:0 4px;pointer-events:auto;-webkit-app-region:no-drag}
.ecr-btn{display:grid;width:30px;height:30px;padding:0;place-items:center;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary);cursor:default;-webkit-app-region:no-drag}
.ecr-btn:hover{background:color-mix(in srgb,var(--dsw-alias-label-primary) 8%,transparent);color:var(--dsw-alias-label-primary)}
.ecr-btn[data-kind="quit"]:hover{background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 12%,transparent);color:var(--dsw-alias-state-error-primary)}
.ecr-btn[data-armed="true"]{cursor:pointer;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 14%,transparent);color:var(--dsw-alias-brand-primary)}
.ecr-btn[data-kind="quit"][data-armed="true"]{background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 14%,transparent);color:var(--dsw-alias-state-error-primary)}
.ecr-btn[data-busy="true"]{opacity:.5;cursor:default}
.ecr-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}
.ecr-tip{position:absolute;top:calc(var(--dsh-windows-titlebar-height,40px) + 4px);right:140px;box-sizing:border-box;width:max-content;max-width:min(280px,calc(100vw - 176px));padding:8px 10px;border:.5px solid var(--dsw-alias-border-l2);border-radius:9px;background:var(--dsw-alias-bg-overlay);color:var(--dsw-alias-label-primary);box-shadow:0 10px 28px color-mix(in srgb,var(--dsw-alias-label-primary) 15%,transparent);pointer-events:none;-webkit-app-region:no-drag;animation:ecr-in .12s ease-out}
@keyframes ecr-in{from{opacity:0;transform:translateY(-3px)}to{opacity:1;transform:translateY(0)}}
@media (prefers-reduced-motion:reduce){.ecr-tip{animation:none}}
.ecr-tipTitle{display:block;font-size:12px;font-weight:600;line-height:1.4}
.ecr-tipBody{display:block;margin-top:2px;color:var(--dsw-alias-label-secondary);font-size:11px;line-height:1.5}
.ecr-tipBody.ecr-error{color:var(--dsw-alias-state-error-primary)}
html[data-fullscreen] .ecr-dock,html[data-fullscreen] .ecr-tip{right:12px}
.ecr-settings{box-sizing:border-box;width:100%;max-width:700px;margin:0 auto;padding:2px 2px 32px;color:var(--dsw-alias-label-primary);font-family:inherit;font-size:14px;line-height:1.5}
.ecr-settingsHero{padding:0 2px 20px;border-bottom:.5px solid var(--dsw-alias-border-l1)}
.ecr-settingsKicker{color:var(--dsw-alias-label-secondary);font-size:10px;font-weight:500;letter-spacing:.12em;line-height:1.4;text-transform:uppercase}
.ecr-settingsTitle{margin:9px 0 8px;color:var(--dsw-alias-label-primary);font-size:24px;font-weight:500;letter-spacing:-.015em;line-height:1.35}
.ecr-settingsSub{max-width:58ch;margin:0;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:1.7}
.ecr-card{margin-top:14px;padding:18px;border:.5px solid var(--dsw-alias-border-l1);border-radius:14px;background:var(--dsw-alias-bg-layer-1);box-shadow:0 8px 24px color-mix(in srgb,var(--dsw-alias-label-primary) 4%,transparent)}
.ecr-cardTitle{margin:0;color:var(--dsw-alias-label-primary);font-size:14px;font-weight:500;line-height:22px}
.ecr-cardDesc{max-width:50ch;margin:4px 0 0;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.6}
.ecr-holdRow{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:12px;margin-top:18px}
.ecr-holdValue{color:var(--dsw-alias-brand-primary);font-size:22px;font-weight:500;font-variant-numeric:tabular-nums;line-height:1.2}
.ecr-holdValue small{margin-left:3px;color:var(--dsw-alias-label-secondary);font-size:12px;font-weight:400}
.ecr-range{width:100%;height:24px;box-sizing:border-box;margin:12px 0 0;accent-color:var(--dsw-alias-brand-primary);cursor:pointer}
.ecr-range:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:4px}
.ecr-rangeLabels{display:flex;justify-content:space-between;margin-top:4px;color:var(--dsw-alias-label-secondary);font-size:11px;line-height:1.4}
.ecr-settingsNote{margin:10px 0 0;color:var(--dsw-alias-label-secondary);font-size:11px;line-height:1.5}
.ecr-reset{padding:7px 12px;border:.5px solid var(--dsw-alias-border-l2);border-radius:9px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:1.4;cursor:pointer}
.ecr-reset:hover:not(:disabled){color:var(--dsw-alias-label-primary);background:color-mix(in srgb,var(--dsw-alias-label-primary) 7%,transparent)}
.ecr-reset:disabled{opacity:.4;cursor:default}
@media (max-width:430px){.ecr-settingsTitle{font-size:21px}.ecr-card{padding:14px}}
`;

    function Icon({ kind }) {
      return h('svg', {
        viewBox: '0 0 16 16', width: 16, height: 16, fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round',
        strokeLinejoin: 'round', 'aria-hidden': true,
      }, kind === 'quit'
        ? [h('path', { key: 'a', d: 'M8 2.4v5' }), h('path', { key: 'b', d: 'M5.1 4.2a4.6 4.6 0 1 0 5.8 0' })]
        : [h('path', { key: 'a', d: 'M13 8a5 5 0 1 1-1.5-3.55' }), h('path', { key: 'b', d: 'M13 3.6v3.9H9.1' })]);
    }

    function clampHoldMs(value) {
      const number = Number(value);
      if (!Number.isFinite(number)) return DEFAULT_HOLD_MS;
      return Math.min(MAX_HOLD_MS, Math.max(0, Math.round(number / HOLD_STEP_MS) * HOLD_STEP_MS));
    }

    function readHoldMs() {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw === null || raw === '') return DEFAULT_HOLD_MS;
        return clampHoldMs(Number(raw));
      } catch (error) {
        return DEFAULT_HOLD_MS;
      }
    }

    function createPreferences() {
      let holdMs = readHoldMs();
      const listeners = new Set();
      return {
        getHoldMs() { return holdMs; },
        setHoldMs(value) {
          const next = clampHoldMs(value);
          if (next === holdMs) return;
          holdMs = next;
          try { window.localStorage.setItem(STORAGE_KEY, String(next)); } catch (error) {}
          for (const listener of listeners) {
            try { listener(holdMs); } catch (error) {}
          }
        },
        subscribe(listener) {
          listeners.add(listener);
          return () => { listeners.delete(listener); };
        },
      };
    }

    function PowerDock(props) {
      const t = props.t;
      const prefs = props.prefs;
      const [holdMs, setHoldMs] = React.useState(prefs.getHoldMs());
      const [armed, setArmed] = React.useState(null);
      const [busy, setBusy] = React.useState(null);
      const [message, setMessage] = React.useState('');
      const holdTimer = React.useRef(null);
      const slowTimer = React.useRef(null);
      const holdAction = React.useRef(null);
      const armedAction = React.useRef(null);
      const busyRef = React.useRef(null);

      React.useEffect(() => prefs.subscribe(setHoldMs), [prefs]);
      React.useEffect(() => () => {
        if (holdTimer.current !== null) window.clearTimeout(holdTimer.current);
        if (slowTimer.current !== null) window.clearTimeout(slowTimer.current);
      }, []);

      const clearHold = () => {
        if (holdTimer.current !== null) {
          window.clearTimeout(holdTimer.current);
          holdTimer.current = null;
        }
        holdAction.current = null;
        armedAction.current = null;
        setArmed(null);
      };

      const beginHold = (action) => {
        if (busyRef.current !== null) return;
        if (armedAction.current === action) return;
        setMessage('');
        if (holdTimer.current !== null) window.clearTimeout(holdTimer.current);
        holdAction.current = action;
        if (armedAction.current !== null) {
          armedAction.current = null;
          setArmed(null);
        }
        const arm = () => {
          if (holdAction.current !== action || busyRef.current !== null) return;
          armedAction.current = action;
          setArmed(action);
        };
        if (holdMs <= 0) {
          arm();
          return;
        }
        holdTimer.current = window.setTimeout(() => {
          holdTimer.current = null;
          arm();
        }, holdMs);
      };

      const endHold = (action) => {
        if (holdAction.current !== action) return;
        clearHold();
      };

      const run = async () => {
        if (busyRef.current !== null) return;
        const action = armedAction.current;
        if (action === null) return;
        busyRef.current = action;
        setBusy(action);
        setMessage('');
        if (slowTimer.current !== null) window.clearTimeout(slowTimer.current);
        slowTimer.current = window.setTimeout(() => {
          busyRef.current = null;
          setBusy(null);
          setMessage(t('slow'));
        }, 12000);
        try {
          const tokenResponse = await fetch('/dsh-close-restart/token', { cache: 'no-store' });
          if (!tokenResponse.ok) throw new Error('HTTP ' + String(tokenResponse.status));
          const tokenBody = await tokenResponse.json();
          const token = tokenBody === null ? undefined : tokenBody.token;
          if (typeof token !== 'string' || token.length === 0) throw new Error('missing action token');

          const response = await fetch('/dsh-close-restart/action', {
            method: 'POST',
            cache: 'no-store',
            headers: { 'content-type': 'application/json', 'x-dsh-close-restart-token': token },
            body: JSON.stringify({ action }),
          });
          if (!response.ok) {
            let detail = '';
            try {
              const body = await response.json();
              if (body !== null && typeof body.error === 'string') detail = body.error;
            } catch (error) {
              detail = '';
            }
            throw new Error(detail.length > 0 ? detail : 'HTTP ' + String(response.status));
          }
          setMessage(action === 'restart' ? t('restarting') : t('quitting'));
        } catch (error) {
          if (slowTimer.current !== null) {
            window.clearTimeout(slowTimer.current);
            slowTimer.current = null;
          }
          busyRef.current = null;
          setBusy(null);
          setMessage(t('failed') + (error instanceof Error ? error.message : String(error)));
        }
      };

      const action = armed;
      const title = action === 'quit' ? t('quit') : t('restart');
      const hint = action === 'quit' ? t('quitHint') : t('restartHint');

      return h('div', { className: 'ecr-root' },
        h('div', { className: 'ecr-dock', role: 'group', 'aria-label': t('dockLabel') },
          h('button', {
            type: 'button', className: 'ecr-btn',
            'data-kind': 'quit', 'data-armed': armed === 'quit', 'data-busy': busy !== null,
            'aria-label': t('quit'), 'aria-disabled': armed !== 'quit' || busy !== null,
            'aria-describedby': armed === 'quit' ? 'close-restart-tooltip' : undefined,
            onPointerEnter: () => beginHold('quit'), onPointerLeave: () => endHold('quit'),
            onFocus: () => { if (holdAction.current === null) beginHold('quit'); },
            onBlur: () => endHold('quit'), onClick: run,
          }, h(Icon, { kind: 'quit' })),
          h('button', {
            type: 'button', className: 'ecr-btn',
            'data-kind': 'restart', 'data-armed': armed === 'restart', 'data-busy': busy !== null,
            'aria-label': t('restart'), 'aria-disabled': armed !== 'restart' || busy !== null,
            'aria-describedby': armed === 'restart' ? 'close-restart-tooltip' : undefined,
            onPointerEnter: () => beginHold('restart'), onPointerLeave: () => endHold('restart'),
            onFocus: () => { if (holdAction.current === null) beginHold('restart'); },
            onBlur: () => endHold('restart'), onClick: run,
          }, h(Icon, { kind: 'restart' }))
        ),
        action === null ? null : h('div', { className: 'ecr-tip', id: 'close-restart-tooltip', role: 'tooltip' },
          h('span', { className: 'ecr-tipTitle' }, title),
          h('span', {
            className: 'ecr-tipBody' + (busy === null && message.length > 0 ? ' ecr-error' : ''),
            role: busy === null && message.length > 0 ? 'alert' : undefined,
          }, busy !== null ? (message.length > 0 ? message : t('working')) : (message.length > 0 ? message : hint))
        )
      );
    }

    function SettingsPage(props) {
      const t = props.t;
      const prefs = props.prefs;
      const [holdMs, setHoldMs] = React.useState(prefs.getHoldMs());
      React.useEffect(() => prefs.subscribe(setHoldMs), [prefs]);
      const seconds = Math.round(holdMs / 100) / 10;
      const update = (event) => {
        const value = Number(event.target.value);
        if (Number.isFinite(value)) prefs.setHoldMs(Math.round(value * 10) * HOLD_STEP_MS);
      };
      return h('section', { className: 'ecr-settings' },
        h('header', { className: 'ecr-settingsHero' },
          h('div', { className: 'ecr-settingsKicker' }, t('settingsKicker')),
          h('h1', { className: 'ecr-settingsTitle' }, t('settingsTitle')),
          h('p', { className: 'ecr-settingsSub' }, t('settingsSubtitle'))
        ),
        h('section', { className: 'ecr-card' },
          h('h2', { className: 'ecr-cardTitle' }, t('holdTitle')),
          h('p', { className: 'ecr-cardDesc' }, t('holdDesc')),
          h('div', { className: 'ecr-holdRow' },
            h('span', { className: 'ecr-holdValue' }, seconds.toFixed(1), h('small', null, t('unit'))),
            h('button', {
              type: 'button', className: 'ecr-reset', disabled: holdMs === DEFAULT_HOLD_MS,
              onClick: () => prefs.setHoldMs(DEFAULT_HOLD_MS),
            }, t('resetHold'))
          ),
          h('input', {
            type: 'range', className: 'ecr-range', min: 0, max: 10, step: 0.1, value: seconds,
            'aria-label': t('holdRangeLabel'), 'aria-valuetext': seconds.toFixed(1) + ' ' + t('unit'),
            onChange: update,
          }),
          h('div', { className: 'ecr-rangeLabels' },
            h('span', null, '0 ' + t('unit')), h('span', null, '10 ' + t('unit'))
          ),
          h('p', { className: 'ecr-settingsNote' }, t('holdNote'))
        )
      );
    }

    const inject = ['slots', 'locale'];

    function isWindowsDesktop() {
      if (document.documentElement.dataset.platform === 'win32') return true;
      const agent = navigator.userAgent;
      return agent.includes('Electron/') && /Windows/u.test(agent);
    }

    function apply(ctx) {
      if (typeof window === 'undefined' || typeof document === 'undefined') return;
      const boot = () => {
        if (!isWindowsDesktop()) return;
        const slots = ctx.get('slots');
        const locale = ctx.get('locale');
        if (slots === undefined || locale === undefined) return;

        ctx.effect(() => {
          const zhDispose = locale.register(NS, 'zh', zh);
          const enDispose = locale.register(NS, 'en', en);
          return () => { enDispose(); zhDispose(); };
        }, 'close-restart: dictionaries');

        const t = locale.bind(NS);
        const prefs = createPreferences();

        ctx.effect(() => {
          const style = document.createElement('style');
          style.dataset.plugin = 'dsh-close-restart';
          style.dataset.pluginCss = 'dsh-close-restart/titlebar.css';
          style.textContent = CSS;
          document.head.appendChild(style);
          return () => style.remove();
        }, 'close-restart: styles');

        slots.inject('shell.overlay', () => slots.register({
          name: 'shell.overlay', id: 'close-restart', order: 100,
          label: () => t('dockLabel'), locale: NS,
          inject: () => ({ t, prefs }),
        }, PowerDock));

        slots.inject('settings.section', () => slots.register({
          name: 'settings.section', id: 'close-restart', order: 50,
          label: () => t('settingsNav'), locale: NS,
          inject: () => ({ t, prefs }),
        }, SettingsPage));
      };

      if (isWindowsDesktop()) {
        boot();
        return;
      }
      if (document.readyState === 'loading') {
        ctx.effect(() => {
          const onReady = () => boot();
          document.addEventListener('DOMContentLoaded', onReady, { once: true });
          return () => document.removeEventListener('DOMContentLoaded', onReady);
        }, 'close-restart: desktop platform marker');
      }
    }

    return { inject, apply };
  },
});
