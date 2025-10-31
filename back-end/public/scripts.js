// Premium site scripts: calendar (functional) + reports (backend) + UI wiring
document.addEventListener('DOMContentLoaded', () => {

  /* ---------------------------
     Helper: localStorage safe (still used for UI state)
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

  async function loadEvents(){ 
    try {
      const res = await fetch('/api/events');
      if (!res.ok) throw new Error('Network');
      return await res.json();
    } catch(e){
      return []; // fallback
    }
  }
  async function saveEventToServer(ev){
    try {
      const res = await fetch('/api/events', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(ev) });
      return res.ok;
    } catch(e){ return false; }
  }

  async function renderCalendar(y,m){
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

    const allEvents = await loadEvents();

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
      const events = allEvents.filter(ev => ev.date === iso);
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

  async function renderUpcoming(){
    const nowIso = new Date().toISOString().slice(0,10);
    const list = await loadEvents();
    const future = list.filter(ev => ev.date >= nowIso);
    if (!future.length) {
      upcomingList.innerHTML = '<div class="muted">Nenhum evento futuro.</div>';
      return;
    }
    future.sort((a,b) => a.date.localeCompare(b.date));
    upcomingList.innerHTML = '';
    future.forEach(ev => {
      const it = document.createElement('div'); it.className = 'event-item';
      it.innerHTML = `<strong>${ev.title}</strong> — ${ev.date}`;
      upcomingList.appendChild(it);
    });
  }

  async function showEventsForDate(iso){
    const list = await loadEvents();
    const filtered = list.filter(ev => ev.date === iso);
    if (!filtered.length) {
      upcomingList.innerHTML = `<div class="muted">Nenhum evento na data ${iso}.</div>`;
      return;
    }
    upcomingList.innerHTML = '';
    filtered.forEach(ev => {
      const it = document.createElement('div'); it.className='event-item';
      it.innerHTML = `<strong>${ev.title}</strong><div style="color:#666;font-size:0.9rem">${ev.desc || ''}</div>`;
      upcomingList.appendChild(it);
    });
  }

  prevBtn.addEventListener('click', ()=>{ viewMonth--; if(viewMonth<0){ viewMonth=11; viewYear--; } renderCalendar(viewYear,viewMonth); });
  nextBtn.addEventListener('click', ()=>{ viewMonth++; if(viewMonth>11){ viewMonth=0; viewYear++; } renderCalendar(viewYear,viewMonth); });
  btnToday.addEventListener('click', ()=>{ const t = new Date(); viewYear=t.getFullYear(); viewMonth=t.getMonth(); renderCalendar(viewYear,viewMonth); });

  if (addEventForm) {
    addEventForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const date = eventDate.value;
      const title = eventTitle.value.trim();
      if (!date || !title) { alert('Preencha data e título do evento.'); return; }
      const ev = { date, title, desc:'' };
      const ok = await saveEventToServer(ev);
      if (!ok) { alert('Falha ao salvar evento'); return; }
      eventTitle.value=''; eventDate.value='';
      renderCalendar(viewYear,viewMonth);
    });
  }

  renderCalendar(viewYear, viewMonth);

  /* ---------------------------
     REPORTS (backend)
  ---------------------------- */
  const reportForm = document.getElementById('reportForm');
  const reportMsg = document.getElementById('reportMsg');
  const btnClear = document.getElementById('btnClearReports');

  async function loadReports(){ 
    try {
      const res = await fetch('/api/reports');
      if (!res.ok) throw new Error('Network');
      return await res.json();
    } catch(e){ return []; }
  }
  async function saveReport(rep){
    try {
      const res = await fetch('/api/reports', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(rep) });
      return res.ok;
    } catch(e){ return false; }
  }

  if (reportForm){
    reportForm.addEventListener('submit', async (e) => {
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

      const rep = { sala, nome, role, tipo, desc };
      const ok = await saveReport(rep);
      if (!ok) {
        reportMsg.innerText = 'Falha ao enviar. Tente novamente.';
        return;
      }

      reportMsg.innerText = 'Ocorrência enviada com sucesso!';
      reportForm.reset();
      setTimeout(()=> reportMsg.innerText = '', 4000);
    });
  }

  if (btnClear){
    btnClear.addEventListener('click', async () => {
      if (confirm('Apagar reports locais de demonstração?')) {
        // for demo remove localStorage copy and reload from server (server has its own storage)
        localStorage.removeItem('ee_reports');
        alert('Reports locais apagados (servidor inalterado).');
      }
    });
  }

});
