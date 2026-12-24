/* Shared tool UI: inputs, options, actions, output, copy, download, status. Nothing typed here is stored. */
(function () {
  'use strict';
  const { h } = window.DevBox;

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* fall back */ }
    const t = h('textarea', { class: 'offscreen', 'aria-hidden': 'true' });
    t.value = text; document.body.append(t); t.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    t.remove();
    return ok;
  }
  function download(name, data, mime) {
    const blob = data instanceof Blob ? data : new Blob([data], { type: mime || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = h('a', { href: url, download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  function mount(spec) {
    const host = document.querySelector('#workbench');
    const fields = {};
    let result = null, run = 0, lastAction = null, timer = 0;

    const status = h('p', { class: 'status', id: 'status', role: 'status', 'aria-live': 'polite' });
    const say = (msg, kind) => { status.textContent = msg || ''; status.dataset.kind = kind || ''; };

    const textArea = (def, id) => {
      const el = h('textarea', { id, rows: def.rows || 12, placeholder: def.placeholder || '', spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off' });
      el.addEventListener('input', changed);
      return h('div', { class: 'pane' }, h('div', { class: 'pane-head' }, h('label', { for: id }, def.label)), el);
    };

    const options = h('div', { class: 'options' });
    for (const o of spec.options || []) {
      const id = 'opt-' + o.id;
      let el;
      if (o.type === 'select') { el = h('select', { id }, o.choices.map(([v, l]) => h('option', { value: v }, l))); el.value = o.value; }
      else if (o.type === 'checkbox') { el = h('input', { id, type: 'checkbox' }); el.checked = !!o.value; }
      else { el = h('input', { id, type: 'text', inputmode: o.type === 'number' ? 'numeric' : null, autocomplete: 'off', spellcheck: 'false', size: o.size || (o.type === 'number' ? 8 : 24), placeholder: o.placeholder || '' }); el.value = o.value ?? ''; }
      el.addEventListener(o.type === 'select' || o.type === 'checkbox' ? 'change' : 'input', changed);
      fields[o.id] = el;
      options.append(h('div', { class: 'opt opt-' + o.type }, h('label', { for: id }, o.label), el));
    }

    const inputs = h('div', { class: 'inputs' });
    let input = null, second = null;
    if (spec.input) { const p = textArea(spec.input, 'input'); input = p.querySelector('textarea'); inputs.append(p); }
    if (spec.second) { const p = textArea(spec.second, 'input2'); second = p.querySelector('textarea'); inputs.append(p); }

    const outText = h('textarea', { id: 'output', readonly: true, rows: 12, spellcheck: 'false' });
    const outNode = h('div', { id: 'output-node', class: 'output-node', tabindex: '0', 'aria-label': 'Output' });
    const copyBtn = h('button', { class: 'btn small', type: 'button', id: 'copy', disabled: true, onclick: async () => {
      if (!result || !result.text) return;
      const ok = await copyText(result.text);
      say(ok ? 'Copied to clipboard.' : 'Copy was blocked by the browser. Select the output and copy manually.', ok ? 'ok' : 'error');
    } }, 'Copy');
    const downloads = h('span', { class: 'downloads' });
    const output = h('div', { class: 'pane out' }, h('div', { class: 'pane-head' }, h(spec.outputKind === 'node' ? 'span' : 'label', { for: spec.outputKind === 'node' ? null : 'output' }, spec.outputLabel || 'Output'), h('span', { class: 'pane-actions' }, copyBtn, downloads)), spec.outputKind === 'node' ? outNode : outText);

    function resetOutput() {
      run++; result = null; outText.value = ''; outNode.replaceChildren(); copyBtn.disabled = true; downloads.replaceChildren(); say('');
      output.classList.remove('has-result');
    }
    function changed() {
      resetOutput();
      if (spec.live) { clearTimeout(timer); timer = setTimeout(() => { if (spec.live === 'always' || (input && input.value)) perform(lastAction || spec.actions[0], true); }, 200); }
    }
    const context = () => ({
      input: input ? input.value : '', second: second ? second.value : '',
      opts: Object.fromEntries(Object.entries(fields).map(([k, el]) => [k, el.type === 'checkbox' ? el.checked : el.value]))
    });
    async function perform(action, quiet) {
      clearTimeout(timer);
      resetOutput();
      lastAction = action;
      const mine = run;
      try {
        const r = await action.run(context());
        if (mine !== run) return;
        result = r;
        if (r.node) outNode.replaceChildren(r.node); else outText.value = r.text || '';
        copyBtn.disabled = !r.text;
        const list = r.downloads || (spec.download && r.text ? [{ label: 'Download', name: spec.download.name, mime: spec.download.mime, data: r.text }] : []);
        downloads.replaceChildren(...list.map((d) => h('button', { class: 'btn small', type: 'button', 'data-download': d.name, onclick: () => { download(d.name, d.data, d.mime); say(`Downloaded ${d.name}.`, 'ok'); } }, d.label)));
        output.classList.add('has-result');
        say(r.message || 'Done.', r.kind || 'ok');
      } catch (e) {
        if (mine !== run) return;
        say(e && e.message ? e.message : 'The operation failed.', 'error');
        if (!quiet && input) input.focus();
      }
    }

    const clear = () => { if (input) input.value = ''; if (second) second.value = ''; (spec.clearOptions || []).forEach((k) => { fields[k].value = ''; }); resetOutput(); say('Cleared.', 'info'); };
    const reset = () => {
      for (const o of spec.options || []) { if (o.type === 'checkbox') fields[o.id].checked = !!o.value; else fields[o.id].value = o.value ?? ''; }
      lastAction = null; clear(); say('Reset to defaults.', 'info');
    };
    const example = () => {
      if (input && spec.input.example !== undefined) input.value = spec.input.example;
      if (second) second.value = spec.second.example;
      Object.entries(spec.exampleOptions || {}).forEach(([k, v]) => { fields[k].value = v; });
      perform(spec.actions[0]);
    };

    const actions = h('div', { class: 'actions' },
      spec.actions.map((a, i) => h('button', { class: 'btn' + (i === 0 ? ' primary' : ''), type: 'button', 'data-action': a.id, onclick: () => perform(a) }, a.label)),
      h('span', { class: 'spacer' }),
      h('button', { class: 'btn ghost', type: 'button', id: 'example', onclick: example }, 'Example'),
      spec.input ? h('button', { class: 'btn ghost', type: 'button', id: 'clear', onclick: clear }, 'Clear') : h('button', { class: 'btn ghost', type: 'button', id: 'clear', onclick: () => { resetOutput(); say('Cleared.', 'info'); } }, 'Clear'),
      h('button', { class: 'btn ghost', type: 'button', id: 'reset', onclick: reset }, 'Reset'));

    if (spec.input && spec.fileInput) {
      const f = h('input', { type: 'file', id: 'file', class: 'offscreen', onchange: () => {
        const file = f.files[0]; f.value = '';
        if (file) spec.fileInput.read(file).then((r) => {
          resetOutput(); result = r; outText.value = r.text; copyBtn.disabled = false;
          downloads.replaceChildren(h('button', { class: 'btn small', type: 'button', onclick: () => download('encoded.txt', r.text) }, 'Download'));
          say(r.message, 'ok');
        }).catch((e) => { resetOutput(); say(e.message, 'error'); });
      } });
      actions.querySelector('.spacer').before(h('button', { class: 'btn', type: 'button', onclick: () => f.click() }, spec.fileInput.label), f);
    }

    const split = spec.input && !spec.second && !spec.stack;
    host.append(options.childElementCount ? options : '', actions, status, h('div', { class: split ? 'io split' : 'io' }, spec.input || spec.second ? inputs : '', output));
    document.addEventListener('keydown', (e) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key === 'Enter') { e.preventDefault(); perform(spec.actions[0]); }
      else if (mod && e.shiftKey && e.key.toLowerCase() === 'c') { e.preventDefault(); copyBtn.click(); }
      else if (e.altKey && !mod && e.code === 'KeyL') { e.preventDefault(); clear(); }
    });
    if (spec.auto) perform(spec.actions[0], true);
  }
  window.DevBox.mount = mount;
  window.DevBox.download = download;
})();
