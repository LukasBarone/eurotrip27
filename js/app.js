(() => {
  'use strict';
  const T = window.TRIP;
  const ITEMS = T.items;
  const byId = Object.fromEntries(ITEMS.map(i => [i.id, i]));

  // ---------- utilidades ----------
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const WD = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  const WDL = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const parse = (d) => { const [y, m, dd] = d.split('-').map(Number); return new Date(Date.UTC(y, m - 1, dd)); };
  const iso = (dt) => dt.toISOString().slice(0, 10);
  const addDays = (d, n) => { const x = parse(d); x.setUTCDate(x.getUTCDate() + n); return iso(x); };
  const dm = (d) => d.slice(8, 10) + '/' + d.slice(5, 7);
  const dayLabel = (d) => `${WD[parse(d).getUTCDay()]}, ${Number(d.slice(8, 10))} ${MES[Number(d.slice(5, 7)) - 1]}`;
  const longDate = (d) => `${WDL[parse(d).getUTCDay()]}, ${Number(d.slice(8, 10))} de ${MES[Number(d.slice(5, 7)) - 1]}`;
  // ?hoje=AAAA-MM-DD simula outra data (só para testar)
  const FAKE_TODAY = /^\d{4}-\d{2}-\d{2}$/.test(new URLSearchParams(location.search).get('hoje') || '') ? new URLSearchParams(location.search).get('hoje') : null;
  const todayStr = () => { if (FAKE_TODAY) return FAKE_TODAY; const n = new Date(); return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`; };
  const nowHM = () => { if (FAKE_TODAY) return '00:00'; const n = new Date(); return `${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}`; };
  const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);
  const DAYS = []; for (let d = T.start; d <= T.end; d = addDays(d, 1)) DAYS.push(d);
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  // ---------- ícones (traço simples, herdam a cor do texto) ----------
  const IC = {
    flight: '<path d="M12 2.5c.9 0 1.5.8 1.5 1.8V9l7.5 4.5v2L13.5 13v5l2.5 2v1.5L12 20.5l-4 1V20l2.5-2v-5L3 15.5v-2L10.5 9V4.3c0-1 .6-1.8 1.5-1.8z"/>',
    train: '<rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 10.5h14M8.5 21l1.5-4M15.5 21 14 17"/><path d="M9 13.8h.01M15 13.8h.01" stroke-width="2.4"/>',
    stay: '<path d="M3 19V6M3 15h18v4M21 15v-3a3 3 0 0 0-3-3h-7v6"/><circle cx="7" cy="12" r="1.6"/>',
    stop: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.4"/>',
    activity: '<path d="M3 8a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v2.4a1.6 1.6 0 0 0 0 3.2V16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-2.4a1.6 1.6 0 0 0 0-3.2z"/><path d="M15 7.5v9" stroke-dasharray="1.6 2.2"/>',
    daytrip: '<path d="M2.5 19.5 9 8.5l4 6.5 2.5-3.5 6 8z"/>',
    doc: '<path d="M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5"/>',
    warn: '<path d="M12 3.8 2.8 20h18.4z"/><path d="M12 10v4.5M12 17.3v.01"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>',
    check: '<path d="M4.5 12.5l5 5L20 7"/>',
    clip: '<path d="M20 11.5 12 19.5a5 5 0 0 1-7-7l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7L9.7 17.2a1.7 1.7 0 0 1-2.4-2.4L15 7"/>'
  };
  const icon = (k, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${IC[k] || IC.stop}</svg>`;

  // ---------- estado local ----------
  let state = { edits: {}, todos: { done: {}, custom: [] } };
  let fileCounts = {};
  const save = () => DB.set('state', state).catch(e => toast('Erro ao salvar: ' + e.message));
  const ed = (id) => state.edits[id] || {};
  // aviso do item some quando a pendência ligada a ele é marcada como resolvida
  const warnOf = (it) => (it.warn && !(it.warnTodo && state.todos.done[it.warnTodo])) ? it.warn : '';

  function codesOf(it) {
    const e = ed(it.id);
    if (e.codes) return e.codes;
    const labels = it.fields || T.fieldTemplates[it.kind] || [];
    return labels.map(l => ({ label: l, value: '' }));
  }
  const filledCodes = (it) => codesOf(it).filter(c => c.value && c.value.trim());
  const addressOf = (it) => it.address || (filledCodes(it).find(c => /endere/i.test(c.label)) || {}).value || '';

  async function refreshCounts() {
    const all = await DB.allFiles();
    fileCounts = {};
    all.forEach(f => { fileCounts[f.itemId] = (fileCounts[f.itemId] || 0) + 1; });
  }

  // ---------- linha do tempo ----------
  const isOuting = (it) => it.kind === 'activity' || it.kind === 'daytrip';
  function stayFor(d) { return ITEMS.find(i => i.kind === 'stay' && i.checkIn <= d && d < i.checkOut); }
  function dayRoute(d) {
    if (d === T.start) return 'São Paulo, voo noturno';
    if (d === T.end) return 'Chegada em São Paulo';
    const a = stayFor(addDays(d, -1))?.city, b = stayFor(d)?.city;
    if (!b) return a ? `${a}, voo noturno` : '';
    return a && a !== b ? `${a} → ${b}` : b;
  }
  // Deslocamentos e hospedagem do dia; passeios ficam numa lista à parte.
  function eventsOn(d, { outings = false } = {}) {
    const ev = [];
    for (const it of ITEMS) {
      if (it.kind === 'doc') continue;
      if (isOuting(it) !== outings) continue;
      if (it.kind === 'stay') {
        if (it.checkOut === d) ev.push({ it, time: it.checkOutTime, sort: '00:01' });
        if (it.checkIn === d) ev.push({ it, time: it.checkInTime, sort: '23:59', checkin: true });
        continue;
      }
      if (it.date === d) ev.push({ it, time: it.time, sort: it.time || '06:00' });
      if (it.endDate === d) ev.push({ it, time: it.endTime, sort: it.endTime, arrival: true });
    }
    return ev.sort((a, b) => (a.sort || '').localeCompare(b.sort || ''));
  }
  // Próximo compromisso a partir de agora (pula chegadas e check-outs sem hora)
  function nextEvent() {
    const t = todayStr(), now = nowHM();
    for (const d of DAYS) {
      if (d < t) continue;
      const evs = [...eventsOn(d), ...eventsOn(d, { outings: true }).filter(e => e.it.kind === 'activity')]
        .sort((a, b) => (a.sort || '').localeCompare(b.sort || ''));
      for (const e of evs) {
        if (e.arrival) continue;
        if (e.it.kind === 'stay' && !e.checkin && !e.time) continue;
        if (d === t && e.time && e.time < now) continue;
        return { d, e };
      }
    }
    return null;
  }
  const routeTitle = (it) => it.title.replace(/^(Trem|Voo) /, '');

  // ---------- componentes ----------
  function row(e) {
    const it = e.it;
    const w = warnOf(it), files = fileCounts[it.id] || 0;
    let title, sub = it.carrier || '', time = `<b>${esc(e.time || '')}</b>`;
    if (it.kind === 'stay') {
      title = e.checkin ? `Check-in em ${it.city}` : `Check-out de ${it.city}`;
      sub = it.title;
      time = e.time ? `<small>${e.checkin ? 'a partir' : 'até'}</small><b>${esc(e.time)}</b>` : '';
    } else if (e.arrival) {
      title = `Chegada em ${it.to}`;
    } else if (it.kind === 'stop') {
      title = it.title; sub = '';
      if (it.endTime) time += `<small>até ${esc(it.endTime)}</small>`;
    } else if (isOuting(it)) {
      title = it.title; sub = it.city || it.to || '';
    } else {
      title = routeTitle(it);
      if (it.endTime && !it.endDate) time += `<small>→ ${esc(it.endTime)}</small>`;
    }
    const showTags = !e.arrival && !(it.kind === 'stay' && !e.checkin);
    const tags = showTags ? [
      w ? `<span class="tag warn">${icon('warn')}Atenção</span>` : '',
      files ? `<span class="tag">${icon('clip')}${it.kind === 'stay' ? 'Reserva' : 'Bilhete'}</span>` : ''
    ].join('') : '';
    return `<a class="row k-${it.kind}${e.arrival ? ' arr' : ''}" href="#/item/${it.id}">
      <span class="row-time">${time}</span>
      <span class="row-ico">${icon(it.kind)}</span>
      <span class="row-body"><span class="row-t">${esc(title)}</span>${sub ? `<span class="row-s">${esc(sub)}</span>` : ''}${tags ? `<span class="tags">${tags}</span>` : ''}</span>
    </a>`;
  }

  // Quadro amarelo do próximo compromisso, no estilo das placas de partida das estações
  function board(n) {
    const { d, e } = n, it = e.it, t = todayStr();
    const left = diffDays(t, d);
    const when = left === 0 ? 'Hoje' : left === 1 ? 'Amanhã' : `${longDate(d)}, daqui a ${left} dias`;
    let dest, lines = [];
    if (it.kind === 'stay') {
      dest = `${e.checkin ? 'Check-in' : 'Check-out'} em ${it.city}`;
      lines = [it.title, addressOf(it)];
    } else if (it.kind === 'activity') {
      dest = it.title; lines = [addressOf(it) || it.city];
    } else if (it.kind === 'stop') {
      dest = it.title; lines = [it.endTime ? `até ${it.endTime}` : ''];
    } else {
      dest = it.to;
      lines = [`saindo de ${it.from}`, [it.carrier, it.endTime ? `chega ${it.endDate ? dm(it.endDate) + ' ' : ''}${it.endTime}` : ''].filter(Boolean).join(', ')];
    }
    const files = fileCounts[it.id] || 0;
    return `<section class="board" aria-label="Próximo">
      <div class="board-when">${esc(when)}</div>
      <div class="board-main"><span class="board-time">${esc(e.time || '··:··')}</span><span class="board-dest">${esc(dest)}</span></div>
      ${lines.filter(Boolean).map(l => `<div class="board-sub">${esc(l)}</div>`).join('')}
      ${warnOf(it) ? `<div class="board-warn">${icon('warn')}${esc(warnOf(it))}</div>` : ''}
      <div class="board-a">
        ${files ? `<button class="btn ink" data-act="open-first" data-item="${it.id}">${icon('activity')}${files > 1 ? 'Ver bilhetes' : (it.kind === 'stay' ? 'Abrir reserva' : 'Abrir bilhete')}</button>` : ''}
        <a class="btn line" href="#/item/${it.id}">Detalhes</a>
      </div>
    </section>`;
  }

  // ---------- alertas: pendências com data que ainda não foram marcadas ----------
  const allTodos = () => [...T.todos, ...state.todos.custom];
  const pendingTodos = () => allTodos().filter(t => !state.todos.done[t.id]);
  const openAlerts = (date = todayStr()) => T.todos.filter(t => t.alertFrom && !state.todos.done[t.id] && date >= t.alertFrom && date <= t.day);
  function alertCard(t, opts = {}) {
    const date = todayStr();
    const urgent = date >= t.urgentFrom;
    const left = diffDays(date, t.day);
    const when = left > 1 ? `Faltam ${left} dias.` : left === 1 ? 'É amanhã.' : left === 0 ? 'É hoje.' : '';
    return `<div class="alert ${urgent ? 'urgent' : ''}" role="alert">
      <div class="alert-t">${icon('warn')}<span>${esc(t.alert || t.text)}</span></div>
      <div class="alert-a">
        <span class="alert-s">${when}</span>
        ${opts.noLink || !t.item ? '' : `<a class="btn line" href="#/item/${t.item}">Hospedagem</a>`}
        <button class="btn solid" data-act="todo-done" data-id="${t.id}">${icon('check')}Já resolvi</button>
      </div></div>`;
  }
  const alertsHtml = (list, opts) => list.map(t => alertCard(t, opts)).join('');

  // ---------- telas ----------
  function viewHoje() {
    const t = todayStr();
    if (t > T.end) return `<p class="lead">Viagem concluída. Bem-vindos de volta.</p>` + viewRoteiro();
    const n = nextEvent();
    const alerts = openAlerts();
    if (t < T.start) {
      const attention = ITEMS.filter(i => warnOf(i) && !alerts.some(a => a.item === i.id)).sort((a, b) => (a.date || a.checkIn).localeCompare(b.date || b.checkIn));
      const pend = pendingTodos().length;
      return `
        ${alertsHtml(alerts)}
        ${n ? board(n) : ''}
        ${attention.length ? `<h2>Precisa de atenção</h2><div class="panel">${attention.map(i => `<a class="att" href="#/item/${i.id}">
          <span class="row-ico">${icon(i.kind)}</span>
          <span class="row-body"><span class="row-t">${esc(i.kind === 'stay' ? i.city + ', ' + i.title : routeTitle(i))}</span><span class="att-w">${esc(warnOf(i))}</span></span>
          <span class="att-d">${esc(dm(i.date || i.checkIn))}</span></a>`).join('')}</div>` : ''}
        <a class="pill" href="#/pendencias"><span>Pendências</span><b>${pend} em aberto</b></a>
        ${tipBox()}`;
    }
    return alertsHtml(alerts.filter(a => a.day !== t)) + (n ? board(n) : '') + viewDia(t);
  }

  function viewDia(d) {
    const idx = DAYS.indexOf(d);
    if (idx < 0) return '<p class="lead">Dia fora da viagem.</p>';
    const isToday = d === todayStr();
    const evs = eventsOn(d), outs = eventsOn(d, { outings: true });
    const tonight = stayFor(d);
    const prev = DAYS[idx - 1], next = DAYS[idx + 1];
    const nextEvs = next ? eventsOn(next) : [];
    const firstNext = nextEvs.find(e => e.time && !e.arrival) || nextEvs[0];
    return `
      <div class="daynav">
        ${prev ? `<a class="nav-btn" href="#/dia/${prev}" aria-label="Dia anterior">${icon('left')}</a>` : '<span class="nav-btn"></span>'}
        <div class="daynav-t"><strong>${isToday ? 'Hoje, ' : ''}${esc(longDate(d))}</strong><span>Dia ${idx + 1} de ${DAYS.length}. ${esc(dayRoute(d))}</span></div>
        ${next ? `<a class="nav-btn" href="#/dia/${next}" aria-label="Próximo dia">${icon('right')}</a>` : '<span class="nav-btn"></span>'}
      </div>
      ${alertsHtml(T.todos.filter(t => t.day === d && t.alertFrom && !state.todos.done[t.id]))}
      ${evs.length ? `<div class="panel">${evs.map(row).join('')}</div>` : `<p class="lead">Nenhum deslocamento. Dia livre em ${esc(tonight?.city || dayRoute(d))}.</p>`}
      ${outs.length ? `<h2>Passeios</h2><div class="panel">${outs.map(row).join('')}</div>` : ''}
      ${tonight ? `<a class="sleep" href="#/item/${tonight.id}"><span class="row-ico">${icon('stay')}</span><span><small>Dormir em ${esc(tonight.city)}</small><b>${esc(tonight.title)}</b></span></a>` : ''}
      ${next ? `<a class="tomorrow" href="#/dia/${next}"><small>Amanhã, ${esc(dayLabel(next))}</small><span>${firstNext ? esc(`${firstNext.time ? firstNext.time + '  ' : ''}${firstNext.it.kind === 'stay' ? (firstNext.checkin ? 'Check-in em ' : 'Check-out de ') + firstNext.it.city : routeTitle(firstNext.it)}`) : 'Sem deslocamentos'}</span>${icon('right')}</a>` : ''}`;
  }

  function viewRoteiro() {
    const t = todayStr();
    return DAYS.map((d) => {
      const evs = [...eventsOn(d), ...eventsOn(d, { outings: true })];
      return `<section class="day ${d === t ? 'today' : ''}" id="d-${d}">
        <a class="day-h" href="#/dia/${d}"><span class="day-d">${esc(dayLabel(d))}</span><span class="day-c">${esc(dayRoute(d))}</span>${d === t ? '<span class="day-now">hoje</span>' : ''}</a>
        ${evs.length ? `<div class="panel">${evs.map(row).join('')}</div>` : ''}
      </section>`;
    }).join('');
  }

  function viewMais() {
    const link = (h, t, s) => `<a href="${h}"><span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span>${icon('right')}</a>`;
    return `<div class="panel menu">
      ${link('#/pendencias', 'Pendências', `${pendingTodos().length} em aberto`)}
      ${link('#/docs', 'Documentos e contatos', 'Passaportes, seguro, emergência')}
      ${link('#/info', 'Informações úteis', 'Estações, moedas, entrada na Europa')}
      ${link('#/backup', 'Backup e bilhetes', 'Importar o pacote de bilhetes, mandar para o seu irmão')}
      ${link('#/sobre', 'Instalação e uso offline', '')}
    </div>`;
  }

  function viewDocs() {
    return `<div class="panel">${ITEMS.filter(i => i.kind === 'doc').map(d => {
      const n = filledCodes(d).length + (fileCounts[d.id] || 0);
      return `<a class="row" href="#/item/${d.id}"><span class="row-ico">${icon('doc')}</span><span class="row-body"><span class="row-t">${esc(d.title)}</span><span class="row-s">${n ? `${n} item(ns) salvo(s)` : 'Vazio'}</span></span></a>`;
    }).join('')}</div>
      <p class="note">O que você digitar ou anexar aqui fica só neste aparelho. Não guarde senhas nem números completos de cartão.</p>`;
  }

  function viewPendencias() {
    const list = allTodos();
    const item = (t) => `<label class="todo ${state.todos.done[t.id] ? 'done' : ''}"><input type="checkbox" data-act="todo" data-id="${t.id}" ${state.todos.done[t.id] ? 'checked' : ''}><span>${esc(t.text)}</span>${t.id.startsWith('todo') ? '' : `<button class="link danger" data-act="todo-del" data-id="${t.id}">Remover</button>`}</label>`;
    const done = list.filter(t => state.todos.done[t.id]);
    return `<div class="panel">${list.filter(t => !state.todos.done[t.id]).map(item).join('') || '<p class="lead">Tudo resolvido.</p>'}</div>
      <form class="addrow" data-act="todo-add"><input name="t" placeholder="Nova pendência" autocomplete="off"><button class="btn solid">Adicionar</button></form>
      ${done.length ? `<h2>Resolvidas</h2><div class="panel">${done.map(item).join('')}</div>` : ''}`;
  }

  function viewInfo() {
    return T.info.map(b => `<h2>${esc(b.title)}</h2><div class="panel text"><ul>${b.lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul></div>`).join('');
  }

  function viewBackup() {
    return `<h2>Importar</h2><div class="panel text"><p>Carrega o pacote de bilhetes ou um backup. Junta com o que já está neste aparelho, sem apagar nada; anexos repetidos não duplicam.</p><label class="btn solid">Escolher arquivo<input type="file" accept="application/json,.json" data-act="import" hidden></label></div>
      <h2>Exportar</h2><div class="panel text"><p>Gera um arquivo com códigos, notas, pendências e anexos deste aparelho. Mande para o seu irmão e guarde uma cópia.</p><button class="btn line" data-act="export">Exportar backup</button></div>
      <p class="note">O arquivo contém os códigos de reserva sem criptografia. Compartilhe só com quem viaja com você.</p>`;
  }

  function tipBox() {
    const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    if (standalone) return '';
    return `<a class="pill quiet" href="#/sobre"><span>Instale na tela de início para abrir sem internet</span>${icon('right')}</a>`;
  }

  async function viewSobre() {
    const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    let persisted = false, est = null;
    try { persisted = await navigator.storage?.persisted?.(); est = await navigator.storage?.estimate?.(); } catch {}
    const sw = navigator.serviceWorker?.controller ? 'pronto' : 'ainda não (abra de novo com internet)';
    return `<h2>Status</h2><div class="panel text"><ul>
        <li>Modo offline: <strong>${sw}</strong></li>
        <li>Instalado como app: <strong>${standalone ? 'sim' : 'não'}</strong></li>
        <li>Armazenamento protegido: <strong>${persisted ? 'sim' : 'não garantido'}</strong></li>
        ${est ? `<li>Espaço usado: ${(est.usage / 1048576).toFixed(1)} MB</li>` : ''}
        <li>Dados do roteiro: versão ${esc(T.dataVersion)}</li></ul>
        ${persisted ? '' : '<button class="btn line" data-act="persist">Pedir armazenamento protegido</button>'}
        ${deferredInstall ? '<button class="btn solid" data-act="install">Instalar app</button>' : ''}</div>
      <h2>iPhone (Safari)</h2><div class="panel text"><ol><li>Abra o link no Safari.</li><li>Toque em Compartilhar (□↑).</li><li>Escolha “Adicionar à Tela de Início”.</li><li><strong>Importe os bilhetes dentro do app instalado</strong>: no iPhone, os dados do app instalado ficam separados dos do Safari.</li></ol></div>
      <h2>Android (Chrome)</h2><div class="panel text"><ol><li>Abra o link no Chrome.</li><li>Menu ⋮, depois “Instalar app” ou “Adicionar à tela inicial”.</li></ol></div>
      <h2>Antes de embarcar</h2><div class="panel text"><ul><li>Abra o app uma vez sem Wi-Fi para confirmar que funciona offline.</li><li>Faça um backup e mande para o seu irmão.</li></ul></div>`;
  }

  // ---------- item ----------
  // Detalhes que não ajudam durante a viagem (preço, tarifa, compra) ficam de fora
  const HIDE_DETAIL = /^(valor|valor no bilhete|tarifa|comprado em|cancelamento|cancelamento grátis|alteração|pagamento|custo|duração total|bordo)$/i;
  let editing = false, snapshot = null;
  async function viewItem(id) {
    const it = byId[id];
    if (!it) return '<p class="lead">Item não encontrado.</p>';
    const files = await DB.filesFor(id);
    const codes = codesOf(it);
    const e = ed(id);
    const alerts = T.todos.filter(t => t.item === id && t.alertFrom && !state.todos.done[t.id]);
    const w = alerts.length ? '' : warnOf(it);
    const addr = addressOf(it);
    const mapLink = addr ? `<a class="addr" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addr)}" target="_blank" rel="noopener">${icon('stop')}<span>${esc(addr)}</span>${icon('ext')}</a>` : '';

    let head = '';
    if (it.kind === 'stay') {
      head = `<div class="tt">
          <div><small>Check-in</small><b>${esc(it.checkInTime || '—')}</b><span>${esc(longDate(it.checkIn))}</span></div>
          <div class="tt-mid">${it.nights} noites</div>
          <div class="r"><small>Check-out</small><b>${esc(it.checkOutTime || '—')}</b><span>${esc(longDate(it.checkOut))}</span></div>
        </div>${mapLink}`;
    } else if (it.kind === 'flight' || it.kind === 'train' || it.kind === 'stop') {
      head = `<div class="tt">
          <div><small>${it.kind === 'stop' ? 'Chega' : 'Sai'}</small><b>${esc(it.time || '—')}</b><span>${esc(it.from || '')}</span></div>
          <div class="tt-mid"><i></i></div>
          <div class="r"><small>${it.kind === 'stop' ? 'Sai' : 'Chega'}</small><b>${esc(it.endTime || '—')}</b><span>${esc(it.kind === 'stop' ? '' : it.to || '')}</span></div>
        </div>
        <p class="tt-date">${esc(longDate(it.date))}${it.endDate ? `, chegada ${esc(longDate(it.endDate))}` : ''}</p>`;
    } else if (it.date) {
      head = `<div class="tt one"><div><small>${esc(longDate(it.date))}</small><b>${esc(it.time || 'Dia todo')}</b></div></div>${mapLink}`;
    }

    const codesHtml = editing
      ? `<div class="codes edit">${codes.map((c, i) => `<div class="code-e"><input data-code-label="${i}" value="${esc(c.label)}" placeholder="Nome do campo"><textarea data-code-value="${i}" rows="1" placeholder="Valor">${esc(c.value)}</textarea><button class="nav-btn small" data-act="code-del" data-i="${i}" aria-label="Remover campo">✕</button></div>`).join('')}
          <button class="btn line" data-act="code-add">Adicionar campo</button></div>
         <label class="lbl" for="notes">Notas</label><textarea id="notes" rows="4" placeholder="Instruções, observações">${esc(e.notes || '')}</textarea>
         <div class="actions"><button class="btn solid" data-act="save">Salvar</button><button class="btn line" data-act="cancel">Cancelar</button></div>`
      : `${filledCodes(it).length ? `<div class="panel codes">${filledCodes(it).map(c => `<div class="code"><button class="code-main" data-act="big" data-v="${esc(c.value)}" data-l="${esc(c.label)}"><small>${esc(c.label)}</small><span class="code-v">${esc(c.value)}</span></button>${/^https?:\/\//.test(c.value) ? `<a class="nav-btn small" href="${esc(c.value)}" target="_blank" rel="noopener" aria-label="Abrir link">${icon('ext')}</a>` : `<button class="nav-btn small" data-act="copy" data-v="${esc(c.value)}" aria-label="Copiar">${icon('copy')}</button>`}</div>`).join('')}</div>` : ''}
         ${e.notes ? `<div class="panel text notes">${esc(e.notes)}</div>` : ''}`;

    const details = (it.details || []).filter(([k]) => !HIDE_DETAIL.test(k));
    const fileWord = it.kind === 'stay' ? 'Reserva' : it.kind === 'doc' ? 'Arquivos' : files.length > 1 ? 'Bilhetes' : 'Bilhete';

    return `
      ${alertsHtml(alerts, { noLink: true })}
      <section class="ih">
        <span class="ih-ico">${icon(it.kind)}</span>
        <div><h2 class="ih-t">${esc(it.kind === 'stay' ? it.city : it.kind === 'flight' || it.kind === 'train' ? routeTitle(it) : it.title)}</h2>
        ${it.kind === 'stay' ? `<div class="ih-c">${esc(it.title)}</div>` : it.carrier ? `<div class="ih-c">${esc(it.carrier)}</div>` : ''}</div>
      </section>
      ${head}
      ${w ? `<div class="warnline">${icon('warn')}<span>${esc(w)}</span></div>` : ''}
      ${files.length ? `<h2>${fileWord}</h2><div class="files">${files.map(f => `<div class="file">
          <button class="file-open" data-act="open-file" data-id="${f.id}">${f.type.startsWith('image/') ? `<img data-thumb="${f.id}" alt="">` : `<span class="file-ico">${icon('activity')}</span>`}<span class="file-n">${esc(f.name)}</span><span class="file-go">Abrir</span></button>
          ${editing ? `<button class="link danger" data-act="del-file" data-id="${f.id}">Apagar</button>` : ''}</div>`).join('')}</div>` : ''}
      ${filledCodes(it).length || editing || e.notes ? `<h2>Códigos</h2>` : ''}
      ${codesHtml}
      ${details.length ? `<h2>Bom saber</h2><dl class="panel dl">${details.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
      ${editing ? '' : `<div class="foot"><button class="link" data-act="edit">Editar códigos e notas</button><label class="link">Anexar arquivo<input type="file" accept="image/*,application/pdf" multiple data-act="attach" data-item="${id}" hidden></label></div>`}`;
  }

  // ---------- roteamento ----------
  const TITLES = { hoje: 'Hoje', roteiro: 'Roteiro', mais: 'Mais', docs: 'Documentos e contatos', pendencias: 'Pendências', info: 'Informações úteis', backup: 'Backup e bilhetes', sobre: 'Instalação e offline' };
  const TAB_OF = { docs: 'mais', pendencias: 'mais', info: 'mais', backup: 'mais', sobre: 'mais', dia: 'roteiro', item: null };
  const objectURLs = [];

  async function render() {
    const [, route = 'hoje', arg] = (location.hash || '#/hoje').split('/');
    objectURLs.splice(0).forEach(u => URL.revokeObjectURL(u));
    let html;
    switch (route) {
      case 'dia': html = viewDia(arg); break;
      case 'roteiro': html = viewRoteiro(); break;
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
    const isRoot = !route || ['hoje', 'roteiro', 'mais'].includes(route) || !(route in TITLES || route in TAB_OF);
    $('#back').hidden = isRoot;
    $('#top-title').textContent = route === 'item' ? '' : route === 'dia' ? 'Roteiro' : (TITLES[route] || 'Hoje');
    $('#top-sub').textContent = route === 'hoje' || isRoot && route !== 'roteiro' && route !== 'mais' ? 'Eurotrip 2027' : '';
    const tab = route in TAB_OF ? TAB_OF[route] : (['roteiro', 'mais'].includes(route) ? route : 'hoje');
    document.querySelectorAll('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === tab));
    const nAlerts = openAlerts().length;
    const hojeTab = $('#tabs a[data-tab="hoje"]');
    hojeTab.classList.toggle('has-alert', nAlerts > 0);
    hojeTab.dataset.count = nAlerts || '';
    if (route === 'item') loadThumbs();
    // no roteiro, abre já no dia de hoje durante a viagem
    if (route === 'roteiro') $('.day.today')?.scrollIntoView({ block: 'start' });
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

  function openFile(f) {
    if (!f) return;
    if (f.type.startsWith('image/')) {
      const u = URL.createObjectURL(new Blob([f.data], { type: f.type }));
      showOverlay(`<img class="ov-img" src="${u}" data-url="${u}" alt="">`, 'light');
    } else showPdf(f);
  }

  let toastT;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200); }

  // ---------- ações ----------
  function collectEdits(id) {
    const labels = [...document.querySelectorAll('[data-code-label]')].map(x => x.value.trim());
    const values = [...document.querySelectorAll('[data-code-value]')].map(x => x.value.trim());
    const codes = labels.map((l, i) => ({ label: l || 'Campo', value: values[i] || '' }));
    const e = { ...ed(id), codes, notes: $('#notes')?.value.trim() || '' };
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
      case 'open-file': openFile(await DB.getFile(el.dataset.id)); break;
      case 'open-first': {
        const list = await DB.filesFor(el.dataset.item);
        if (list.length === 1) openFile(list[0]); else location.hash = '#/item/' + el.dataset.item;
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
