/* @ds-bundle: {"format":4,"namespace":"BonzaiWork","components":[{"name":"Button"},{"name":"IconButton"},{"name":"SessionStatus"},{"name":"Badge"},{"name":"VisibilityPill"},{"name":"FileChip"},{"name":"SourceChip"},{"name":"UserPrompt"},{"name":"AssistantMessage"},{"name":"WorkedTrace"},{"name":"StreamingTrace"},{"name":"CopySurface"},{"name":"CodeCard"},{"name":"CommandPart"},{"name":"ToolError"},{"name":"CompactionDivider"},{"name":"ChatTable"},{"name":"ApprovalCard"},{"name":"ClarifyCard"},{"name":"DiffCard"},{"name":"PlanCard"},{"name":"SubagentCard"},{"name":"ArtifactCard"},{"name":"FileOutputCard"},{"name":"MediaCard"},{"name":"Composer"},{"name":"McpChip"},{"name":"ModelPicker"},{"name":"QueueTray"},{"name":"WindowTab"},{"name":"PanelTab"},{"name":"SidebarItem"},{"name":"Menu"},{"name":"SessionInfo"},{"name":"Toast"},{"name":"JumpToLatest"},{"name":"EmptySession"},{"name":"PanelMarkdown"}]} */
/* Bonzai Work · iO Craft components. Classic script: reads window.React, assigns window.BonzaiWork.
   Markup and class names follow the Bonzai Work prototype one-to-one, so components/bundle.css styles them. */
(function () {
  'use strict';
  var React = window.React;
  var h = React.createElement;
  var useState = React.useState;

  function cx() {
    var out = [];
    for (var i = 0; i < arguments.length; i++) if (arguments[i]) out.push(arguments[i]);
    return out.join(' ');
  }
  function omit(obj, keys) {
    var r = {};
    for (var k in obj) if (Object.prototype.hasOwnProperty.call(obj, k) && keys.indexOf(k) === -1) r[k] = obj[k];
    return r;
  }
  function copyText(text) {
    try { if (navigator.clipboard) navigator.clipboard.writeText(String(text || '')); } catch (e) { /* clipboard unavailable */ }
  }

  /* Icons — paths copied from the prototype (24px grid, round caps and joins). */
  var ICONS = {
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    newSession: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    edit: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3ZM19 10v2a7 7 0 0 1-14 0v-2M12 19v3"/>',
    send: '<path d="M12 19V5M5 12l7-7 7 7"/>',
    arrowDown: '<path d="M12 5v14M19 12l-7 7-7-7"/>',
    chevronRight: '<path d="m9 18 6-6-6-6"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    chevronLeft: '<path d="m15 18-6-6 6-6"/>',
    close: '<path d="M18 6 6 18M6 6l12 12"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    more: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
    panel: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M15 3v18"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    subagent: '<path d="M12 8V4H8"/><rect x="4" y="8" width="16" height="12" rx="2"/><path d="M2 14h2M20 14h2M9 13v2M15 13v2"/>',
    pin: '<path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>',
    folder: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
    archive: '<rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    alert: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
    forYou: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
    tasks: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    external: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    stop: ''
  };
  var STATUS_ICONS = {
    idle: { sw: 1.7, d: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>' },
    running: { sw: 2.1, d: '<path d="M21 12a9 9 0 1 1-6.22-8.56"/>' },
    waiting: { sw: 2, d: '<circle cx="12" cy="12" r="9"/><path d="M12 8v4.2"/><circle cx="12" cy="16.2" r="0.6" fill="currentColor"/>' },
    ready: { sw: 2, d: '<circle cx="12" cy="12" r="9"/><path d="m8.8 12.2 2.2 2.2 4.4-4.4"/>' },
    error: { sw: 2, d: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4M12 17h.01"/>' }
  };
  var STATUS_LABELS = { idle: 'Idle', running: 'Running', waiting: 'Waiting', ready: 'Done', error: 'Error' };
  var STATUS_TITLES = { idle: '', running: 'Running in background', waiting: 'Waiting for your input or approval', ready: 'Done (unread)', error: 'Interrupted or error' };

  function Icon(p) {
    var name = p.name;
    if (name === 'stop') {
      return h('svg', { width: p.size || 11, height: p.size || 11, viewBox: '0 0 24 24', fill: 'currentColor', 'aria-hidden': 'true', className: p.className },
        h('rect', { x: 5, y: 5, width: 14, height: 14, rx: 2 }));
    }
    return h('svg', {
      width: p.size || 15, height: p.size || 15, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
      strokeWidth: p.strokeWidth || 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true',
      className: p.className, style: p.style,
      dangerouslySetInnerHTML: { __html: ICONS[name] || '' }
    });
  }

  /* ---------- Actions ---------- */
  var BUTTON_CLASS = { primary: 'card-btn-primary', secondary: 'card-btn-secondary', ghost: 'card-btn-ghost', inline: 'artifact-btn', quiet: 'msg-act-btn' };
  function Button(p) {
    var v = p.variant || 'secondary';
    var rest = omit(p, ['variant', 'icon', 'className', 'children']);
    return h('button', Object.assign({ type: 'button' }, rest, { className: cx(BUTTON_CLASS[v] || BUTTON_CLASS.secondary, p.className) }),
      p.icon ? h(Icon, { name: p.icon, size: 13 }) : null, p.children);
  }

  function IconButton(p) {
    var v = p.variant || 'canvas';
    var cls = v === 'chrome' ? 'sb-head-btn' : 'ws-hdr-btn';
    var rest = omit(p, ['variant', 'icon', 'label', 'pressed', 'className']);
    return h('button', Object.assign({ type: 'button' }, rest, {
      className: cx(cls, p.className), 'aria-label': p.label, title: p.label,
      'aria-pressed': p.pressed === undefined ? undefined : String(!!p.pressed)
    }), h(Icon, { name: p.icon || 'more', size: v === 'chrome' ? 15 : 15, strokeWidth: 1.9 }));
  }

  /* ---------- Status ---------- */
  function StatusGlyph(status) {
    var s = STATUS_ICONS[status] || STATUS_ICONS.idle;
    return h('svg', { width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: s.sw, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true', dangerouslySetInnerHTML: { __html: s.d } });
  }
  function SessionStatus(p) {
    var st = p.status || 'idle';
    var ic = h('span', { className: cx('sess-ic', 'is-' + st, p.className), title: STATUS_TITLES[st] || undefined, 'aria-hidden': p.label ? 'true' : undefined }, StatusGlyph(st));
    if (!p.label) return ic;
    return h('span', { className: 'bw-status' }, ic, h('span', null, p.label === true ? STATUS_LABELS[st] : p.label));
  }

  var BADGE_CLASS = { pending: 'clarify-pill', chosen: 'clarify-pill is-done', tag: 'plan-tag', done: 'sub-done-pill', stopped: 'sub-stopped-pill', recommended: 'clarify-rec', approval: 'approval-badge' };
  function Badge(p) {
    var tone = p.tone || 'tag';
    return h('span', { className: cx(BADGE_CLASS[tone] || BADGE_CLASS.tag, p.className) }, p.children);
  }

  function VisibilityPill(p) {
    var shared = !!p.shared;
    var label = p.label || (shared ? 'Everyone in project' : 'Only you');
    return h('span', { className: cx('vis-pill-btn', shared && 'is-shared'), 'aria-label': 'Visibility: ' + label },
      h(Icon, { name: shared ? 'users' : 'lock', size: 13, strokeWidth: 1.9 }), h('span', null, label));
  }

  function FileChip(p) {
    return h('span', { className: 'file-chip' },
      h(Icon, { name: 'file', size: 13, style: { color: 'var(--muted)' } }), p.name,
      p.meta ? h('span', null, ' · ' + p.meta) : null);
  }

  function SourceChip(p) {
    var rest = omit(p, ['label', 'meta', 'icon', 'active', 'className']);
    return h('button', Object.assign({ type: 'button' }, rest, { className: cx('steps-source-btn', p.active && 'is-active', p.className) }),
      h(Icon, { name: p.icon || 'file', size: 12 }), h('span', null, p.label),
      p.meta ? h('span', { className: 'src-meta' }, '· ' + p.meta) : null);
  }

  /* ---------- Conversation ---------- */
  function UserPrompt(p) {
    var files = p.files || [];
    return h('article', { className: cx('user-msg', p.stuck && 'is-stuck') },
      typeof p.children === 'string' ? h('p', null, p.children) : p.children,
      files.length ? h('div', { className: 'user-files' }, files.map(function (f, i) { return h(FileChip, { key: i, name: f.name, meta: f.meta }); })) : null);
  }

  function MessageActions(p) {
    var cs = useState(false), copied = cs[0], setCopied = cs[1];
    return h('div', { className: 'msg-actions' },
      h('button', { type: 'button', className: 'msg-act-btn', onClick: function () { if (p.onCopy) p.onCopy(); setCopied(true); setTimeout(function () { setCopied(false); }, 1400); } }, copied ? 'Copied' : 'Copy'),
      p.time ? h('span', { className: 'msg-done-time' }, p.time) : null);
  }
  function AssistantMessage(p) {
    return h('article', { className: 'assistant-msg' }, p.children,
      p.time || p.onCopy ? h(MessageActions, { time: p.time, onCopy: p.onCopy }) : null);
  }

  var STEP_GLYPH = { done: '✓', error: '✕', retry: '↻' };
  function StepRow(s, i) {
    var st = s.status || 'done';
    return h('div', { key: i, className: cx('steps-log-row', st === 'retry' && 'is-retry', st === 'error' && 'is-err') },
      h('span', { className: 'step-ic' }, STEP_GLYPH[st] || '✓'),
      h('span', null, h('strong', null, s.label), s.detail ? [' · ', s.detail] : null,
        s.retried ? [' · ', h('span', { key: 'r', className: 'step-retry-note' }, s.retried)] : null),
      h('span', { className: 'steps-log-dur' }, s.duration || ''));
  }
  function WorkedTrace(p) {
    var sources = p.sources || [];
    var body = [];
    if (p.phases) {
      body.push(h('div', { key: 'ph', className: 'steps-log-scroll' }, p.phases.map(function (ph, pi) {
        return h('div', { key: pi, className: 'steps-phase' },
          h('div', { className: 'steps-phase-head' }, h('span', null, ph.title), h('span', null, ph.duration || '')),
          (ph.steps || []).map(StepRow));
      })));
    } else {
      (p.steps || []).forEach(function (s, i) { body.push(StepRow(s, i)); });
    }
    if (sources.length) {
      body.push(h('div', { key: 'src', className: 'steps-sources' },
        h('span', { className: 'steps-sources-head' }, 'Sources'),
        h('div', { className: 'steps-sources-list' }, sources.map(function (s, i) {
          return h(SourceChip, { key: i, label: s.label, meta: s.meta, icon: s.icon, active: s.active, onClick: s.onClick });
        }))));
    }
    return h('details', { className: 'steps-details', open: p.open ? true : undefined },
      h('summary', { className: 'steps-summary' },
        h(Icon, { name: 'chevronRight', size: 12, strokeWidth: 2, className: 'sum-chev' }),
        h('span', null, p.summary, p.retried ? [' · ', h('span', { key: 'r', className: 'steps-meta-retry' }, p.retried)] : null)),
      h('div', { className: 'steps-log' }, body));
  }

  function StreamingTrace(p) {
    return h('div', { className: 'assistant-msg work-card' },
      h('div', { className: 'stream-live-trace' }, (p.steps || []).map(function (s, i) {
        return h('div', { key: i, className: cx('stream-step-row', s.running && 'is-running') },
          s.running ? h('span', { className: 'stream-step-dot' }) : h('span', null, '✓'), h('span', null, s.label));
      })),
      p.text ? h('p', { className: 'stream-text' }, p.text, h('span', { className: 'stream-cursor' })) : null);
  }

  function CopyButton(p) {
    return h('button', { type: 'button', className: 'surface-copy-btn', 'aria-label': p.label || 'Copy', title: 'Copy', onClick: function () { copyText(p.text); } },
      h(Icon, { name: 'copy', size: 14 }));
  }
  function CopySurface(p) {
    var kids = typeof p.children === 'string' ? h('p', null, p.children) : p.children;
    return h('div', { className: 'copy-surface' },
      h(CopyButton, { label: 'Copy text', text: p.text || (typeof p.children === 'string' ? p.children : '') }),
      h('div', { className: 'copy-surface-body' },
        p.subject ? h('div', { className: 'copy-surface-subject' }, 'Subject: ', h('strong', null, p.subject)) : null, kids));
  }

  function CodeCard(p) {
    var code = p.code || p.children || '';
    return h('div', { className: 'code-card' },
      h('div', { className: 'code-card-head' }, h('span', null, p.filename || ''), h(CopyButton, { label: 'Copy code', text: code })),
      h('pre', null, h('code', null, code)));
  }

  function CommandPart(p) {
    var exit = p.exit === undefined ? 0 : p.exit;
    return h('details', { className: 'cmd-part', open: p.open ? true : undefined },
      h('summary', null,
        h(Icon, { name: 'chevronRight', size: 12, strokeWidth: 2, className: 'cmd-chev' }),
        h('span', null, p.title || 'Command executed'),
        h('span', { className: 'cmd-code' }, p.command),
        h('span', { className: 'cmd-exit', style: exit !== 0 ? { color: 'var(--ds-danger)' } : undefined }, 'exit ' + exit),
        p.duration ? h('span', { className: 'cmd-dur' }, p.duration) : null),
      p.output ? h('pre', { className: 'cmd-out' }, p.output) : null);
  }

  function ToolError(p) {
    return h('div', { className: cx('tool-err-part', p.recovered && 'is-recovered') },
      h(Icon, { name: p.recovered ? 'check' : 'alert', size: 16, strokeWidth: 1.9, style: { color: p.recovered ? 'var(--ds-green)' : 'var(--ds-danger)' } }),
      h('div', { className: 'tool-err-body' },
        h('div', { className: 'tool-err-head' }, h('span', { className: 'tool-err-name' }, p.tool), p.tag ? h('span', { className: 'tool-err-tag' }, p.tag) : null),
        p.children ? h('div', { className: 'tool-err-msg' }, p.children) : null),
      p.onRetry && !p.recovered ? h('button', { type: 'button', className: 'retry-btn', onClick: p.onRetry }, 'Retry') : null);
  }

  function CompactionDivider(p) {
    return h('details', { className: 'compaction-divider', open: p.open ? true : undefined },
      h('summary', null, p.summary),
      p.children ? h('div', { className: 'compaction-body' }, p.children) : null);
  }

  function ChatTable(p) {
    return h('div', { className: 'chat-table-wrap' },
      h('table', { className: 'chat-table' },
        h('thead', null, h('tr', null, (p.columns || []).map(function (c, i) { return h('th', { key: i }, c); }))),
        h('tbody', null, (p.rows || []).map(function (r, ri) {
          return h('tr', { key: ri }, r.map(function (cell, ci) { return h('td', { key: ci }, ci === 0 && p.strongFirst !== false && typeof cell === 'string' ? h('strong', null, cell) : cell); }));
        }))));
  }

  /* ---------- Agent cards ---------- */
  function ApprovalCard(p) {
    var ss = useState(p.state || 'pending'), state = ss[0], setState = ss[1];
    var badge = state === 'pending' ? 'Pending' : state === 'denied' ? 'Denied' : state === 'always' ? (p.alwaysLabel || '✓ Always allowed') : '✓ Allowed once';
    function choose(s, cb) { return function () { setState(s); if (cb) cb(); }; }
    var actions;
    if (state === 'pending') {
      actions = [h(Button, { key: 'a', variant: 'primary', onClick: choose('once', p.onAllow) }, 'Allow'),
        h(Button, { key: 'b', variant: 'secondary', onClick: choose('always', p.onAlwaysAllow) }, 'Always allow'),
        h(Button, { key: 'c', variant: 'ghost', onClick: choose('denied', p.onDeny) }, 'Deny')];
    } else if (state === 'denied') {
      actions = [h(Button, { key: 'r', variant: 'secondary', onClick: choose('pending') }, 'Review again')];
    } else {
      actions = [h(Button, { key: 'r', variant: 'ghost', onClick: choose('pending') }, 'Reset')];
    }
    return h('div', { className: cx('approval-card', (state === 'once' || state === 'always') && 'is-approved', state === 'denied' && 'is-denied') },
      h('div', { className: 'approval-top' },
        h('span', { className: 'approval-title-row' }, h(Icon, { name: 'shield', size: 16, strokeWidth: 2, style: { color: 'var(--ds-amber-ink)' } }), h('span', null, p.title || 'Approval requested')),
        h('span', { className: 'approval-badge' }, badge)),
      p.children ? h('p', { className: 'approval-desc' }, p.children) : null,
      p.params ? h('pre', { className: 'approval-params' }, typeof p.params === 'string' ? p.params : JSON.stringify(p.params, null, 2)) : null,
      h('div', { className: 'approval-actions' }, actions));
  }

  function ClarifyCard(p) {
    var opts = p.options || [];
    var vs = useState(p.value !== undefined ? p.value : (opts[0] && opts[0].id)), val = vs[0], setVal = vs[1];
    var ds = useState(false), done = ds[0], setDone = ds[1];
    var os = useState(''), other = os[0], setOther = os[1];
    var chosen = opts.filter(function (o) { return o.id === val; })[0];
    return h('div', { className: 'clarify-card' },
      h('div', { className: 'clarify-head' },
        h('span', { className: 'clarify-kicker' }, p.kicker || 'Decision'),
        h('span', { className: cx('clarify-pill', done && 'is-done') }, done ? '✓ Chosen' : 'Pending')),
      h('p', { className: 'clarify-q' }, p.question),
      h('div', { className: 'clarify-opts', role: 'radiogroup', 'aria-label': p.question },
        opts.map(function (o) {
          return h('button', { key: o.id, type: 'button', role: 'radio', className: 'clarify-opt', 'aria-checked': String(o.id === val), onClick: function () { setVal(o.id); setDone(false); } },
            h('span', { className: 'clarify-radio', 'aria-hidden': 'true' }),
            h('span', { className: 'clarify-opt-text' },
              h('span', { className: 'clarify-opt-title' }, o.title, o.recommended ? h('span', { className: 'clarify-rec' }, 'Recommended') : null),
              o.sub ? h('span', { className: 'clarify-opt-sub' }, o.sub) : null));
        })),
      chosen && chosen.other ? h('input', { type: 'text', className: 'clarify-other-input', placeholder: 'Describe your preference…', 'aria-label': 'Custom preference', value: other, onChange: function (e) { setOther(e.target.value); } }) : null,
      h('div', { className: 'clarify-foot' },
        h('span', { className: 'clarify-status' }, done && chosen ? '✓ Saved: ' + (chosen.other ? other : chosen.title) : ''),
        h(Button, { variant: 'primary', onClick: function () { setDone(true); if (p.onConfirm) p.onConfirm(chosen && chosen.other ? other : val); } }, done ? 'Update' : 'Confirm choice')));
  }

  function DiffCard(p) {
    var lines = p.lines || [];
    var del = lines.filter(function (l) { return l.type === 'del'; }).length;
    var add = lines.filter(function (l) { return l.type === 'add'; }).length;
    var prefix = { del: '- ', add: '+ ', ctx: '  ' };
    return h('div', { className: 'diff-card' },
      h('div', { className: 'diff-head' }, h('span', null, (p.tool || 'edit') + ' · ' + p.file),
        h('span', { className: 'diff-stats' }, h('span', { className: 'diff-stat-del' }, '-' + del), h('span', { className: 'diff-stat-add' }, '+' + add))),
      h('div', { className: 'diff-lines' }, lines.map(function (l, i) { return h('div', { key: i, className: 'diff-line is-' + (l.type || 'ctx') }, (prefix[l.type || 'ctx']) + l.text); })),
      h('div', { className: 'diff-foot' }, h('span', null, p.status || 'File updated'),
        h('div', { className: 'diff-actions' },
          h(Button, { variant: 'ghost', onClick: p.onUndo }, 'Undo'),
          h(Button, { variant: 'secondary', onClick: p.onView }, p.viewLabel || 'View in panel'))));
  }

  function PlanCard(p) {
    var is = useState(p.items || []), items = is[0], setItems = is[1];
    var doneCount = items.filter(function (it) { return it.done; }).length;
    return h('div', { className: 'plan-card' },
      h('div', { className: 'plan-head' }, h('span', { className: 'plan-title' }, p.title), h('span', { className: 'plan-progress' }, doneCount + ' / ' + items.length + ' done')),
      h('div', { className: 'plan-list' }, items.map(function (it, i) {
        return h('button', { key: i, type: 'button', className: 'plan-row', role: 'checkbox', 'aria-checked': String(!!it.done),
          onClick: function () { var n = items.slice(); n[i] = Object.assign({}, it, { done: !it.done }); setItems(n); } },
          h('span', { className: 'plan-check', 'aria-hidden': 'true' }, it.done ? '✓' : ''),
          h('span', { className: 'plan-text' }, it.text),
          it.tag ? h('span', { className: cx('plan-tag', !it.done && it.active && 'is-active') }, it.tag) : null);
      })));
  }

  function SubagentCard(p) {
    var st = p.status || 'done';
    var right = st === 'running' ? h('span', { className: 'live-dot', 'aria-label': 'Running' }) : st === 'stopped' ? h('span', { className: 'sub-stopped-pill' }, 'Stopped') : h('span', { className: 'sub-done-pill' }, '✓ Done');
    return h('details', { className: 'subagent-detail', open: p.open ? true : undefined },
      h('summary', null,
        h(Icon, { name: 'chevronRight', size: 13, strokeWidth: 2, className: 'sub-chev' }),
        h(Icon, { name: 'subagent', size: 17, strokeWidth: 1.6, style: { color: 'var(--ink)' } }),
        h('div', { className: 'subagent-card-info' }, h('div', { className: 'subagent-card-title' }, p.name), p.summary ? h('div', { className: 'subagent-card-sub' }, p.summary) : null),
        right),
      p.findings || p.children ? h('div', { className: 'subagent-detail-body' },
        p.findings ? h('ul', null, p.findings.map(function (f, i) { return h('li', { key: i }, f); })) : p.children) : null);
  }

  function ArtifactCard(p) {
    var os = useState(!!p.opened), opened = os[0], setOpened = os[1];
    return h('div', { className: cx('artifact-card', opened && 'opened') },
      h(Icon, { name: 'file', size: 18, strokeWidth: 1.6, style: { color: 'var(--ink)' } }),
      h('div', { className: 'artifact-info' }, h('div', { className: 'artifact-name' }, p.name), p.meta ? h('div', { className: 'artifact-meta' }, p.meta) : null),
      h('button', { type: 'button', className: 'artifact-btn', onClick: function () { setOpened(true); if (p.onOpen) p.onOpen(); } }, p.action || 'Open beside reply'));
  }

  function FileOutputCard(p) {
    return h('div', { className: 'file-out-card' },
      h('span', { className: 'file-out-badge' }, (p.ext || 'FILE').toUpperCase()),
      h('div', { className: 'file-out-info' }, h('span', { className: 'file-out-name' }, p.name), p.meta ? h('span', { className: 'file-out-meta' }, p.meta) : null),
      h('div', { className: 'file-out-actions' },
        h('button', { type: 'button', className: 'artifact-btn', onClick: p.onOpen }, 'Open'),
        h('button', { type: 'button', className: 'msg-act-btn', onClick: p.onDownload }, 'Download')));
  }

  function MediaCard(p) {
    return h('div', { className: 'media-card' },
      h('div', { className: 'media-stage' }, p.children),
      h('div', { className: 'media-foot' },
        h('div', { className: 'media-meta' }, h('span', { className: 'media-name' }, p.name), p.meta ? h('span', { className: 'media-sub' }, p.meta) : null),
        h('button', { type: 'button', className: 'artifact-btn', onClick: p.onOpen }, p.action || 'Open in panel')));
  }

  /* ---------- Composer ---------- */
  function McpChip(p) {
    var st = p.state || 'connected';
    var icon = h('span', { className: 'mcp-icon', 'aria-hidden': 'true' }, p.icon || null);
    var chip;
    if (st === 'connecting') {
      chip = h('button', { type: 'button', className: 'mcp-chip connecting' }, icon, h('span', null, p.name + ' verbinden…'));
    } else if (st === 'connected' || st === 'off') {
      chip = h('button', { type: 'button', className: cx('mcp-chip connected', st === 'off' && 'muted-off'), onClick: p.onToggle,
        title: st === 'off' ? 'Klik om ' + p.name + ' weer aan te zetten' : 'Gekoppeld · klik om voor deze prompt uit te zetten' },
        icon, h('span', null, p.name), h(Icon, { name: 'check', size: 12, strokeWidth: 2.2 }));
    } else {
      chip = h('button', { type: 'button', className: 'mcp-chip disconnected', onClick: p.onConnect, title: p.name + ' is nog niet gekoppeld · klik om direct te verbinden' },
        icon, h('span', null, p.name), h('span', { 'aria-hidden': 'true' }, '+'));
    }
    return h('div', { className: cx('mcp-anchor', p.popOpen && 'pop-open'), 'data-mcp-id': p.name },
      st === 'disconnected' ? h('div', { className: 'mcp-pop' },
        h('span', { className: 'mcp-pop-text' }, p.name + ' is nog niet gekoppeld'),
        h('button', { type: 'button', className: 'mcp-connect-btn', onClick: p.onConnect }, h('span', null, 'Verbind direct'), h(Icon, { name: 'external', size: 11, strokeWidth: 2 }))) : null,
      chip);
  }

  function ModelTrigger(p) {
    return h('button', { type: 'button', className: 'model-trigger', 'aria-expanded': String(!!p.open), onClick: p.onClick },
      h('span', { className: 'trigger-dot', 'aria-hidden': 'true', style: p.dotColor ? { background: p.dotColor } : undefined }),
      h('span', null, p.model || 'Auto'),
      h('span', { className: 'trigger-sub' }, '· ' + (p.effort || 'Explorer')),
      h(Icon, { name: 'chevronDown', size: 12, strokeWidth: 2, className: 'trigger-chev' }));
  }

  function Composer(p) {
    var vs = useState(p.value || ''), val = vs[0], setVal = vs[1];
    var running = !!p.running;
    var empty = !val.trim();
    return h('div', { className: 'composer-wrap bw-static' },
      p.tray || null,
      h('form', { className: 'prompt-box', onSubmit: function (e) { e.preventDefault(); if (!empty && p.onSend) p.onSend(val); setVal(''); } },
        h('textarea', { className: 'prompt-input', rows: 1, placeholder: p.placeholder || 'Ask a follow-up, or type @ for context…', 'aria-label': 'Enter prompt', value: val, onChange: function (e) { setVal(e.target.value); } }),
        h('div', { className: 'prompt-bar' },
          h('button', { type: 'button', className: 'icon-btn', title: 'Add file or skill', 'aria-label': 'Add context' }, h(Icon, { name: 'plus', size: 15 })),
          h('div', { className: 'mcp-slot', 'aria-live': 'polite' }, (p.mcps || []).map(function (m, i) { return h(McpChip, Object.assign({ key: i }, m)); })),
          h('span', { className: 'spacer' }),
          h('div', { className: 'trigger-anchor' }, h(ModelTrigger, { model: p.model, effort: p.effort })),
          h('button', { type: 'button', className: 'icon-btn', title: 'Dictate', 'aria-label': 'Microphone' }, h(Icon, { name: 'mic', size: 15, strokeWidth: 1.7 })),
          running ? h('button', { type: 'button', className: 'stop-run-pill', title: 'Stop lopende run', onClick: p.onStop }, h(Icon, { name: 'stop', size: 11 }), h('span', null, 'Stop')) : null,
          h('button', { type: 'submit', className: 'send-pill', disabled: empty, 'aria-label': running ? 'Add to queue' : 'Send', title: running ? 'Add to queue' : 'Send' },
            h(Icon, { name: 'send', size: 15, strokeWidth: 2.2 })))));
  }

  var AUTO_STEPS = [
    { label: 'Executor', desc: 'Fast and light for quick questions, rewrites and simple tasks.' },
    { label: 'Analyst', desc: 'Strong at analysis, structuring and comparing sources.' },
    { label: 'Explorer', desc: 'Automatically chooses between Executor, Analyst, Explorer and Architect.' },
    { label: 'Architect', desc: 'Deep reasoning and upfront planning for complex decisions.' }
  ];
  function stopPcts(n) {
    if (n <= 1) return [50];
    var out = [];
    for (var i = 0; i < n; i++) out.push(5.5 + (89 * i) / (n - 1));
    return out;
  }
  function ModelPicker(p) {
    var steps = p.steps || AUTO_STEPS;
    var is = useState(p.value === undefined ? 2 : p.value), idx = is[0], setIdx = is[1];
    var pcts = stopPcts(steps.length);
    var last = steps.length - 1;
    var pct = pcts[idx];
    function set(i) { i = Math.max(0, Math.min(last, i)); setIdx(i); if (p.onChange) p.onChange(i, steps[i]); }
    return h('div', { className: 'popover open bw-static', role: 'dialog', 'aria-label': 'Choose model and effort' },
      h('div', { className: 'popover-inner' },
        h('div', { className: 'view' },
          h('button', { type: 'button', className: 'slider-header-btn', 'aria-label': 'Choose a specific Bonzai model', onClick: p.onOpenModels },
            h('span', { style: { display: 'inline-flex', alignItems: 'baseline', gap: '5px' } },
              h('span', { className: 'hdr-primary' }, p.model || 'Auto'),
              h('span', { className: 'hdr-secondary' }, '· ' + steps[idx].label)),
            h('span', { className: 'slider-models-hint' }, h('span', null, 'Models'), h(Icon, { name: 'chevronRight', size: 12, strokeWidth: 2, className: 'hdr-chev' }))),
          h('p', { className: 'slider-desc' }, steps[idx].desc),
          h('div', { className: 'slider-block' },
            h('div', { className: 'slider-stage', style: { '--step-intensity': (idx / Math.max(1, last)).toFixed(3), '--step-count': steps.length } },
              h('div', { className: 'slider-track', role: 'slider', tabIndex: 0, 'aria-label': p.model && p.model !== 'Auto' ? 'Effort level' : 'Faster to smarter',
                'aria-valuemin': 0, 'aria-valuemax': last, 'aria-valuenow': idx, 'aria-valuetext': steps[idx].label,
                onKeyDown: function (e) { if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); set(idx + 1); } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); set(idx - 1); } },
                onClick: function (e) { var r = e.currentTarget.getBoundingClientRect(); var x = (e.clientX - r.left) / r.width * 100; var best = 0; pcts.forEach(function (q, i) { if (Math.abs(q - x) < Math.abs(pcts[best] - x)) best = i; }); set(best); } },
                h('div', { className: 'track-fill', style: { width: Math.min(100, pct + 4).toFixed(2) + '%' } }),
                h('div', { className: 'slider-dots', 'aria-hidden': 'true' }, steps.map(function (s, i) { return h('span', { key: i, className: cx('stop-dot', i === idx && 'active', i > idx && 'ahead') }); }))),
              h('div', { className: 'slider-thumb', style: { left: pct.toFixed(2) + '%' } }, h('span', { className: 'thumb-core', 'aria-hidden': 'true' }))),
            h('div', { className: 'slider-axis' },
              h('span', { className: cx('axis-end', idx === 0 && 'lit') }, p.axisStart || 'Faster'),
              h('span', { className: cx('axis-end', idx === last && 'lit') }, p.axisEnd || 'Smarter'))))));
  }

  function QueueTray(p) {
    var queue = p.queue || [], steps = p.steps || [], subs = p.subagents || [];
    var ts = useState(p.tab || 'queue'), tab = ts[0], setTab = ts[1];
    var cs = useState(!!p.collapsed), collapsed = cs[0], setCollapsed = cs[1];
    var tabs = [
      { id: 'queue', label: 'Queue ' + queue.length, live: false },
      { id: 'steps', label: 'Stappen ' + steps.length, live: steps.some(function (s) { return s.status === 'running'; }) },
      { id: 'subagents', label: 'Subagents ' + subs.length, live: subs.some(function (s) { return s.status === 'running'; }) }
    ];
    var rows;
    if (tab === 'queue') {
      rows = queue.length ? queue.map(function (q, i) {
        return h('div', { key: i, className: 'q-row' },
          h('span', { className: 'q-text', title: q.text }, q.text),
          h('div', { className: 'q-actions' },
            h('button', { type: 'button', className: 'q-send-now', onClick: q.onSendNow }, h('span', null, 'Send now'), h(Icon, { name: 'send', size: 12, strokeWidth: 2.1 })),
            h('button', { type: 'button', className: 'q-icon-btn', title: 'Bewerk bericht', 'aria-label': 'Bewerk queue-item' }, h(Icon, { name: 'edit', size: 14, strokeWidth: 1.7 })),
            h('button', { type: 'button', className: 'q-icon-btn danger', title: 'Verwijder uit queue', 'aria-label': 'Verwijder queue-item' }, h(Icon, { name: 'trash', size: 14, strokeWidth: 1.7 }))));
      }) : [h('div', { key: 'e', className: 'tray-empty' }, 'Geen berichten in de wachtrij. Typ tijdens een run en klik op Queue ↑.')];
    } else if (tab === 'steps') {
      rows = steps.map(function (s, i) {
        return h('div', { key: i, className: cx('step-row', s.status) },
          h('span', { className: 'status-glyph' }, s.status === 'running' ? h('span', { className: 'live-dot' }) : s.status === 'done' ? '✓' : '·'),
          h('span', { className: 'sub-meta' }, s.label));
      });
    } else {
      rows = subs.map(function (s, i) {
        return h('div', { key: i, className: cx('sub-row', s.status) },
          h('span', { className: 'status-glyph' }, s.status === 'running' ? h('span', { className: 'live-dot' }) : '✓'),
          h('span', { className: 'sub-meta' }, h('strong', null, s.name), s.meta ? ' · ' + s.meta : ''),
          s.status === 'running' ? h('button', { type: 'button', className: 'sub-stop-btn' }, h(Icon, { name: 'stop', size: 9 }), 'Stop') :
            s.status === 'stopped' ? h('span', { className: 'sub-stopped-pill' }, 'Stopped') : h('span', { className: 'sub-done-pill' }, '✓ Done'));
      });
    }
    return h('div', { className: cx('tray', collapsed && 'collapsed') },
      h('div', { className: 'tray-head' },
        h('div', { className: 'tray-tabs', role: 'tablist' }, tabs.map(function (t) {
          return h('button', { key: t.id, type: 'button', role: 'tab', className: 'tray-tab', 'aria-selected': String(t.id === tab), onClick: function () { setTab(t.id); setCollapsed(false); } },
            t.live ? h('span', { className: 'tab-dot', 'aria-hidden': 'true' }) : null, h('span', null, t.label));
        })),
        h('span', { className: 'spacer' }),
        h('button', { type: 'button', className: 'tray-toggle', 'aria-label': collapsed ? 'Tray uitklappen' : 'Tray inklappen', onClick: function () { setCollapsed(!collapsed); } }, h(Icon, { name: 'chevronDown', size: 14 }))),
      h('div', { className: 'tray-body' }, rows));
  }

  /* ---------- Shell ---------- */
  function WindowTab(p) {
    return h('div', { className: cx('win-tab', p.className), role: 'presentation', 'aria-selected': String(!!p.selected), title: p.label, style: p.style },
      h('button', { type: 'button', className: 'win-tab-main', role: 'tab', 'aria-selected': String(!!p.selected), onClick: p.onSelect },
        h(SessionStatus, { status: p.status || 'idle', className: 'tab-ic' }),
        h('span', { className: 'tab-label' }, p.label)),
      h('button', { type: 'button', className: 'win-tab-close', 'aria-label': 'Close tab ' + p.label, onClick: p.onClose }, '×'));
  }

  function PanelTab(p) {
    return h('div', { className: 'sp-tab', role: 'presentation', 'aria-selected': String(!!p.selected), title: p.title || p.label },
      h('button', { type: 'button', className: 'sp-tab-main', role: 'tab', 'aria-selected': String(!!p.selected), onClick: p.onSelect },
        h(Icon, { name: p.icon || 'file', size: 13 }),
        h('span', { className: 'sp-tab-label' }, p.label)),
      h('button', { type: 'button', className: 'sp-tab-close', 'aria-label': 'Close tab ' + p.label, onClick: p.onClose }, '×'));
  }

  function SidebarItem(p) {
    var lead = p.status ? h(SessionStatus, { status: p.status }) : p.icon ? h(Icon, { name: p.icon, size: 15, strokeWidth: 1.7 }) : null;
    return h('button', { type: 'button', className: cx('sb-item', p.active && 'active'), onClick: p.onClick, 'aria-current': p.active ? 'page' : undefined }, lead, h('span', null, p.label));
  }

  function Menu(p) {
    return h('div', { className: 'hdr-menu bw-static', role: 'menu' }, (p.items || []).map(function (it, i) {
      if (it === 'separator' || it.separator) return h('div', { key: i, className: 'hdr-menu-sep' });
      return h('button', { key: i, type: 'button', role: 'menuitem', className: cx('hdr-menu-item', it.danger && 'is-danger'), onClick: it.onClick, 'aria-haspopup': it.submenu ? 'menu' : undefined },
        it.checked !== undefined ? h('span', { className: 'mi-check' }, it.checked ? '✓' : '') : it.icon ? h('span', { className: 'mi-ic', 'aria-hidden': 'true' }, h(Icon, { name: it.icon, size: 14 })) : null,
        h('span', { className: 'mi-label' }, it.label),
        it.submenu ? h('span', { className: 'mi-chev', 'aria-hidden': 'true' }, h(Icon, { name: 'chevronRight', size: 13 })) : null);
    }));
  }

  function SessionInfo(p) {
    var rows = p.rows || [];
    var projects = p.projects || [];
    return h('div', { className: 'session-info-pop bw-static', role: 'dialog', 'aria-label': 'Session info' },
      h('div', { className: 'si-head' }, h('span', { className: 'si-title' }, 'Session info'),
        h('button', { type: 'button', className: 'si-close', 'aria-label': 'Close session info', onClick: p.onClose }, h(Icon, { name: 'close', size: 14 }))),
      h('div', { className: 'si-rows' }, rows.map(function (r, i) {
        return h('div', { key: i, className: 'si-row' }, h('span', { className: 'si-k' }, r.label), h('span', { className: cx('si-v', r.muted && 'is-muted') }, r.value));
      })),
      projects.length ? h('select', { className: 'si-select', 'aria-label': 'Project', defaultValue: p.project || projects[0] }, projects.map(function (o) { return h('option', { key: o, value: o }, o); })) : null,
      h('textarea', { className: 'si-note', placeholder: 'A private note for yourself…', 'aria-label': 'Private note' }));
  }

  function Toast(p) {
    return h('div', { className: 'app-toast show bw-static', role: 'status', 'aria-live': 'polite' }, p.children);
  }

  function JumpToLatest(p) {
    return h('button', { type: 'button', className: 'jump-latest-btn visible bw-static', 'aria-label': 'Scroll naar nieuwste bericht', onClick: p.onClick },
      h(Icon, { name: 'arrowDown', size: 13, strokeWidth: 2.1 }), h('span', null, p.label || 'Jump to latest'));
  }

  function EmptySession(p) {
    return h('div', { className: 'empty-session' },
      p.kicker ? h('span', { className: 'empty-session-kicker' }, p.kicker) : null,
      h('h1', null, p.title),
      p.text ? h('p', null, p.text) : null,
      (p.starters || []).length ? h('div', { className: 'starter-grid' }, p.starters.map(function (s, i) {
        return h('button', { key: i, type: 'button', className: 'starter-chip', onClick: s.onClick }, h('strong', null, s.title), s.text ? h('span', null, s.text) : null);
      })) : null);
  }

  function PanelMarkdown(p) {
    return h('article', { className: 'sp-pane sp-md' }, p.meta ? h('span', { className: 'sp-md-meta' }, p.meta) : null, p.children);
  }

  var api = {
    Button: Button, IconButton: IconButton, SessionStatus: SessionStatus, Badge: Badge, VisibilityPill: VisibilityPill,
    FileChip: FileChip, SourceChip: SourceChip, UserPrompt: UserPrompt, AssistantMessage: AssistantMessage,
    WorkedTrace: WorkedTrace, StreamingTrace: StreamingTrace, CopySurface: CopySurface, CodeCard: CodeCard,
    CommandPart: CommandPart, ToolError: ToolError, CompactionDivider: CompactionDivider, ChatTable: ChatTable,
    ApprovalCard: ApprovalCard, ClarifyCard: ClarifyCard, DiffCard: DiffCard, PlanCard: PlanCard,
    SubagentCard: SubagentCard, ArtifactCard: ArtifactCard, FileOutputCard: FileOutputCard, MediaCard: MediaCard,
    Composer: Composer, McpChip: McpChip, ModelPicker: ModelPicker, QueueTray: QueueTray,
    WindowTab: WindowTab, PanelTab: PanelTab, SidebarItem: SidebarItem, Menu: Menu, SessionInfo: SessionInfo,
    Toast: Toast, JumpToLatest: JumpToLatest, EmptySession: EmptySession, PanelMarkdown: PanelMarkdown,
    Icon: Icon, ModelTrigger: ModelTrigger, icons: Object.keys(ICONS)
  };
  window.BonzaiWork = Object.assign(window.BonzaiWork || {}, api);
})();
