// Instructions link to real controls; reveal their enclosing sections before focusing.
function revealControl(id) {
  const target = document.getElementById(id);
  if (!target) return;
  if (document.body.classList.contains('dq-editor')) {
    if (id.startsWith('image')) document.getElementById('modeImageBtn')?.click();
    else if (id === 'modeMapBtn' || id === 'modeCellBtn' || id === 'modeImageBtn') target.click();
  }
  for (let parent = target.parentElement; parent; parent = parent.parentElement) {
    if (parent.tagName === 'DETAILS') parent.open = true;
  }
  target.scrollIntoView({ block: 'center', behavior: 'auto' });
  if (!target.matches('input,button,select,textarea,a,[tabindex]')) target.tabIndex = -1;
  target.focus({ preventScroll: true });
  target.classList.add('dq-target');
  setTimeout(() => target.classList.remove('dq-target'), 1800);
}
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || link.hash.length < 2) return;
  event.preventDefault();
  revealControl(decodeURIComponent(link.hash.slice(1)));
});
// Links from the introduction can open the image workspace or a specific field.
if (location.hash.length > 1) revealControl(decodeURIComponent(location.hash.slice(1)));
// Attach existing visible labels to their inputs without changing saved field values.
for (const label of document.querySelectorAll('label:not([for])')) {
  const control = label.nextElementSibling;
  if (!label.querySelector('input,select,textarea') && control?.matches('input[id],select[id],textarea[id]')) label.htmlFor = control.id;
}
