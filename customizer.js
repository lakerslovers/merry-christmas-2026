(() => {
  const DEFAULTS = {
    greeting: 'Merry Christmas',
    to: '亲爱的你',
    salute: '圣诞快乐！',
    body: '雪落下来，街声就轻了。\n愿你在这个冬天，\n有人惦记，有处可归，\n所有来不及说出口的心愿，\n都被温柔听见。\n\n愿新的一岁，\n所求皆如愿，所行化坦途。\n平安喜乐，万事胜意。',
    signature: '',
    template: 'silver',
    theme: 'ice',
    music: 'default'
  };

  const TEMPLATES = new Set(['silver', 'fireworks', 'heart']);
  const THEMES = new Set(['ice', 'rose', 'gold', 'pine', 'festive']);
  const MUSIC_MODES = new Set(['default', 'none']);
  const LIMITS = {
    greeting: 40,
    to: 30,
    salute: 40,
    body: 1600,
    signature: 40
  };

  function clean(value, fallback, limit) {
    if (typeof value !== 'string') return fallback;
    const normalized = value.replace(/\r\n?/g, '\n').trim();
    return normalized.slice(0, limit || 2000) || fallback;
  }

  function normalize(input) {
    const source = input && typeof input === 'object' ? input : {};
    return {
      greeting: clean(source.greeting, DEFAULTS.greeting, LIMITS.greeting).replace(/\n+/g, ' '),
      to: clean(source.to, DEFAULTS.to, LIMITS.to).replace(/\n+/g, ' '),
      salute: clean(source.salute, DEFAULTS.salute, LIMITS.salute).replace(/\n+/g, ' '),
      body: clean(source.body, DEFAULTS.body, LIMITS.body),
      signature: typeof source.signature === 'string'
        ? source.signature.replace(/\r\n?/g, '\n').trim().slice(0, LIMITS.signature)
        : DEFAULTS.signature,
      template: TEMPLATES.has(source.template) ? source.template : DEFAULTS.template,
      theme: THEMES.has(source.theme) ? source.theme : DEFAULTS.theme,
      music: MUSIC_MODES.has(source.music) ? source.music : DEFAULTS.music
    };
  }

  function encodeConfig(config) {
    const bytes = new TextEncoder().encode(JSON.stringify(config));
    let binary = '';
    bytes.forEach(byte => { binary += String.fromCharCode(byte); });
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  }

  function decodeConfig(token) {
    try {
      const base64 = token.replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64 + '='.repeat((4 - base64.length % 4) % 4);
      const binary = atob(padded);
      const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
      return normalize(JSON.parse(new TextDecoder().decode(bytes)));
    } catch {
      return normalize(DEFAULTS);
    }
  }

  function readConfig() {
    const match = location.hash.match(/^#c=([A-Za-z0-9_-]+)$/);
    return match ? decodeConfig(match[1]) : normalize(DEFAULTS);
  }

  function appendParagraph(copy, text, className) {
    const paragraph = document.createElement('p');
    if (className) paragraph.className = className;
    text.split('\n').forEach((line, index) => {
      if (index) paragraph.append(document.createElement('br'));
      paragraph.append(document.createTextNode(line.trim()));
    });
    copy.append(paragraph);
  }

  function renderPoem(config) {
    const copy = document.querySelector('.poem-copy');
    if (!copy) return;
    copy.replaceChildren();
    appendParagraph(copy, 'TO：' + config.to, 'wish-to');
    appendParagraph(copy, config.salute, 'wish-salute');
    config.body
      .split(/\n[ \t]*\n+/)
      .map(paragraph => paragraph.trim())
      .filter(Boolean)
      .forEach(paragraph => appendParagraph(copy, paragraph));
    if (config.signature) appendParagraph(copy, config.signature, 'wish-signature');
  }

  function applyConfig(config) {
    document.documentElement.dataset.treeTemplate = config.template;
    document.documentElement.dataset.treeTheme = config.theme;

    const greeting = document.getElementById('handwritten-greeting');
    if (greeting) greeting.textContent = config.greeting;

    renderPoem(config);
    document.title = config.greeting;

    const description = document.querySelector('meta[name="description"]');
    if (description) {
      description.setAttribute('content', config.salute + ' ' + config.body.replace(/\s+/g, ' ').slice(0, 90));
    }

    window.__noelMusicDisabled = config.music === 'none';
  }

  const activeConfig = readConfig();
  applyConfig(activeConfig);

  function shareUrl(config) {
    const base = location.href.split('#')[0];
    const isDefault = JSON.stringify(config) === JSON.stringify(normalize(DEFAULTS));
    return isDefault ? base : base + '#c=' + encodeConfig(config);
  }

  function setupEditor() {
    const openButton = document.getElementById('share-edit-button');
    const backdrop = document.getElementById('customizer-backdrop');
    const panel = document.getElementById('customizer');
    const closeButton = document.getElementById('customizer-close');
    const form = document.getElementById('customizer-form');
    const status = document.getElementById('customizer-status');
    const applyButton = document.getElementById('customizer-apply');
    const copyButton = document.getElementById('customizer-copy');
    const resetButton = document.getElementById('customizer-reset');
    if (!openButton || !backdrop || !panel || !form) return;

    const fields = {
      greeting: document.getElementById('custom-greeting'),
      to: document.getElementById('custom-to'),
      salute: document.getElementById('custom-salute'),
      body: document.getElementById('custom-body'),
      signature: document.getElementById('custom-signature'),
      template: document.getElementById('custom-template'),
      theme: document.getElementById('custom-theme'),
      music: document.getElementById('custom-music')
    };

    function setStatus(message, state = '') {
      status.textContent = message;
      if (state) status.dataset.state = state;
      else delete status.dataset.state;
    }

    function fillForm(config) {
      Object.entries(fields).forEach(([key, element]) => {
        if (element) element.value = config[key];
      });
    }

    function readForm() {
      return normalize({
        greeting: fields.greeting?.value,
        to: fields.to?.value,
        salute: fields.salute?.value,
        body: fields.body?.value,
        signature: fields.signature?.value,
        template: fields.template?.value,
        theme: fields.theme?.value,
        music: fields.music?.value
      });
    }

    function openPanel() {
      fillForm(readConfig());
      setStatus('');
      backdrop.hidden = false;
      panel.hidden = false;
      openButton.setAttribute('aria-expanded', 'true');
      document.body.classList.add('customizer-open');
      closeButton.focus();
    }

    function closePanel() {
      backdrop.hidden = true;
      panel.hidden = true;
      openButton.setAttribute('aria-expanded', 'false');
      document.body.classList.remove('customizer-open');
      openButton.focus();
    }

    async function copyText(text) {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return;
      }
      const input = document.createElement('textarea');
      input.value = text;
      input.style.position = 'fixed';
      input.style.opacity = '0';
      document.body.append(input);
      input.select();
      const copied = document.execCommand('copy');
      input.remove();
      if (!copied) throw new Error('copy failed');
    }

    openButton.addEventListener('click', openPanel);
    closeButton.addEventListener('click', closePanel);
    backdrop.addEventListener('click', closePanel);
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !panel.hidden) closePanel();
    });

    form.addEventListener('submit', event => {
      event.preventDefault();
    });

    applyButton.addEventListener('click', () => {
      const config = readForm();
      history.replaceState(null, '', shareUrl(config));
      location.reload();
    });

    resetButton.addEventListener('click', () => {
      history.replaceState(null, '', location.href.split('#')[0]);
      location.reload();
    });

    copyButton.addEventListener('click', async () => {
      const url = shareUrl(readForm());
      copyButton.disabled = true;
      try {
        await copyText(url);
        history.replaceState(null, '', url);
        setStatus('分享链接已复制');
      } catch {
        setStatus('复制失败，请手动复制地址栏链接', 'error');
      } finally {
        copyButton.disabled = false;
      }
    });

  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupEditor, { once: true });
  } else {
    setupEditor();
  }
})();
