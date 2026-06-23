/* =========================================================================
   Volopay Developer Platform — Reusable portal components (vanilla JS)
   - <site-header> / <site-footer>  : shared chrome, auto-highlights active nav
   - [data-flow] host               : renders the Integration Flow process cards
   - [data-quickstart] host         : renders Quick Start cards
   - .code blocks                   : copy-to-clipboard buttons
   Built with explicit DOM construction (no innerHTML) — XSS-safe by design.
   No build step. Plain custom elements + light DOM.
   ========================================================================= */

/* ---- tiny DOM builder ------------------------------------------------- */
function el(tag, props = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k === 'html') { /* intentionally unsupported */ }
    else node.setAttribute(k, v);
  }
  for (const kid of kids.flat()) {
    if (kid == null) continue;
    node.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }
  return node;
}

/* ---- Shared content model (single source of truth) -------------------- */
const VP = {
  nav: [
    { label: 'Home',           href: 'index.html',          match: ['index.html', ''] },
    { label: 'Quick Start',    href: 'quickstart.html',     match: ['quickstart.html'] },
    { label: 'Authentication', href: 'authentication.html', match: ['authentication.html'] },
    { label: 'Reference',      href: 'reference/',          match: ['reference'] },
    { label: 'Support',        href: 'support.html',        match: ['support.html'] },
  ],

  // Integration Flow / Quick Start steps. `ref` deep-links into ReDoc.
  steps: [
    { n: '1', title: 'Generate Access Token', blurb: 'Exchange your client credentials for an OAuth2 access token.', ref: 'reference/#operation/apioauthtoken' },
    { n: '2', title: 'Retrieve Users',        blurb: 'Look up the requester and the users who need card access.',     ref: 'reference/#operation/apiv3integrationsusers' },
    { n: '3', title: 'Retrieve Projects',     blurb: 'Find the project that will own the card and its budget.',        ref: 'reference/#operation/apiv3integrationsprojects' },
    { n: '4', title: 'Create Card Request',   blurb: 'Submit the request with amount, currency, project and users.',   ref: 'reference/#operation/apiv3integrationscard_requests' },
  ],
};

/* ---- active-nav detection -------------------------------------------- */
function currentPage() {
  if (location.pathname.includes('/reference')) return 'reference';
  const parts = location.pathname.split('/').filter(Boolean);
  const last = parts[parts.length - 1] || '';
  return last.endsWith('.html') ? last : '';
}
function isActive(item) { return item.match.includes(currentPage()); }

/* ---- brand mark (reused in header + footer) --------------------------- */
function brand() {
  return el('a', { class: 'brand', href: 'index.html' },
    el('span', { class: 'mark', text: 'V' }),
    el('span', { class: 'name' }, 'Volopay ', el('span', { text: 'Developers' }))
  );
}

/* ---- <site-header> ---------------------------------------------------- */
class SiteHeader extends HTMLElement {
  connectedCallback() {
    const nav = el('nav', { class: 'nav' });
    VP.nav.forEach((i) => {
      const cls = ['hide-sm', isActive(i) ? 'active' : ''].filter(Boolean).join(' ');
      nav.append(el('a', { href: i.href, class: cls, text: i.label }));
    });
    nav.append(el('a', { class: 'cta', href: 'quickstart.html', text: 'Get Started' }));
    this.append(el('header', { class: 'topbar' }, brand(), nav));
  }
}
customElements.define('site-header', SiteHeader);

/* ---- <site-footer> ---------------------------------------------------- */
function ftCol(title, links) {
  const col = el('div', { class: 'ft-col' }, el('h4', { text: title }));
  links.forEach(([label, href, ext]) => {
    const a = el('a', { href, text: label });
    if (ext) { a.target = '_blank'; a.rel = 'noopener'; }
    col.append(a);
  });
  return col;
}
class SiteFooter extends HTMLElement {
  connectedCallback() {
    const brandCol = el('div', { class: 'ft-brand' }, brand(),
      el('p', { text: 'Build integrations that automate card requests, user management and organizational workflows.' }));
    const grid = el('div', { class: 'ft-grid' },
      brandCol,
      ftCol('Build', [
        ['Quick Start', 'quickstart.html'],
        ['Authentication', 'authentication.html'],
        ['API Reference', 'reference/'],
      ]),
      ftCol('Resources', [
        ['Users', 'reference/#tag/Users'],
        ['Projects', 'reference/#tag/Projects'],
        ['Locations', 'reference/#tag/Locations'],
        ['Card Requests', 'reference/#tag/Card-Requests'],
      ]),
      ftCol('Help', [
        ['Support', 'support.html'],
        ['support@volopay.com', 'mailto:support@volopay.com'],
        ['volopay.com', 'https://volopay.com', true],
      ])
    );
    this.append(el('footer', { class: 'site-footer' },
      el('div', { class: 'container' },
        grid,
        el('div', { class: 'ft-base', text: '© Volopay · Developer Platform · API v1' })
      )
    ));
  }
}
customElements.define('site-footer', SiteFooter);

/* ---- Integration Flow (process cards) --------------------------------- */
function renderFlow() {
  const host = document.querySelector('[data-flow]');
  if (!host) return;
  host.classList.add('flow-wrap');
  const rail = el('div', { class: 'flow-rail' });
  VP.steps.forEach((s) => {
    rail.append(el('div', { class: 'flow-step' },
      el('div', { class: 'num', text: s.n }),
      el('h3', { text: s.title }),
      el('p', { text: s.blurb }),
      el('a', { class: 'flow-link', href: s.ref }, 'View endpoint ', el('span', { class: 'arr', text: '→' }))
    ));
  });
  host.append(rail);
}

/* ---- code panel (dark, with copy) ------------------------------------- */
function codePanel(text, extraClass) {
  const pre = el('pre', {}, el('code', { text }));   // textContent — no HTML injection
  const panel = el('div', { class: 'code' + (extraClass ? ' ' + extraClass : '') },
    el('button', { class: 'copy', type: 'button', text: 'Copy' }),
    pre
  );
  return panel;
}

/* ---- Quick Start cards ------------------------------------------------ */
function renderQuickStart() {
  const host = document.querySelector('[data-quickstart]');
  if (!host) return;

  const snippets = [
    `curl -X POST https://main.apis.volopay.site/api/oauth/token \\
  -H "Content-Type: application/json" \\
  -d '{
    "grant_type": "client_credentials",
    "client_id": "YOUR_CLIENT_ID",
    "client_secret": "YOUR_CLIENT_SECRET",
    "scope": "user_access location_access"
  }'`,
    `curl https://main.apis.volopay.site/api/v3/integrations/users \\
  -H "Authorization: Bearer ACCESS_TOKEN"`,
    `curl https://main.apis.volopay.site/api/v3/integrations/projects \\
  -H "Authorization: Bearer ACCESS_TOKEN"`,
    `curl -X POST https://main.apis.volopay.site/api/v3/integrations/card_requests \\
  -H "Authorization: Bearer ACCESS_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{
    "type": "VirtualCardRequest",
    "card_name": "Sample Company",
    "amount": 1000,
    "currency": "SGD",
    "project_id": 3,
    "requester_id": 1,
    "user_ids": [2]
  }'`,
  ];

  const wrap = el('div', { class: 'qs-cards' });
  VP.steps.forEach((s, i) => {
    const body = el('div', { class: 'qs-body' },
      el('div', { class: 'qs-step' }, el('span', { class: 'badge', text: s.n }), ' Step ' + s.n),
      el('h3', { text: s.title }),
      el('p', { text: s.blurb }),
      el('a', { class: 'btn btn--ghost', href: s.ref }, 'Open in reference ', el('span', { class: 'arr', text: '→' }))
    );
    wrap.append(el('div', { class: 'qs-card' }, body, codePanel(snippets[i], 'qs-code')));
  });
  host.append(wrap);
}

/* ---- Copy buttons on every .code block -------------------------------- */
function wireCopyButtons() {
  document.querySelectorAll('.code').forEach((block) => {
    let btn = block.querySelector('.copy');
    if (!btn) {
      btn = el('button', { class: 'copy', type: 'button', text: 'Copy' });
      block.appendChild(btn);
    }
    btn.addEventListener('click', () => {
      const code = block.querySelector('code, pre');
      const text = code ? code.innerText : '';
      navigator.clipboard.writeText(text).then(() => {
        btn.textContent = 'Copied';
        btn.classList.add('copied');
        setTimeout(() => { btn.textContent = 'Copy'; btn.classList.remove('copied'); }, 1600);
      });
    });
  });
}

/* ---- boot ------------------------------------------------------------- */
document.addEventListener('DOMContentLoaded', () => {
  renderFlow();
  renderQuickStart();
  wireCopyButtons();
});
