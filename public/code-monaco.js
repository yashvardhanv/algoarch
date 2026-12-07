/* Renders the code blocks of a lesson guide with the Monaco editor (read-only), the same editor the reader uses.
 * The guide is markdown turned into <pre><code>; this swaps each code block for a Monaco instance when it
 * nears the viewport. If Monaco cannot load, the plain block stays visible. ASCII diagrams stay as text. */
(function () {
  'use strict';
  var BASE = 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.45.0/min';
  var monacoPromise = null;

  function loadMonaco() {
    if (window.monaco) return Promise.resolve(window.monaco);
    if (monacoPromise) return monacoPromise;
    monacoPromise = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = BASE + '/vs/loader.min.js';
      s.onload = function () {
        window.MonacoEnvironment = {
          getWorkerUrl: function () {
            return URL.createObjectURL(new Blob(
              ["self.MonacoEnvironment={baseUrl:'" + BASE + "/'};importScripts('" + BASE + "/vs/base/worker/workerMain.js');"],
              { type: 'text/javascript' }));
          }
        };
        window.require.config({ paths: { vs: BASE + '/vs' } });
        window.require(['vs/editor/editor.main'], function () { resolve(window.monaco); }, reject);
      };
      s.onerror = function () { reject(new Error('Monaco failed to load')); };
      document.head.appendChild(s);
    });
    monacoPromise.catch(function () { monacoPromise = null; });
    return monacoPromise;
  }

  // CSS design tokens are OKLCH; Monaco themes need #rrggbb, so resolve through a canvas.
  var canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  var ctx = canvas.getContext('2d', { willReadFrequently: true });
  function tokenToHex(name, fallback) {
    try {
      var raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
      if (!raw) return fallback;
      ctx.fillStyle = '#000';
      ctx.fillStyle = raw;
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillRect(0, 0, 1, 1);
      var d = ctx.getImageData(0, 0, 1, 1).data;
      return '#' + [d[0], d[1], d[2]].map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join('');
    } catch (e) { return fallback; }
  }

  function isDark() {
    var t = document.documentElement.dataset.theme;
    if (t) return t === 'dark';
    return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  }

  function applyTheme(monaco) {
    var dark = isDark();
    monaco.editor.defineTheme('algoarch-guide', {
      base: dark ? 'vs-dark' : 'vs',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': tokenToHex('--well', dark ? '#14181f' : '#f1f3f6'),
        'editor.foreground': tokenToHex('--ink', dark ? '#e6e9ef' : '#1a1d24'),
        'editorLineNumber.foreground': tokenToHex('--ink-3', dark ? '#6b7280' : '#8a909c'),
        'editorGutter.background': tokenToHex('--well', dark ? '#14181f' : '#f1f3f6'),
        'scrollbarSlider.background': dark ? '#ffffff22' : '#00000022'
      }
    });
    monaco.editor.setTheme('algoarch-guide');
  }

  function guessLanguage(text, cls) {
    var m = /language-([\w+-]+)/.exec(cls || '');
    if (m) {
      var l = m[1].toLowerCase();
      if (l === 'py') return 'python';
      if (l === 'js') return 'javascript';
      if (l === 'ts') return 'typescript';
      if (l === 'pgsql' || l === 'sqlite') return 'sql';
      if (l === 'sh' || l === 'bash' || l === 'shell') return 'shell';
      return l;
    }
    if (/^\s*(def |class |import |from \w+ import |for .+ in .+:|print\()/m.test(text)) return 'python';
    if (/^\s*(SELECT|INSERT|UPDATE|DELETE|CREATE|WITH|EXPLAIN|ALTER)\b/im.test(text)) return 'sql';
    if (/^\s*(func |package |type \w+ struct)/m.test(text)) return 'go';
    if (/^\s*[{[]/.test(text) && /"\w+"\s*:/.test(text)) return 'json';
    if (/^\s*(const |let |function |=>)/m.test(text)) return 'javascript';
    return 'plaintext';
  }

  var BOX = /[─-╿▶►▼←-↓]/; // box drawing and arrows: an ASCII diagram, keep as text

  var editors = [];
  var themeWatcher = null;

  function mount(pre) {
    var code = pre.querySelector('code');
    var text = (code || pre).textContent.replace(/\n$/, '');
    var lang = guessLanguage(text, code && code.className);
    var host = document.createElement('div');
    host.className = 'guide-monaco';
    host.style.cssText = 'border:1px solid var(--line, rgba(128,128,128,.25));border-radius:10px;overflow:hidden;margin:1rem 0;height:' + Math.min(480, Math.max(48, text.split('\n').length * 21 + 24)) + 'px';
    pre.parentNode.insertBefore(host, pre);
    loadMonaco().then(function (monaco) {
      applyTheme(monaco);
      var editor = monaco.editor.create(host, {
        value: text, language: lang, readOnly: true, theme: 'algoarch-guide',
        automaticLayout: true, minimap: { enabled: false }, scrollBeyondLastLine: false,
        fontSize: 13, lineHeight: 21,
        fontFamily: "'JetBrains Mono', ui-monospace, Consolas, monospace",
        tabSize: 4, padding: { top: 12, bottom: 12 }, lineNumbers: 'off', glyphMargin: false, folding: false,
        lineDecorationsWidth: 12, renderLineHighlight: 'none', overviewRulerLanes: 0,
        hideCursorInOverviewRuler: true, domReadOnly: true, contextmenu: false, wordWrap: 'off',
        scrollbar: { alwaysConsumeMouseWheel: false, vertical: 'auto', horizontal: 'auto', useShadows: false }
      });
      var fit = function () {
        host.style.height = Math.min(480, Math.max(48, editor.getContentHeight())) + 'px';
        editor.layout();
      };
      editor.onDidContentSizeChange(fit);
      fit();
      pre.style.display = 'none';
      editors.push(editor);
      if (!themeWatcher) {
        themeWatcher = new MutationObserver(function () { applyTheme(monaco); });
        themeWatcher.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
      }
    }).catch(function () { if (host.parentNode) host.parentNode.removeChild(host); });
  }

  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      mount(e.target);
    });
  }, { rootMargin: '600px' }) : null;

  function scan(root) {
    var pres = (root.querySelectorAll ? root.querySelectorAll('.markdown-content pre') : []);
    pres.forEach(function (pre) {
      if (pre.dataset.monaco) return;
      pre.dataset.monaco = '1';
      var text = pre.textContent;
      if (!text.trim() || BOX.test(text)) return;
      if (io) io.observe(pre); else mount(pre);
    });
  }

  function start() {
    scan(document);
    new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) if (muts[i].addedNodes.length) { scan(document); return; }
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
