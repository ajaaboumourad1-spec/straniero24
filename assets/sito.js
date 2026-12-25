{
  // Ricerca: toglie accenti e segni diacritici, sia italiani sia arabi
  const pulisci = s => s.normalize('NFD').replace(/[\u0300-\u036f\u064b-\u0655]/g, '').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase();
  document.querySelectorAll('.cerca input').forEach(campo => {
    const zona = campo.closest('section');
    const cerca = () => {
      const q = pulisci(campo.value.trim());
      let n = 0;
      zona.querySelectorAll('.lista article').forEach(a => {
        a.hidden = !pulisci(a.dataset.testo + ' ' + a.textContent).includes(q);
        if (!a.hidden) n++;
      });
      zona.querySelector('.vuoto').hidden = n > 0;
    };
    campo.addEventListener('input', cerca);
    cerca();
  });

  // Testo a fronte: la scelta resta memorizzata nel browser
  const leggi = () => { try { return localStorage.getItem('s24-due') === '1'; } catch { return false; } };
  const mostra = si => {
    document.querySelectorAll('.pezzo').forEach(p => p.classList.toggle('due', si));
    document.querySelectorAll('.fronte').forEach(b => {
      b.setAttribute('aria-pressed', si);
      b.textContent = si ? b.dataset.uno : b.dataset.due;
    });
  };
  let due = leggi();
  mostra(due);
  document.querySelectorAll('.fronte').forEach(b => b.addEventListener('click', () => {
    due = !due;
    mostra(due);
    try { localStorage.setItem('s24-due', due ? '1' : '0'); } catch {}
  }));

  // Le date passate spariscono dall'agenda anche senza ripubblicare
  const d = new Date();
  const oggi = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  document.querySelectorAll('.agenda').forEach(a => {
    a.querySelectorAll('li').forEach(li => { if (li.dataset.data < oggi) li.remove(); });
    if (!a.querySelector('li')) a.remove();
  });
}
