(() => {
  'use strict';
  const T = window.TRIP;
  const ITEMS = T.items;
  const byId = Object.fromEntries(ITEMS.map(i => [i.id, i]));

  // ---------- utilidades ----------
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const brl = (v) => (v ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const eur = (v) => '€ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const WD = ['dom.', 'seg.', 'ter.', 'qua.', 'qui.', 'sex.', 'sáb.'];
  const WDL = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const parse = (d) => { const [y, m, dd] = d.split('-').map(Number); return new Date(Date.UTC(y, m - 1, dd)); };
  const iso = (dt) => dt.toISOString().slice(0, 10);
  const addDays = (d, n) => { const x = parse(d); x.setUTCDate(x.getUTCDate() + n); return iso(x); };
  const dm = (d) => d.slice(8, 10) + '/' + d.slice(5, 7);
  const wd = (d) => WD[parse(d).getUTCDay()];
  const longDate = (d) => `${WDL[parse(d).getUTCDay()]}, ${dm(d)}`;
  const hm = (t) => t ? t.replace(':', 'h') : '';
  // ?hoje=AAAA-MM-DD simula outra data (só para testar os alertas)
  const FAKE_TODAY = /^\d{4}-\d{2}-\d{2}$/.test(new URLSearchParams(location.search).get('hoje') || '') ? new URLSearchParams(location.search).get('hoje') : null;
  const todayStr = () => { if (FAKE_TODAY) return FAKE_TODAY; const n = new Date(); return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`; };
  const nowHM = () => { const n = new Date(); return `${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}`; };
  const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);
  const DAYS = []; for (let d = T.start; d <= T.end; d = addDays(d, 1)) DAYS.push(d);
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  const ICON = { flight: '✈️', train: '🚆', stay: '🛏️', stop: '📍', daytrip: '🏔️', activity: '🎟️', doc: '📄' };
  const STATUS = {
    comprado: ['Comprado', 'ok'], pago: ['Pago', 'ok'], reservado: ['Reservado', 'info'],
    confirmar: ['Confirmar emissão', 'warn'], cotado: ['Não comprado', 'bad'], planejado: ['Planejado', 'muted']
  };
  const UNCOMMITTED = ['cotado', 'planejado'];

  // ---------- estado local ----------
  let state = { edits: {}, todos: { done: {}, custom: [] } };
  let fileCounts = {};
  const save = () => DB.set('state', state).catch(e => toast('Erro ao salvar: ' + e.message));
  const ed = (id) => state.edits[id] || {};
  const statusOf = (it) => ed(it.id).status || it.status;
  const brlOf = (it) => (ed(it.id).brl != null && ed(it.id).brl !== '' ? Number(ed(it.id).brl) : it.brl);
  const isCommitted = (it) => it.brl != null && !UNCOMMITTED.includes(statusOf(it));

  function codesOf(it) {
    const e = ed(it.id);
    if (e.codes) return e.codes;
    const labels = it.fields || T.fieldTemplates[it.kind] || [];
    return labels.map(l => ({ label: l, value: '' }));
  }
  const filledCodes = (it) => codesOf(it).filter(c => c.value && c.value.trim());

  async function refreshCounts() {
    const all = await DB.allFiles();
    fileCounts = {};
    all.forEach(f => { fileCounts[f.itemId] = (fileCounts[f.itemId] || 0) + 1; });
  }

  // ---------- linha do tempo ----------
  function stayFor(d) { return ITEMS.find(i => i.kind === 'stay' && i.checkIn <= d && d < i.checkOut); }
  function placeFor(d) {
    const s = stayFor(d);
    if (s) return s.city;
    if (d === T.start || d === '2027-03-03') return 'Voo noturno';
    if (d === T.end) return 'São Paulo';
    return '';
  }
  function eventsOn(d, { withActivities = false } = {}) {
    const ev = [];
    for (const it of ITEMS) {
      if (it.kind === 'doc') continue;
      if (it.kind === 'activity' && !withActivities) continue;
      if (it.kind === 'stay') {
        if (it.checkOut === d) ev.push({ it, label: 'Check-out · ' + it.city, time: it.checkOutTime, sort: '00:01' });
        if (it.checkIn === d) ev.push({ it, label: 'Check-in · ' + it.city, time: it.checkInTime, sort: '23:59', checkin: true });
        continue;
      }
      if (it.date === d) ev.push({ it, label: it.title, time: it.time, end: it.endDate ? null : it.endTime, sort: it.time || '06:00' });
      if (it.endDate === d) ev.push({ it, label: 'Chegada · ' + it.to, time: it.endTime, sort: it.endTime, arrival: true });
    }
    // check-out sempre no início do dia e check-in no fim, depois dos deslocamentos
    return ev.sort((a, b) => (a.sort || '').localeCompare(b.sort || ''));
  }

  // ---------- componentes ----------
  const chip = (st) => { const [l, c] = STATUS[st] || [st, 'muted']; return `<span class="chip ${c}">${esc(l)}</span>`; };
  function badges(it) {
    const n = filledCodes(it).length, f = fileCounts[it.id] || 0;
    return `${n ? `<span class="badge">🔑 ${n}</span>` : ''}${f ? `<span class="badge">📎 ${f}</span>` : ''}`;
  }
  function eventRow(e, opts = {}) {
    const it = e.it;
    const sub = it.kind === 'stay' ? (it.title) :
      e.arrival ? (it.carrier || '') :
      [it.kind !== 'stop' && it.from && it.to ? `${it.from} → ${it.to}` : '', it.carrier].filter(Boolean).join(' · ');
    const time = e.time ? `${hm(e.time)}${e.end ? `<small>${hm(e.end)}</small>` : ''}` : '<span class="muted">—</span>';
    return `<a class="ev ${opts.next ? 'next' : ''}" href="#/item/${it.id}">
      <div class="ev-time">${time}</div>
      <div class="ev-ico">${ICON[it.kind]}</div>
      <div class="ev-body">
        <div class="ev-title">${esc(e.label)}${opts.next ? ' <span class="chip info">Próximo</span>' : ''}</div>
        ${sub ? `<div class="ev-sub">${esc(sub)}</div>` : ''}
        <div class="ev-meta">${chip(statusOf(it))}${badges(it)}${it.warn ? '<span class="badge warnb">⚠︎</span>' : ''}</div>
      </div></a>`;
  }
  function stayCard(s, title = 'Dormir em') {
    if (!s) return '';
    const codes = filledCodes(s);
    const addr = s.address || (codes.find(c => /endere/i.test(c.label)) || {}).value;
    return `<a class="card stay" href="#/item/${s.id}">
      <div class="card-k">${title}</div>
      <div class="card-t">🛏️ ${esc(s.city)} — ${esc(s.title)}</div>
      <div class="card-s">${dm(s.checkIn)} → ${dm(s.checkOut)} · ${s.nights} noites</div>
      ${addr ? `<div class="card-s">📍 ${esc(addr)}</div>` : ''}
      <div class="ev-meta">${chip(statusOf(s))}${badges(s)}</div>
    </a>`;
  }

  // ---------- telas ----------
  function viewHoje() {
    const t = todayStr();
    if (t < T.start) {
      const n = diffDays(t, T.start);
      const pend = pendingTodos().length;
      const attention = ITEMS.filter(i => i.warn && i.kind !== 'doc');
      return `
        ${alertsHtml(openAlerts())}
        <section class="hero">
          <div class="hero-n">${n}</div>
          <div class="hero-l">dias para a viagem</div>
          <div class="hero-s">Saída ${longDate(T.start)} · GRU 20h40</div>
        </section>
        <a class="card" href="#/pendencias"><div class="card-k">Pendências</div><div class="card-t">📝 ${pend} item(ns) em aberto</div></a>
        <a class="card" href="#/dia/${T.start}"><div class="card-k">Prévia</div><div class="card-t">👀 Ver como fica o dia 1</div></a>
        <h2>Precisa de atenção</h2>
        ${attention.map(i => `<a class="card warnc" href="#/item/${i.id}"><div class="card-t">${ICON[i.kind]} ${esc(i.title)}</div><div class="card-s">⚠︎ ${esc(i.warn)}</div></a>`).join('')}
        ${tipBox()}`;
    }
    if (t > T.end) return `<section class="hero"><div class="hero-l">Viagem concluída 🎉</div></section>` + viewRoteiro();
    return alertsHtml(openAlerts().filter(a => a.day !== t)) + viewDia(t);
  }

  function viewDia(d) {
    const idx = DAYS.indexOf(d);
    if (idx < 0) return '<p>Dia fora da viagem.</p>';
    const isToday = d === todayStr();
    const evs = eventsOn(d);
    let nextIdx = -1;
    if (isToday) { const now = nowHM(); nextIdx = evs.findIndex(e => e.time && e.time >= now); }
    const acts = ITEMS.filter(i => i.kind === 'activity' && i.date === d);
    const tonight = stayFor(d);
    const prev = DAYS[idx - 1], next = DAYS[idx + 1];
    return `
      <div class="daynav">
        ${prev ? `<a class="icon-btn" href="#/dia/${prev}" aria-label="Dia anterior">‹</a>` : '<span></span>'}
        <div class="daynav-t"><strong>Dia ${idx + 1} de ${DAYS.length}${isToday ? ' · hoje' : ''}</strong><span>${longDate(d)} · ${esc(placeFor(d))}</span></div>
        ${next ? `<a class="icon-btn" href="#/dia/${next}" aria-label="Próximo dia">›</a>` : '<span></span>'}
      </div>
      ${alertsHtml(T.todos.filter(t => t.day === d && t.alertFrom && !state.todos.done[t.id]))}
      ${evs.length ? `<h2>Deslocamentos e hospedagem</h2><div class="list">${evs.map((e, i) => eventRow(e, { next: i === nextIdx })).join('')}</div>` : '<p class="muted pad">Sem deslocamentos neste dia.</p>'}
      ${tonight ? stayCard(tonight, 'Dormir hoje em') : `<div class="card"><div class="card-k">Noite</div><div class="card-t">${esc(placeFor(d)) || '—'}</div></div>`}
      ${acts.length ? `<h2>Passeios do dia</h2><div class="list">${acts.map(a => eventRow({ it: a, label: a.title, time: a.time })).join('')}</div>` : ''}
      ${next ? `<a class="card subtle" href="#/dia/${next}"><div class="card-k">Amanhã · ${dm(next)}</div><div class="card-s">${eventsOn(next).map(e => esc((e.time ? hm(e.time) + ' ' : '') + e.label)).join(' · ') || 'Sem deslocamentos'}</div></a>` : ''}`;
  }

  function viewRoteiro() {
    return `<p class="muted pad">Toque num item para ver horários, códigos e bilhetes. Passeios ficam na aba própria.</p>` +
      DAYS.map((d, i) => {
        const evs = eventsOn(d);
        return `<section class="day ${d === todayStr() ? 'today' : ''}">
          <a class="day-h" href="#/dia/${d}"><span class="day-n">${i + 1}</span><span class="day-d">${wd(d)} ${dm(d)}</span><span class="day-c">${esc(placeFor(d))}</span></a>
          ${evs.length ? `<div class="list">${evs.map(e => eventRow(e)).join('')}</div>` : ''}
        </section>`;
      }).join('');
  }

  function viewPasseios() {
    const acts = ITEMS.filter(i => i.kind === 'activity' || i.kind === 'daytrip');
    const known = acts.filter(i => isCommitted(i)).reduce((s, i) => s + brlOf(i), 0);
    return `<div class="list">${acts.map(a => eventRow({ it: a, label: a.title, time: a.time }) .replace('<div class="ev-time">', `<div class="ev-time"><small>${a.date ? dm(a.date) : 'data?'}</small>`)).join('')}</div>
      <div class="card"><div class="card-k">Ingressos com valor conhecido</div><div class="card-t">${brl(known)}</div><div class="card-s">Hallstatt é estimativa e não entra nesse subtotal.</div></div>`;
  }

  function viewCustos() {
    const priced = ITEMS.filter(i => i.brl != null);
    const committed = priced.filter(isCommitted);
    const total = committed.reduce((s, i) => s + brlOf(i), 0);
    const cats = [['hospedagem', 'Hospedagens'], ['trem', 'Trens'], ['voo', 'Voos'], ['passeio', 'Passeios']];
    const sub = (c) => committed.filter(i => i.cat === c).reduce((s, i) => s + brlOf(i), 0);
    const notYet = priced.filter(i => !isCommitted(i));
    // itens da projeção ligados a um item do roteiro saem daqui quando ele for marcado como comprado
    const extra = T.projection.filter(p => !p.item || !isCommitted(byId[p.item]));
    const projMin = total + extra.reduce((s, p) => s + p.brl, 0);
    const projMax = total + extra.reduce((s, p) => s + (p.brlMax || p.brl), 0);
    const row = (i) => `<a class="crow" href="#/item/${i.id}"><span>${ICON[i.kind]} ${esc(i.title)}</span><span class="num">${brl(brlOf(i))}${i.eur ? `<small>${eur(i.eur)}</small>` : ''}</span></a>`;
    return `
      <section class="hero small">
        <div class="hero-l">Total registrado (2 pessoas)</div>
        <div class="hero-n">${brl(total)}</div>
        <div class="hero-s">${brl(total / 2)} por pessoa · inclui cobranças futuras</div>
      </section>
      <div class="grid2">${cats.map(([c, l]) => `<div class="card"><div class="card-k">${l}</div><div class="card-t">${brl(sub(c))}</div></div>`).join('')}</div>
      <h2>Itens registrados</h2>
      <div class="clist">${committed.map(row).join('')}</div>
      <h2>Ainda não comprado</h2>
      <div class="clist">${notYet.map(row).join('') || '<p class="muted pad">Nada.</p>'}</div>
      <h2>Projeção</h2>
      <div class="clist">
        <div class="crow"><span>Total registrado</span><span class="num">${brl(total)}</span></div>
        ${extra.map(p => `<div class="crow"><span>${esc(p.label)}</span><span class="num">${p.brlMax ? `${brl(p.brl)}–${brl(p.brlMax)}` : brl(p.brl)}</span></div>`).join('')}
        <div class="crow strong"><span>Projeção total</span><span class="num">${brl(projMin)}${projMax !== projMin ? `<small>até ${brl(projMax)}</small>` : ''}</span></div>
        <div class="crow"><span>Por pessoa</span><span class="num">${brl(projMin / 2)}${projMax !== projMin ? `<small>até ${brl(projMax / 2)}</small>` : ''}</span></div>
      </div>
      <p class="muted pad">Valores em euro convertidos a ≈ R$ 6,49/€ (estimativa). Ajuste o valor real de cada item em “Editar” quando a fatura fechar. Não inclui seguro, eSIM, taxas turísticas e demais extras.</p>`;
  }

  function viewMais() {
    const link = (h, ic, t, s) => `<a class="card" href="${h}"><div class="card-t">${ic} ${t}</div>${s ? `<div class="card-s">${s}</div>` : ''}</a>`;
    return link('#/docs', '🛂', 'Documentos e contatos', 'Passaportes, seguro, ETIAS, emergência') +
      link('#/pendencias', '📝', 'Pendências', `${pendingTodos().length} em aberto`) +
      link('#/info', 'ℹ️', 'Informações úteis', 'Estações, 27/02, moedas, entrada') +
      link('#/backup', '💾', 'Backup e compartilhar', 'Exportar/importar para o celular do seu irmão') +
      link('#/sobre', '📱', 'Instalação e offline', 'Como instalar e onde os dados ficam');
  }

  function viewDocs() {
    return `<div class="list">${ITEMS.filter(i => i.kind === 'doc').map(d => `<a class="ev" href="#/item/${d.id}"><div class="ev-ico">${ICON.doc}</div><div class="ev-body"><div class="ev-title">${esc(d.title)}</div><div class="ev-meta">${badges(d) || '<span class="muted">vazio</span>'}</div></div></a>`).join('')}</div>
      <p class="muted pad">Tudo que você digitar ou anexar fica só neste aparelho. Evite senhas e números completos de cartão.</p>`;
  }

  const allTodos = () => [...T.todos, ...state.todos.custom];
  const pendingTodos = () => allTodos().filter(t => !state.todos.done[t.id]);

  // ---------- alertas: pendências com data que ainda não foram marcadas ----------
  const openAlerts = (date = todayStr()) => T.todos.filter(t => t.alertFrom && !state.todos.done[t.id] && date >= t.alertFrom && date <= t.day);
  function alertCard(t, opts = {}) {
    const date = todayStr();
    const urgent = date >= t.urgentFrom;
    const left = diffDays(date, t.day);
    const when = left > 1 ? `faltam ${left} dias` : left === 1 ? 'é amanhã' : left === 0 ? 'é hoje' : '';
    return `<div class="alertc ${urgent ? 'urgent' : ''}">
      <div class="alertc-t">${urgent ? '🚨' : '🔔'} ${esc(t.alert || t.text)}</div>
      <div class="alertc-s">${esc(t.text)}${when ? ` · ${dm(t.day)}, ${when}` : ''}</div>
      <div class="alertc-a">
        ${opts.noLink || !t.item ? '' : `<a class="btn ghost small" href="#/item/${t.item}">Ver hospedagem</a>`}
        <button class="btn small" data-act="todo-done" data-id="${t.id}">✓ Já resolvi</button>
      </div></div>`;
  }
  const alertsHtml = (list, opts) => list.map(t => alertCard(t, opts)).join('');
  function viewPendencias() {
    const list = allTodos();
    const item = (t) => `<label class="todo ${state.todos.done[t.id] ? 'done' : ''}"><input type="checkbox" data-act="todo" data-id="${t.id}" ${state.todos.done[t.id] ? 'checked' : ''}><span>${esc(t.text)}</span>${t.id.startsWith('todo') ? '' : `<button class="link danger" data-act="todo-del" data-id="${t.id}">remover</button>`}</label>`;
    return `<div class="todos">${list.filter(t => !state.todos.done[t.id]).map(item).join('')}</div>
      <form class="addrow" data-act="todo-add"><input name="t" placeholder="Nova pendência…" autocomplete="off"><button class="btn">Adicionar</button></form>
      <h2>Concluídas</h2><div class="todos">${list.filter(t => state.todos.done[t.id]).map(item).join('') || '<p class="muted pad">Nenhuma ainda.</p>'}</div>`;
  }

  function viewInfo() {
    return T.info.map(b => `<div class="card"><div class="card-t">${esc(b.title)}</div><ul>${b.lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul></div>`).join('');
  }

  function viewBackup() {
    return `<div class="card"><div class="card-t">Exportar</div><div class="card-s">Gera um arquivo com todos os códigos, notas, pendências e anexos. Mande para o seu irmão (WhatsApp, e-mail, Drive) e guarde uma cópia.</div><button class="btn" data-act="export">Exportar backup</button></div>
      <div class="card"><div class="card-t">Importar</div><div class="card-s">Carrega um backup ou pacote de bilhetes. Junta com o que já está neste aparelho, sem apagar nada; anexos repetidos não duplicam.</div><label class="btn">Escolher arquivo<input type="file" accept="application/json,.json" data-act="import" hidden></label></div>
      <p class="muted pad">⚠︎ O arquivo de backup contém seus códigos de reserva sem criptografia. Compartilhe só com quem viaja com você.</p>`;
  }

  function tipBox() {
    const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    if (standalone) return '';
    return `<a class="card tip" href="#/sobre"><div class="card-t">📱 Instale na tela de início</div><div class="card-s">Assim ele abre sem internet. Toque para ver como.</div></a>`;
  }

  async function viewSobre() {
    const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    let persisted = false, est = null;
    try { persisted = await navigator.storage?.persisted?.(); est = await navigator.storage?.estimate?.(); } catch {}
    const sw = navigator.serviceWorker?.controller ? 'pronto' : 'ainda não (abra de novo com internet)';
    return `<div class="card"><div class="card-t">Status</div><ul>
        <li>Modo offline: <strong>${sw}</strong></li>
        <li>Instalado como app: <strong>${standalone ? 'sim' : 'não'}</strong></li>
        <li>Armazenamento protegido: <strong>${persisted ? 'sim' : 'não garantido'}</strong></li>
        ${est ? `<li>Espaço usado: ${(est.usage / 1048576).toFixed(1)} MB</li>` : ''}
        <li>Dados do roteiro: versão ${esc(T.dataVersion)}</li></ul>
        ${persisted ? '' : '<button class="btn" data-act="persist">Pedir armazenamento protegido</button>'}
        ${deferredInstall ? '<button class="btn" data-act="install">Instalar app</button>' : ''}</div>
      <div class="card"><div class="card-t">iPhone (Safari)</div><ol><li>Abra o link no Safari.</li><li>Toque em Compartilhar (□↑).</li><li>“Adicionar à Tela de Início”.</li><li><strong>Preencha os códigos dentro do app instalado</strong> — no iPhone, os dados do app instalado ficam separados dos do Safari.</li></ol></div>
      <div class="card"><div class="card-t">Android (Chrome)</div><ol><li>Abra o link no Chrome.</li><li>Menu ⋮ → “Instalar app” / “Adicionar à tela inicial”.</li></ol></div>
      <div class="card"><div class="card-t">Antes de embarcar</div><ul><li>Abra o app uma vez sem Wi-Fi para confirmar que funciona offline.</li><li>Faça um backup e mande para o seu irmão.</li><li>Para QR codes de bilhete, anexe como <strong>imagem</strong> (print da tela): abre mais rápido e é mais fácil de escanear.</li></ul></div>`;
  }

  // ---------- item ----------
  let editing = false, snapshot = null;
  async function viewItem(id) {
    const it = byId[id];
    if (!it) return '<p>Item não encontrado.</p>';
    const files = await DB.filesFor(id);
    const codes = codesOf(it);
    const e = ed(id);
    const st = statusOf(it);
    const when = it.kind === 'stay'
      ? `${longDate(it.checkIn)}${it.checkInTime ? ' · ' + hm(it.checkInTime) : ''} → ${longDate(it.checkOut)}${it.checkOutTime ? ' · ' + hm(it.checkOutTime) : ''} · ${it.nights} noites`
      : it.date ? `${longDate(it.date)}${it.time ? ' · ' + hm(it.time) : ''}${it.endTime ? ' → ' + (it.endDate ? longDate(it.endDate) + ' · ' : '') + hm(it.endTime) : ''}` : '';
    const price = it.brl != null ? `${brl(brlOf(it))}${it.eur ? ` (${eur(it.eur)})` : ''}${it.installments ? ' · ' + esc(it.installments) : ''}${it.estimate && !isCommitted(it) ? ' · estimativa' : ''}` : '';

    const codesHtml = editing
      ? `<div class="codes edit">${codes.map((c, i) => `<div class="code-e"><input data-code-label="${i}" value="${esc(c.label)}" placeholder="Nome do campo"><textarea data-code-value="${i}" rows="1" placeholder="Valor">${esc(c.value)}</textarea><button class="icon-btn small" data-act="code-del" data-i="${i}" aria-label="Remover">✕</button></div>`).join('')}
          <button class="btn ghost" data-act="code-add">+ Campo</button></div>
         <label class="lbl">Notas</label><textarea id="notes" rows="4" placeholder="Instruções, observações…">${esc(e.notes || '')}</textarea>
         ${it.kind !== 'doc' ? `<div class="grid2"><div><label class="lbl">Status</label><select id="st">${Object.entries(STATUS).map(([k, [l]]) => `<option value="${k}" ${k === st ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
         ${it.brl != null ? `<div><label class="lbl">Valor real (R$)</label><input id="brl" inputmode="decimal" placeholder="${it.brl.toFixed(2)}" value="${e.brl ?? ''}"></div>` : ''}</div>` : ''}
         <div class="actions"><button class="btn" data-act="save">Salvar</button><button class="btn ghost" data-act="cancel">Cancelar</button></div>`
      : `<div class="codes">${codes.filter(c => c.value).map(c => `<div class="code"><div class="code-l">${esc(c.label)}</div><div class="code-v" data-act="big" data-v="${esc(c.value)}" data-l="${esc(c.label)}">${esc(c.value)}</div><span class="code-b">${/^https?:\/\//.test(c.value) ? `<a class="icon-btn small" href="${esc(c.value)}" target="_blank" rel="noopener" aria-label="Abrir link">↗</a>` : ''}<button class="icon-btn small" data-act="copy" data-v="${esc(c.value)}" aria-label="Copiar">⧉</button></span></div>`).join('') ||
          `<p class="muted">Nenhum código ainda. Toque em <strong>Editar</strong> para preencher${codes.length ? ': ' + codes.map(c => esc(c.label)).join(', ') : ''}.</p>`}</div>
         ${e.notes ? `<div class="notes">${esc(e.notes)}</div>` : ''}
         <button class="btn ghost" data-act="edit">✎ Editar códigos e notas</button>`;

    return `
      ${alertsHtml(T.todos.filter(t => t.item === id && t.alertFrom && !state.todos.done[t.id]), { noLink: true })}
      <section class="item-h">
        <div class="item-ico">${ICON[it.kind]}</div>
        <div><h2 class="item-t">${esc(it.title)}</h2>${it.carrier ? `<div class="muted">${esc(it.carrier)}</div>` : ''}
        ${it.kind !== 'doc' ? `<div class="ev-meta">${chip(st)}</div>` : ''}</div>
      </section>
      ${it.warn ? `<div class="alert">⚠︎ ${esc(it.warn)}</div>` : ''}
      ${when || it.from ? `<div class="card">
        ${when ? `<div class="card-k">Quando</div><div class="card-t">${when}</div>` : ''}
        ${it.from && it.to && it.from !== it.to ? `<div class="card-k">Trecho</div><div class="card-t">${esc(it.from)} → ${esc(it.to)}</div>` : ''}
        ${price ? `<div class="card-k">Valor (2 pessoas)</div><div class="card-t">${price}</div>` : ''}
      </div>` : ''}
      ${!when && price ? `<div class="card"><div class="card-k">Valor (2 pessoas)</div><div class="card-t">${price}</div></div>` : ''}
      <h2>Códigos e reservas</h2>
      ${codesHtml}
      <h2>Bilhetes e comprovantes</h2>
      <div class="files">${files.map(f => `<div class="file">
          <button class="file-open" data-act="open-file" data-id="${f.id}">${f.type.startsWith('image/') ? `<img data-thumb="${f.id}" alt="">` : '<span class="file-pdf">PDF</span>'}<span class="file-n">${esc(f.name)}</span></button>
          <button class="link danger" data-act="del-file" data-id="${f.id}">apagar</button></div>`).join('')}
      </div>
      <label class="btn">📎 Anexar foto, print ou PDF<input type="file" accept="image/*,application/pdf" multiple data-act="attach" data-item="${id}" hidden></label>
      ${it.details?.length ? `<h2>Detalhes</h2><dl class="dl">${it.details.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}
      ${it.notes ? `<p class="muted pad">${esc(it.notes)}</p>` : ''}`;
  }

  // ---------- roteamento ----------
  const TITLES = { hoje: 'Hoje', roteiro: 'Roteiro', passeios: 'Passeios', custos: 'Custos', mais: 'Mais', docs: 'Documentos', pendencias: 'Pendências', info: 'Informações', backup: 'Backup', sobre: 'Instalação e offline' };
  const TAB_OF = { docs: 'mais', pendencias: 'mais', info: 'mais', backup: 'mais', sobre: 'mais', dia: 'roteiro', item: null };
  const objectURLs = [];

  async function render() {
    const [, route = 'hoje', arg] = (location.hash || '#/hoje').split('/');
    objectURLs.splice(0).forEach(u => URL.revokeObjectURL(u));
    let html;
    switch (route) {
      case 'hoje': html = viewHoje(); break;
      case 'dia': html = viewDia(arg); break;
      case 'roteiro': html = viewRoteiro(); break;
      case 'passeios': html = viewPasseios(); break;
      case 'custos': html = viewCustos(); break;
      case 'mais': html = viewMais(); break;
      case 'docs': html = viewDocs(); break;
      case 'pendencias': html = viewPendencias(); break;
      case 'info': html = viewInfo(); break;
      case 'backup': html = viewBackup(); break;
      case 'sobre': html = await viewSobre(); break;
      case 'item': html = await viewItem(arg); break;
      default: html = viewHoje();
    }
    const view = $('#view');
    view.innerHTML = html;
    const isRoot = ['hoje', 'roteiro', 'passeios', 'custos', 'mais'].includes(route);
    $('#back').hidden = isRoot;
    $('#top-title').textContent = route === 'item' ? (byId[arg]?.title || '') : route === 'dia' ? 'Dia' : (TITLES[route] || T.title);
    $('#top-sub').textContent = isRoot ? `${dm(T.start)} → ${dm(T.end)} · ${T.travelers} viajantes` : '';
    const tab = route in TAB_OF ? TAB_OF[route] : route;
    document.querySelectorAll('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === tab));
    const nAlerts = openAlerts().length;
    const hojeTab = $('#tabs a[data-tab="hoje"]');
    hojeTab.classList.toggle('has-alert', nAlerts > 0);
    hojeTab.dataset.count = nAlerts || '';
    if (route === 'item') loadThumbs();
    // durante a viagem, rola até o próximo deslocamento — a não ser que haja alerta, que precisa ficar visível no topo
    if (route === 'hoje' && todayStr() >= T.start && todayStr() <= T.end && !$('.alertc')) $('.ev.next')?.scrollIntoView({ block: 'center' });
  }

  async function loadThumbs() {
    for (const img of document.querySelectorAll('img[data-thumb]')) {
      const f = await DB.getFile(img.dataset.thumb);
      if (!f) continue;
      const u = URL.createObjectURL(new Blob([f.data], { type: f.type }));
      objectURLs.push(u); img.src = u;
    }
  }

  // ---------- overlay ----------
  function showOverlay(html, cls = '') {
    const o = $('#overlay');
    o.className = cls; o.innerHTML = `<button class="ov-close" data-act="close-ov" aria-label="Fechar">✕</button>${html}`;
    o.hidden = false;
  }
  function closeOverlay() {
    const o = $('#overlay');
    o.querySelectorAll('[data-url]').forEach(x => URL.revokeObjectURL(x.dataset.url));
    o.hidden = true; o.innerHTML = '';
  }

  // ---------- PDF dentro do app (pdf.js, guardado para uso offline) ----------
  let pdfjsP;
  function loadPdfjs() {
    if (!pdfjsP) pdfjsP = import(new URL('vendor/pdfjs/pdf.min.mjs', location.href).href).then(m => {
      m.GlobalWorkerOptions.workerSrc = new URL('vendor/pdfjs/pdf.worker.min.mjs', location.href).href;
      return m;
    }).catch(e => { pdfjsP = null; throw e; });
    return pdfjsP;
  }
  async function showPdf(f) {
    const u = URL.createObjectURL(new Blob([f.data], { type: 'application/pdf' }));
    showOverlay(`<div class="ov-title">${esc(f.name)}</div><div class="pdf-pages" id="pdfp" data-act="pdf-zoom"><p>Abrindo…</p></div>
      <p class="ov-hint">Toque no bilhete para ampliar o QR code. Aumente o brilho da tela para escanear.</p>
      <a class="btn ghost ov-ext" href="${u}" data-url="${u}" target="_blank" rel="noopener">Abrir fora do app</a>`, 'light pdf');
    const box = $('#pdfp');
    try {
      const pdfjs = await loadPdfjs();
      const doc = await pdfjs.getDocument({ data: new Uint8Array(f.data.slice(0)), isEvalSupported: false }).promise;
      box.innerHTML = '';
      const cssW = box.clientWidth;
      for (let n = 1; n <= doc.numPages; n++) {
        if ($('#overlay').hidden) break;
        const page = await doc.getPage(n);
        const base = page.getViewport({ scale: 1 });
        const scale = Math.min(2400, cssW * Math.min(3, window.devicePixelRatio || 1) * 2.5) / base.width;
        const vp = page.getViewport({ scale });
        const c = document.createElement('canvas');
        c.width = Math.floor(vp.width); c.height = Math.floor(vp.height);
        box.appendChild(c);
        await page.render({ canvas: c, viewport: vp }).promise;
      }
    } catch (e) {
      box.innerHTML = `<p>Não foi possível mostrar o PDF aqui (${esc(e.message)}). Use “Abrir fora do app”.</p>`;
    }
  }

  let toastT;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200); }

  // ---------- ações ----------
  function collectEdits(id) {
    const labels = [...document.querySelectorAll('[data-code-label]')].map(x => x.value.trim());
    const values = [...document.querySelectorAll('[data-code-value]')].map(x => x.value.trim());
    const codes = labels.map((l, i) => ({ label: l || 'Campo', value: values[i] || '' }));
    const e = { ...ed(id), codes, notes: $('#notes')?.value.trim() || '' };
    if ($('#st')) e.status = $('#st').value === byId[id].status ? undefined : $('#st').value;
    if ($('#brl')) { const v = $('#brl').value.replace(/\./g, '').replace(',', '.').trim(); e.brl = v === '' || isNaN(Number(v)) ? undefined : Number(v); }
    return e;
  }

  async function onClick(ev) {
    const el = ev.target.closest('[data-act]');
    if (!el || el.tagName === 'INPUT' || el.tagName === 'FORM') return;
    const act = el.dataset.act;
    const itemId = location.hash.split('/')[2];
    switch (act) {
      case 'edit': editing = true; snapshot = JSON.stringify(state.edits[itemId] ?? null); render(); break;
      case 'cancel': { const s = JSON.parse(snapshot); if (s) state.edits[itemId] = s; else delete state.edits[itemId]; editing = false; render(); break; }
      case 'save':
        state.edits[itemId] = collectEdits(itemId); await save(); editing = false; toast('Salvo no aparelho'); render(); break;
      case 'code-add': {
        state.edits[itemId] = collectEdits(itemId); state.edits[itemId].codes.push({ label: '', value: '' }); render();
        setTimeout(() => { const l = document.querySelectorAll('[data-code-label]'); l[l.length - 1]?.focus(); }, 30); break;
      }
      case 'code-del': {
        const e = collectEdits(itemId); e.codes.splice(Number(el.dataset.i), 1); state.edits[itemId] = e; render(); break;
      }
      case 'copy':
        try { await navigator.clipboard.writeText(el.dataset.v); toast('Copiado'); } catch { toast('Não foi possível copiar'); }
        break;
      case 'big':
        showOverlay(`<div class="big"><div class="big-l">${esc(el.dataset.l)}</div><div class="big-v">${esc(el.dataset.v)}</div></div>`, 'light'); break;
      case 'open-file': {
        const f = await DB.getFile(el.dataset.id); if (!f) break;
        if (f.type.startsWith('image/')) {
          const u = URL.createObjectURL(new Blob([f.data], { type: f.type }));
          showOverlay(`<img class="ov-img" src="${u}" data-url="${u}" alt="">`, 'light');
        } else showPdf(f);
        break;
      }
      case 'del-file':
        if (confirm('Apagar este anexo do aparelho?')) { await DB.deleteFile(el.dataset.id); await refreshCounts(); render(); }
        break;
      case 'close-ov': closeOverlay(); break;
      case 'todo-done':
        state.todos.done[el.dataset.id] = true; await save(); toast('Marcado como resolvido'); render(); break;
      case 'pdf-zoom': el.classList.toggle('zoom'); break;
      case 'todo-del':
        ev.preventDefault();
        state.todos.custom = state.todos.custom.filter(t => t.id !== el.dataset.id); delete state.todos.done[el.dataset.id]; await save(); render(); break;
      case 'export': exportBackup(); break;
      case 'persist': {
        const ok = await navigator.storage?.persist?.(); toast(ok ? 'Armazenamento protegido ativado' : 'O navegador não concedeu (instale o app e tente de novo)'); render(); break;
      }
      case 'install': if (deferredInstall) { deferredInstall.prompt(); deferredInstall = null; } break;
    }
  }

  async function onChange(ev) {
    const el = ev.target;
    const act = el.dataset.act;
    if (act === 'todo') { if (el.checked) state.todos.done[el.dataset.id] = true; else delete state.todos.done[el.dataset.id]; await save(); render(); }
    if (act === 'attach') {
      const files = [...el.files];
      for (const file of files) {
        const data = await file.arrayBuffer();
        await DB.addFile({ id: uid(), itemId: el.dataset.item, name: file.name, type: file.type || 'application/octet-stream', size: file.size, data, added: Date.now() });
      }
      await refreshCounts(); askPersist(); toast(`${files.length} anexo(s) salvo(s)`); render();
    }
    if (act === 'import' && el.files[0]) importBackup(el.files[0]);
  }

  async function onSubmit(ev) {
    const f = ev.target;
    if (f.dataset.act === 'todo-add') {
      ev.preventDefault();
      const t = f.t.value.trim(); if (!t) return;
      state.todos.custom.push({ id: 'c' + uid(), text: t }); await save(); render();
    }
  }

  // ---------- backup ----------
  const toB64 = (buf) => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result.split(',')[1]); fr.readAsDataURL(new Blob([buf])); });
  const fromB64 = (s) => { const bin = atob(s); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; };

  async function exportBackup() {
    toast('Gerando backup…');
    const files = await DB.allFiles();
    const out = { app: 'eurotrip2027', format: 1, exported: new Date().toISOString(), state, files: [] };
    for (const f of files) out.files.push({ ...f, data: await toB64(f.data) });
    const name = `eurotrip2027-backup-${todayStr()}.json`;
    const file = new File([JSON.stringify(out)], name, { type: 'application/json' });
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Backup Eurotrip 2027' }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const u = URL.createObjectURL(file);
    const a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 5000);
  }

  // Junta o arquivo importado com o que já existe no aparelho: nada digitado aqui é apagado.
  function mergeState(inc) {
    for (const [id, e] of Object.entries(inc.edits || {})) {
      const it = byId[id]; if (!it) continue;
      const cur = state.edits[id] || {};
      const codes = codesOf(it).map(c => ({ ...c }));
      for (const c of e.codes || []) {
        if (!c.value) continue;
        const m = codes.find(x => x.label === c.label);
        if (m) m.value = c.value; else codes.push({ label: c.label, value: c.value });
      }
      let notes = cur.notes || '';
      if (e.notes && !notes.includes(e.notes)) notes = notes ? notes + '\n\n' + e.notes : e.notes;
      if (e.replaceNotes) notes = e.notes || '';
      state.edits[id] = { ...cur, codes, notes };
      if (e.status) state.edits[id].status = e.status;
      if (e.brl != null) state.edits[id].brl = e.brl;
    }
    if (inc.todos) {
      Object.assign(state.todos.done, inc.todos.done || {});
      for (const c of inc.todos.custom || []) if (!state.todos.custom.some(x => x.id === c.id)) state.todos.custom.push(c);
    }
  }

  async function importBackup(file) {
    try {
      const data = JSON.parse(await file.text());
      if (data.app !== 'eurotrip2027') throw new Error('Arquivo não é um backup deste app');
      const when = new Date(data.exported).toLocaleString('pt-BR');
      if (!confirm(`Importar ${data.label || 'backup'} de ${when}?\nOs códigos e notas do arquivo são juntados aos deste aparelho (nada é apagado). ${data.files.length} anexo(s); os repetidos não duplicam.`)) return;
      mergeState(data.state || {});
      await save();
      for (const f of data.files) await DB.addFile({ ...f, data: fromB64(f.data) });
      await refreshCounts(); toast('Backup importado'); location.hash = '#/hoje';
    } catch (e) { alert('Falha ao importar: ' + e.message); }
  }

  let asked = false;
  function askPersist() { if (!asked && navigator.storage?.persist) { asked = true; navigator.storage.persist(); } }

  // ---------- inicialização ----------
  let deferredInstall = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredInstall = e; });

  async function init() {
    try { const s = await DB.get('state'); if (s) state = { edits: {}, todos: { done: {}, custom: [] }, ...s }; } catch (e) { toast('Armazenamento indisponível'); }
    await refreshCounts().catch(() => {});
    document.addEventListener('click', onClick);
    document.addEventListener('change', onChange);
    document.addEventListener('submit', onSubmit);
    $('#back').addEventListener('click', () => history.length > 1 ? history.back() : (location.hash = '#/hoje'));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#overlay').hidden) closeOverlay(); });
    window.addEventListener('hashchange', () => { editing = false; closeOverlay(); render(); window.scrollTo(0, 0); });
    const dot = $('#offline-dot');
    const upd = () => { dot.className = navigator.serviceWorker?.controller ? 'ready' : ''; dot.title = navigator.serviceWorker?.controller ? 'Pronto para uso offline' : 'Modo offline ainda não ativo'; };
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(upd).catch(() => {});
      // Nova versão publicada: recarrega uma vez para mostrar o roteiro atualizado (dados do aparelho são mantidos).
      const hadController = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        upd();
        if (hadController && !editing && $('#overlay').hidden) location.reload();
      });
    }
    upd();
    render();
  }
  init();
})();
