// Premium site scripts: calendar (functional) + reports (localStorage) + UI wiring
document.addEventListener('DOMContentLoaded', () => {

  /* ---------------------------
     Helper: localStorage safe
  ---------------------------- */
  function readJSON(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key) || 'null') || fallback; }
    catch(e) { return fallback; }
  }
  function writeJSON(key, val) { localStorage.setItem(key, JSON.stringify(val)); }

  /* ---------------------------
     Populate 24 salas dropdown
  ---------------------------- */
  const salaSelect = document.getElementById('salaSelect');
  if (salaSelect) {
    for (let i=1;i<=24;i++){
      const opt = document.createElement('option');
      opt.value = `Sala ${i}`;
      opt.innerText = `Sala ${i}`;
      salaSelect.appendChild(opt);
    }
  }

  /* ---------------------------
     CALENDAR
  ---------------------------- */
  const calendarGrid = document.getElementById('calendarGrid');
  const calTitle = document.getElementById('calTitle');
  const prevBtn = document.getElementById('prevMonth');
  const nextBtn = document.getElementById('nextMonth');
  const btnToday = document.getElementById('btnToday');
  const upcomingList = document.getElementById('upcomingList');
  const addEventForm = document.getElementById('addEventForm');
  const eventDate = document.getElementById('eventDate');
  const eventTitle = document.getElementById('eventTitle');

  let now = new Date();
  let viewYear = now.getFullYear();
  let viewMonth = now.getMonth();

  function loadEvents(){ return readJSON('ee_events', []); }
  function saveEvents(list){ writeJSON('ee_events', list); }

  function renderCalendar(y,m){
    calendarGrid.innerHTML = '';

    const days = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
    days.forEach(d => {
      const dn = document.createElement('div'); dn.className = 'day-name'; dn.innerText = d;
      calendarGrid.appendChild(dn);
    });

    const first = new Date(y,m,1);
    const start = first.getDay();
    const daysInMonth = new Date(y,m+1,0).getDate();
    const prevDays = new Date(y,m,0).getDate();

    const cells = 42;
    for (let i=0;i<cells;i++){
      const cell = document.createElement('div');
      cell.className = 'day';
      const dayIndex = i - start + 1;
      let dateNum, dateObj, isOut=false;
      if (dayIndex <= 0) {
        dateNum = prevDays + dayIndex;
        isOut = true;
        const pd = new Date(y,m,0);
        dateObj = new Date(pd.getFullYear(), pd.getMonth(), dateNum);
      } else if (dayIndex > daysInMonth) {
        dateNum = dayIndex - daysInMonth;
        isOut = true;
        const nd = new Date(y,m+1,1);
        dateObj = new Date(nd.getFullYear(), nd.getMonth(), dateNum);
      } else {
        dateNum = dayIndex;
        dateObj = new Date(y,m,dateNum);
      }

      const num = document.createElement('div'); num.className = 'date-num'; num.innerText = dateNum;
      cell.appendChild(num);

      const iso = dateObj.toISOString().slice(0,10);
      const events = loadEvents().filter(ev => ev.date === iso);
      if (events.length) {
        const dot = document.createElement('div'); dot.className = 'dot';
        cell.appendChild(dot);
      }

      const todayIso = new Date().toISOString().slice(0,10);
      if (iso === todayIso) cell.classList.add('today');
      if (isOut) cell.classList.add('out');

      cell.addEventListener('click', () => {
        showEventsForDate(iso);
        if (eventDate) eventDate.value = iso;
        document.querySelector('.events-panel').scrollIntoView({behavior:'smooth'});
      });

      calendarGrid.appendChild(cell);
    }

    calTitle.innerText = new Date(y,m,1).toLocaleDateString('pt-BR', { month:'long', year:'numeric' });
    renderUpcoming();
  }

  function renderUpcoming(){
    const nowIso = new Date().toISOString().slice(0,10);
    const list = loadEvents().filter(ev => ev.date >= nowIso);
    if (!list.length) {
      upcomingList.innerHTML = '<div class="muted">Nenhum evento futuro.</div>';
      return;
    }
    list.sort((a,b) => a.date.localeCompare(b.date));
    upcomingList.innerHTML = '';
    list.forEach(ev => {
      const it = document.createElement('div'); it.className = 'event-item';
      it.innerHTML = `<strong>${ev.title}</strong> — ${ev.date}`;
      upcomingList.appendChild(it);
    });
  }

  function showEventsForDate(iso){
    const list = loadEvents().filter(ev => ev.date === iso);
    if (!list.length) {
      upcomingList.innerHTML = `<div class="muted">Nenhum evento na data ${iso}.</div>`;
      return;
    }
    upcomingList.innerHTML = '';
    list.forEach(ev => {
      const it = document.createElement('div'); it.className='event-item';
      it.innerHTML = `<strong>${ev.title}</strong><div style="color:#666;font-size:0.9rem">${ev.desc || ''}</div>`;
      upcomingList.appendChild(it);
    });
  }

  prevBtn.addEventListener('click', ()=>{ viewMonth--; if(viewMonth<0){ viewMonth=11; viewYear--; } renderCalendar(viewYear,viewMonth); });
  nextBtn.addEventListener('click', ()=>{ viewMonth++; if(viewMonth>11){ viewMonth=0; viewYear++; } renderCalendar(viewYear,viewMonth); });
  btnToday.addEventListener('click', ()=>{ const t = new Date(); viewYear=t.getFullYear(); viewMonth=t.getMonth(); renderCalendar(viewYear,viewMonth); });

  if (addEventForm) {
    addEventForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const date = eventDate.value;
      const title = eventTitle.value.trim();
      if (!date || !title) { alert('Preencha data e título do evento.'); return; }
      const events = loadEvents();
      events.push({ date, title, desc:'' });
      saveEvents(events);
      eventTitle.value=''; eventDate.value='';
      renderCalendar(viewYear,viewMonth);
    });
  }

  renderCalendar(viewYear, viewMonth);

  const reportForm = document.getElementById('reportForm');
  const reportMsg = document.getElementById('reportMsg');
  const btnClear = document.getElementById('btnClearReports');

  function loadReports(){ return readJSON('ee_reports', []); }
  function saveReports(list){ writeJSON('ee_reports', list); }

  if (reportForm){
    reportForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const sala = document.getElementById('salaSelect').value;
      const nome = document.getElementById('nomeInput').value.trim();
      const role = document.getElementById('roleInput').value;
      const tipo = document.getElementById('tipoInput').value;
      const desc = document.getElementById('descInput').value.trim();

      if (!sala || !nome || !role || !tipo || !desc) {
        reportMsg.innerText = 'Preencha todos os campos.';
        return;
      }

      const id = 'R' + Date.now();
      const rep = { id, sala, nome, role, tipo, desc, status:'pendente', createdAt: new Date().toISOString() };
      const list = loadReports(); list.unshift(rep); saveReports(list);

      reportMsg.innerText = 'Ocorrência enviada com sucesso!';
      reportForm.reset();
      setTimeout(()=> reportMsg.innerText = '', 4000);
    });
  }

  if (btnClear){
    btnClear.addEventListener('click', () => {
      if (confirm('Apagar reports locais de demonstração?')) {
        localStorage.removeItem('ee_reports');
        alert('Reports apagados');
      }
    });
  }
});
