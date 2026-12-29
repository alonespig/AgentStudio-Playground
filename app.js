(function () {
  'use strict';

  // ---------- 像素精灵 ----------
  // 每个字符对应一个调色板颜色，'.' 表示透明。
  var BASE = {
    '.': null,
    '0': '#0d0a18',
    'd': '#3b2c60',
    'w': '#efe6ff',
    'g': '#9d8fc4',
    'y': '#ffd24d'
  };

  // 机器人（'A' 为每个 Agent 的强调色）
  var ROBOT = [
    '................',
    '.......dd.......',
    '.......dd.......',
    '.......dy.......',
    '....dddddddd....',
    '...dAAAAAAAAd...',
    '..dAAAAAAAAAAd..',
    '..dAwwAAAAwwAd..',
    '..dA00AAAA00Ad..',
    '..dAAAAAAAAAAd..',
    '..dAA0AAAA0AAd..',
    '..dAAA0000AAAd..',
    '..dAAAAAAAAAAd..',
    '...dAAAAAAAAd...',
    '....dddddddd....',
    '................'
  ];

  // 卡带 Logo（'A' 为标签金色）
  var LOGO = [
    '................',
    '..dddddddddddd..',
    '.dddddddddddddd.',
    '.dggggggggggggd.',
    '.dgAAAAAAAAAAgd.',
    '.dgAAAAAAAAAAgd.',
    '.dgAAAAAAAAAAgd.',
    '.dgAAAAAAAAAAgd.',
    '.dggggggggggggd.',
    '.dggggggggggggd.',
    '.dddddddddddddd.',
    '....dddddddd....',
    '....dddddddd....',
    '....dddddddd....',
    '....dddddddd....',
    '................'
  ];

  function drawSprite(canvas, rows, accent) {
    var ctx = canvas.getContext('2d');
    var h = rows.length;
    var w = rows[0] ? rows[0].length : 0;
    canvas.width = w;
    canvas.height = h;
    var pal = {};
    for (var k in BASE) pal[k] = BASE[k];
    pal['A'] = accent;

    for (var y = 0; y < h; y++) {
      var row = rows[y];
      for (var x = 0; x < w; x++) {
        var c = pal[row.charAt(x)];
        if (!c) continue;
        ctx.fillStyle = c;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  // ---------- Agent 数据 ----------
  var AGENTS = [
    { id: 'pixel', name: 'PIXEL', role: 'Generalist', color: '#57ff7a', tag: 'PIX' },
    { id: 'crt', name: 'CRT', role: 'Coder', color: '#53e7ff', tag: 'CRT' },
    { id: 'echo', name: 'ECHO', role: 'Writer', color: '#ff5f9e', tag: 'ECH' },
    { id: 'sprite', name: 'SPRITE', role: 'Designer', color: '#ffd24d', tag: 'SPR' }
  ];

  var SAMPLES = [
    '怎么给这个页面加一个存档功能？',
    '帮我把这段文案写得更清楚',
    '画一个 16×16 的小精灵',
    '解释一下这个函数在做什么'
  ];

  var $ = function (sel, root) {
    return (root || document).querySelector(sel);
  };

  var els = {};
  var state = {
    active: AGENTS[0],
    tokens: 0,
    running: false,
    index: 0
  };

  var REDUCED = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function pad(n) {
    return n < 10 ? '0' + n : '' + n;
  }

  function now() {
    var d = new Date();
    return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  }

  function buildReply(agent, prompt) {
    var t = prompt.trim();
    if (!t) return "说点什么吧，我会回答。";
    var lc = t.toLowerCase();

    switch (agent.id) {
      case 'crt':
        if (lc.indexOf('bug') >= 0 || lc.indexOf('fix') >= 0 || lc.indexOf('修') >= 0) {
          return "我在临时运行里复现了它。`step()` 里的 off-by-one 最可疑——我已经拟了一份补丁草稿。";
        }
        if (lc.indexOf('code') >= 0 || lc.indexOf('test') >= 0 || lc.indexOf('代码') >= 0 || lc.indexOf('测试') >= 0) {
          return "好，我先画出函数骨架，再补一个失败的测试，把意图钉死。";
        }
        return "收到。要我先给代码草图，还是先讲清楚方案？";
      case 'echo':
        if (lc.indexOf('写') >= 0 || lc.indexOf('文案') >= 0 || lc.indexOf('copy') >= 0) {
          return "我用平实的语言起两版：一版简短，一版留白多一点。";
        }
        return "我可以把它改成清楚的文案。这是写给谁看的？";
      case 'sprite':
        if (lc.indexOf('画') >= 0 || lc.indexOf('像素') >= 0 || lc.indexOf('ui') >= 0 || lc.indexOf('设计') >= 0) {
          return "我会偏向 2px 的粗网格 + 一个暖色强调，可以给你几个方向。";
        }
        return "布局的想法记下了。要我先做视觉上的几版吗？";
      default:
        var short = t.length > 40 ? t.slice(0, 40) + '…' : t;
        return "正在处理「" + short + "」。这是我的起点——";
    }
  }

  function addEntry(kind, tag, color, text) {
    var entry = document.createElement('div');
    entry.className = 'entry ' + kind;

    var time = document.createElement('span');
    time.className = 'time';
    time.textContent = now();

    var tagEl = document.createElement('span');
    tagEl.className = 'tag';
    tagEl.textContent = tag;
    if (color) tagEl.style.color = color;

    var textEl = document.createElement('span');
    textEl.className = 'text';
    textEl.textContent = text;

    entry.appendChild(time);
    entry.appendChild(tagEl);
    entry.appendChild(textEl);
    els.log.appendChild(entry);
    els.log.scrollTop = els.log.scrollHeight;
    return textEl;
  }

  function typewriter(textEl, text, done) {
    if (REDUCED) {
      textEl.textContent = text;
      els.log.scrollTop = els.log.scrollHeight;
      done();
      return;
    }
    var cursor = document.createElement('span');
    cursor.className = 'cursor';
    var i = 0;
    var id = setInterval(function () {
      i += 1;
      textEl.textContent = text.slice(0, i);
      textEl.appendChild(cursor);
      els.log.scrollTop = els.log.scrollHeight;
      if (i >= text.length) {
        clearInterval(id);
        textEl.textContent = text;
        done();
      }
    }, 16);
  }

  function setBusy(busy) {
    state.running = busy;
    els.statusLed.classList.toggle('busy', busy);
    els.statusText.textContent = busy ? 'working' : 'ready';
    els.statusMsg.textContent = busy ? 'Working…' : 'Ready';
    els.footerDot.style.background = busy ? 'var(--phosphor)' : 'var(--green)';
    els.footerDot.style.boxShadow = busy
      ? '0 0 6px var(--phosphor)'
      : '0 0 6px var(--green)';
    els.runBtn.disabled = busy;
  }

  function bumpTokens(n) {
    state.tokens += n;
    els.tokenCount.textContent = String(state.tokens);
    var pct = Math.min(100, state.tokens / 5);
    els.tokenBar.style.width = pct + '%';
  }

  function setLatency(ms) {
    els.latency.textContent = ms + ' ms';
    els.latencyBar.style.width = Math.min(100, ms / 4) + '%';
  }

  function runPrompt(raw) {
    if (state.running) return;
    var prompt = raw ? String(raw).trim() : '';
    if (!prompt) {
      els.promptInput.placeholder = '先输入点什么…';
      els.promptInput.focus();
      return;
    }

    var agent = state.active;
    addEntry('user', 'YOU', null, prompt);
    bumpTokens(Math.max(1, Math.ceil(prompt.length / 4)));

    var reply = buildReply(agent, prompt);
    var latency = 40 + Math.floor(Math.random() * 280);

    setBusy(true);

    setTimeout(function () {
      var textEl = addEntry('agent', agent.tag, agent.color, '');
      typewriter(textEl, reply, function () {
        setLatency(latency);
        bumpTokens(Math.max(2, Math.ceil(reply.length / 4)));
        setBusy(false);
      });
    }, 260);
  }

  function clearLog() {
    els.log.innerHTML = '';
    addEntry('sys', 'SYS', null, 'AGENTSTUDIO v0.1 · 本地沙盒 · 选一个 Agent 开始');
  }

  function selectAgent(agent) {
    state.active = agent;
    var cards = els.rosterList.querySelectorAll('.agent');
    cards.forEach(function (card, i) {
      var isActive = AGENTS[i] === agent;
      card.classList.toggle('active', isActive);
      card.setAttribute('aria-selected', String(isActive));
    });
    els.activeAgent.textContent = agent.name;
    addEntry('sys', 'SYS', null, agent.name + ' 已就位 — ' + agent.role + '。');
  }

  function renderRoster() {
    els.rosterList.innerHTML = '';
    AGENTS.forEach(function (agent) {
      var li = document.createElement('li');
      li.className = 'agent';
      li.tabIndex = 0;
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', 'false');

      var canvas = document.createElement('canvas');
      canvas.className = 'sprite';
      canvas.width = 16;
      canvas.height = 16;
      drawSprite(canvas, ROBOT, agent.color);

      var meta = document.createElement('div');
      meta.className = 'agent-meta';

      var name = document.createElement('span');
      name.className = 'agent-name';
      name.textContent = agent.name;

      var role = document.createElement('span');
      role.className = 'agent-role';
      role.textContent = agent.role;

      meta.appendChild(name);
      meta.appendChild(role);

      var status = document.createElement('span');
      status.className = 'agent-status';

      li.appendChild(canvas);
      li.appendChild(meta);
      li.appendChild(status);

      li.addEventListener('click', function () {
        selectAgent(agent);
      });
      li.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectAgent(agent);
        }
      });

      els.rosterList.appendChild(li);
    });
    selectAgent(AGENTS[0]);
  }

  function cycleAgent(dir) {
    var idx = AGENTS.indexOf(state.active);
    var next = (idx + dir + AGENTS.length) % AGENTS.length;
    selectAgent(AGENTS[next]);
    els.rosterList.querySelectorAll('.agent')[next].focus();
  }

  function init() {
    els.log = $('#log');
    els.rosterList = $('#rosterList');
    els.promptInput = $('#promptInput');
    els.inputForm = $('#inputForm');
    els.runBtn = $('#runBtn');
    els.clearBtn = $('#clearBtn');
    els.statusLed = $('#statusLed');
    els.statusText = $('#statusText');
    els.statusMsg = $('#statusMsg');
    els.footerDot = $('#footerDot');
    els.activeAgent = $('#activeAgent');
    els.tokenCount = $('#tokenCount');
    els.tokenBar = $('#tokenBar');
    els.latency = $('#latency');
    els.latencyBar = $('#latencyBar');
    els.temp = $('#temp');
    els.tempValue = $('#tempValue');
    els.modelName = $('#modelName');

    drawSprite(document.querySelector('[data-logo]'), LOGO, '#ffd24d');
    renderRoster();
    clearLog();
    addEntry('agent', AGENTS[0].tag, AGENTS[0].color, "你好，我是 PIXEL。随便问。");

    els.inputForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = els.promptInput.value;
      els.promptInput.value = '';
      runPrompt(v);
    });

    els.runBtn.addEventListener('click', function () {
      var v = els.promptInput.value.trim();
      if (!v) {
        v = SAMPLES[state.index % SAMPLES.length];
        state.index += 1;
        els.promptInput.value = v;
      }
      els.promptInput.value = '';
      runPrompt(v);
    });

    els.clearBtn.addEventListener('click', clearLog);

    els.temp.addEventListener('input', function () {
      els.tempValue.textContent = Number(els.temp.value).toFixed(1);
    });

    document.addEventListener('keydown', function (e) {
      var target = e.target;
      if (target === els.promptInput || target.tagName === 'INPUT' || target.tagName === 'BUTTON') {
        if (e.key === 'Escape') {
          els.promptInput.value = '';
        }
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        cycleAgent(1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        cycleAgent(-1);
      } else if (e.key === 'Escape') {
        els.promptInput.value = '';
      } else if (e.key === 'Enter') {
        e.preventDefault();
        els.promptInput.focus();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
