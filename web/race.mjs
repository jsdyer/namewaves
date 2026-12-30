const format = n => n.toLocaleString('en-CA');
const position = numbers => '#' + numbers.map(format).join('–');

export function selectRace(rounds, hash) {
  const args = new URLSearchParams(hash.slice(1));
  const id = Object.hasOwn(rounds, args.get('race')) ? args.get('race') : Object.keys(rounds)[0];
  const round = rounds[id];
  const answered = args.get('view') === 'answer';
  const row = round.rows.findIndex(item => item.ca === args.get('pick'));
  return {id, round, answered, active: answered && row >= 0 ? row : round.winner};
}

export function nameHash({id, round, answered, active}) {
  const params = new URLSearchParams({race:id, view:answered ? 'answer' : 'play'});
  if (answered && active !== round.winner) params.set('pick', round.rows[active].ca);
  return '#' + params;
}

export function order(rows, side) {
  const value = side === 'ca' ? row => row.caRank : row => row.isRank[0];
  return rows.map((_, i) => i).sort((a,b) => value(rows[a]) - value(rows[b]));
}

export function mountRace($, node) {
  const {year, rounds} = JSON.parse($('name-packet').textContent);
  const ids = Object.keys(rounds);
  const panel = $('name-race');
  const el = key => $('name-' + key);
  const question = el('question');
  const result = el('result');
  const tracks = el('tracks');
  const message = el('copy');
  const open = el('open');
  const state = selectRace(rounds, location.hash);
  const page = () => location.pathname + nameHash(state);
  const path = (start, end, hot) => {
    const line = document.createElementNS('http://www.w3.org/2000/svg','path');
    const y = 50 + start * 100, z = 50 + end * 100;
    line.setAttribute('d',`M0 ${y} C43 ${y} 57 ${z} 100 ${z}`);
    if (hot) line.classList.add('hot');
    tracks.append(line);
  };
  const updateLink = () => {
    history.replaceState(null,'',page());
    message.textContent = state.answered ? 'Copy result' : 'Copy puzzle';
    el('manual').hidden = true;
  };

  function trace(active, guess) {
    state.active = active;
    const {rows, winner, sex} = state.round;
    const item = rows[active];
    const ca = order(rows,'ca'), ice = order(rows,'is');
    for (const button of el('lines').querySelectorAll('button')) {
      button.setAttribute('aria-pressed',String(Number(button.dataset.index) === active));
    }
    tracks.replaceChildren();
    for (const index of ca.filter(i=>i!==active)) path(ca.indexOf(index),ice.indexOf(index),false);
    path(ca.indexOf(active),ice.indexOf(active),true);
    const note = guess === winner ? 'You got it! ' : guess != null ? 'Good try. ' : '';
    const who = item.ca === item.isName ? item.ca : item.ca + ' / ' + item.isName;
    result.replaceChildren(node('strong',note+who),node('span',
      format(item.caCount)+' in Canada · '+format(item.isCount)+' in Iceland'));
    open.href = '?' + new URLSearchParams({view:'iceland',name:item.ca,sex});
    open.textContent = 'Explore ' + item.ca + ' ↗';
  }

  function columns() {
    const {rows} = state.round;
    for (const side of ['ca','is']) {
      const local = side === 'ca';
      el(side).replaceChildren(...order(rows,side).map(i => {
        const item = rows[i];
        const button = node('button');
        button.type = 'button';
        button.dataset.index = i;
        const rank = position(local ? [item.caRank] : item.isRank);
        const name = local ? item.ca : item.isName;
        button.setAttribute('aria-label',name+' · '+(local?'Canada':'Iceland')+' '+rank);
        button.append(node('b',name),node('span',rank));
        button.onclick = () => {trace(i); updateLink();};
        return button;
      }));
    }
  }

  function render(guess) {
    const {round, answered, active, id} = state;
    const {target, rank, sex, rows, winner} = round;
    const audience = sex === 'M' ? 'boys’' : 'girls’';
    const country = {both:'both countries',ca:'Canada',is:'Iceland'}[target];
    const medal = position([rank]);
    el('edition').textContent = `${sex==='M'?'Baby boys':'Baby girls'} · ${year} · ${ids.indexOf(id)+1}/${ids.length}`;
    if (!el('typed').value) el('sex').value = sex;
    question.textContent = answered ?
      `${rows[winner].ca} ranked ${medal} in ${country}` :
      `Which ${audience} name ranked ${medal} in ${country}?`;
    el('medal').textContent = medal;
    el('medal').style.fontSize = (medal.length>4 ? 23 : medal.length>2 ? 38 : 52)+'px';
    el('scene').toggleAttribute('hidden', answered);
    el('lines').hidden = el('caption').hidden = el('actions').hidden = open.hidden = !answered;
    el('picks').hidden = answered;
    if (answered) {
      columns();
      trace(active,guess);
    } else {
      result.textContent = 'Pick a name to reveal the rankings.';
      el('picks').replaceChildren(...rows.map((item,i)=>{
        const button = node('button',item.ca);
        button.type = 'button';
        button.onclick = () => {
          state.answered = true;
          render(i);
          updateLink();
          question.focus({preventScroll:true});
        };
        return button;
      }));
    }
    el('manual').hidden = true;
    message.textContent = answered ? 'Copy result' : 'Copy puzzle';
  }

  function play(id) {
    Object.assign(state,selectRace(rounds,'#race='+id));
    render();
    updateLink();
    question.focus({preventScroll:true});
    if (panel.getBoundingClientRect().top < 0) panel.scrollIntoView({block:'start'});
  }
  el('reset').onclick = () => play(state.id);
  el('next').onclick = () => play(ids[(ids.indexOf(state.id)+1)%ids.length]);
  message.onclick = async () => {
    const url = new URL(page(), location.href).href;
    try {
      await navigator.clipboard.writeText(url);
      if (url === new URL(page(), location.href).href) message.textContent = 'Copied!';
    } catch {
      const field = el('manual');
      if (url !== new URL(page(), location.href).href) return;
      field.hidden = false;
      field.value = url;
      field.select();
    }
  };
  function showRound() {
    panel.hidden = !!location.search || !location.hash.startsWith('#race=');
    if (panel.hidden) return;
    Object.assign(state,selectRace(rounds,location.hash));
    render();
  }
  addEventListener('hashchange',()=>{
    showRound();
    if (panel.hidden) return;
    question.focus({preventScroll:true});
    panel.scrollIntoView({block:'start'});
  });
  $('main').prepend(panel);
  showRound();
}
