// These controls report availability without leaving or pausing the preview.
export function setupServices(group, status) {
  const buttons = group.querySelectorAll('button');
  for (const button of buttons) {
    const logo = button.id === 'spotify' ? 'spotify' : 'apple';
    button.querySelector('.service-icon').innerHTML = window.icons[logo];
    button.addEventListener('click', () => {
      for (const item of buttons) item.toggleAttribute('data-active', item === button);
      status.textContent = 'Not yet available; coming soon.';
    });
  }
  return () => {
    for (const item of buttons) item.removeAttribute('data-active');
    status.textContent = '';
  };
}
