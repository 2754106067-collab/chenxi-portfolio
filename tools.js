const find = selector => document.querySelector(selector);
const trial = find('#trial');
function switchMode(id) {
  for (const button of document.querySelectorAll('.modes button')) {
    const panel = button.getAttribute('aria-controls');
    button.setAttribute('aria-pressed',String(panel===id));
    document.getElementById(panel).hidden = panel!==id;
  }
}
for (const button of document.querySelectorAll('.modes button')) {
  button.onclick = () => switchMode(button.getAttribute('aria-controls'));
}
find('#workflow').onclick = () => {
  switchMode('process');
  find('#launcher').showModal();
};
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.onclick = e => {
    const r=dialog.getBoundingClientRect();
    if (e.target===dialog && (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)) dialog.close();
  };
}
for (const btn of document.querySelectorAll('.demo')) {
  btn.onclick = () => {
    const frame = document.createElement('iframe');
    frame.title = btn.dataset.title;
    frame.src = btn.dataset.src;
    trial.classList.toggle('phone',btn.closest('#fit')!==null);
    find('#trialTitle').textContent = frame.title;
    find('#trialBody').replaceChildren(frame);
    trial.showModal();
  };
}
trial.onclose = () => find('#trialBody').replaceChildren();
window.addEventListener('message', e => {
  if (trial.open && e.source===trial.querySelector('iframe')?.contentWindow && e.data==='exit-portfolio-demo') trial.close();
});

// Direct entry from the profile page.
if (location.hash === '#sharp') {
  find('#workflow').click();
  find('#launcher').addEventListener('close', () => {
    history.replaceState(null, '', location.pathname + location.search);
    find('#workflow').focus({preventScroll:true});
  }, {once:true});
}
