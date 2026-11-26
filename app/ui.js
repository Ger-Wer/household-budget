// Hearthbook — small UI kit: a hyperscript helper, modals, toasts, confirms.
// No framework: the DOM is small enough that hand-building it stays faster.

/** el('div', {class: 'card', onclick: fn}, child1, child2, ...) */
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k === 'innerHTML') node.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
    else if (k === 'value') node.value = v;
    else if (k === 'dataset') Object.assign(node.dataset, v);
    else node.setAttribute(k, v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    node.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return node;
}

/** Open a modal. Returns close(). Esc and backdrop click also close. */
export function modal({ title, body, wide = false }) {
  const root = document.getElementById('modalRoot');
  root.innerHTML = '';
  const close = () => {
    root.innerHTML = '';
    document.removeEventListener('keydown', onKey);
  };
  const onKey = (e) => {
    if (e.key === 'Escape') close();
  };
  const backdrop = el('div', { class: 'modal-backdrop' },
    el('div', { class: 'modal' + (wide ? ' modal-wide' : ''), role: 'dialog', 'aria-modal': 'true' },
      el('h2', {}, title),
      body,
    ),
  );
  backdrop.addEventListener('mousedown', (e) => {
    if (e.target === backdrop) close();
  });
  document.addEventListener('keydown', onKey);
  root.append(backdrop);
  return close;
}

/** confirmDialog('…?') -> Promise<boolean> */
export function confirmDialog(message, okLabel = 'Delete') {
  return new Promise((resolve) => {
    let done = false;
    const finish = (v) => {
      if (done) return;
      done = true;
      close();
      resolve(v);
    };
    const close = modal({
      title: 'Are you sure?',
      body: el('div', {},
        el('p', { style: 'margin:0 0 14px; color:var(--ink-soft)' }, message),
        el('div', { class: 'modal-actions' },
          el('button', { class: 'btn', type: 'button', onclick: () => finish(false) }, 'Cancel'),
          el('button', { class: 'btn btn-primary', type: 'button', onclick: () => finish(true) }, okLabel),
        ),
      ),
    });
  });
}

/** toast('Saved', {actionLabel: 'Undo', onAction}) — auto-dismisses. */
export function toast(message, { actionLabel, onAction, ms = 4200 } = {}) {
  const root = document.getElementById('toastRoot');
  const node = el('div', { class: 'toast' }, message);
  if (actionLabel) {
    node.append(el('button', { class: 'undo', type: 'button', onclick: () => { onAction && onAction(); dismiss(); } }, actionLabel));
  }
  root.append(node);
  let timer = null;
  const dismiss = () => {
    if (timer) clearTimeout(timer);
    node.remove();
  };
  timer = setTimeout(dismiss, ms);
}

/** A form-field block: label + control + (optional) hint. */
export function field(label, control, hint) {
  return el('div', { class: 'field' }, el('label', {}, label), control, hint ? el('span', { class: 'mut', style: 'font-size:11.5px' }, hint) : null);
}

/** A category dot, colored from the category. */
export function catDot(cat) {
  return el('span', { class: 'dot', style: 'background:' + cat.color });
}

/** Progress bar whose color follows how full it is: green, brass, brick. */
export function progressBar(pct) {
  const cls = pct >= 1 ? 'over' : pct >= 0.85 ? 'warn' : '';
  return el('div', { class: 'bar' }, el('i', { class: cls || undefined, style: 'width:' + Math.min(100, Math.round(pct * 1000) / 10) + '%' }));
}
