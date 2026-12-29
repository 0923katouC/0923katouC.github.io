// All four examples remain readable when JavaScript is disabled.
const tabs = document.querySelector('.switcher');
const buttons = [...tabs.querySelectorAll('button')];
const panels = buttons.map(button => document.getElementById(button.getAttribute('aria-controls')));

function activate(index) {
  buttons.forEach((button, i) => {
    button.setAttribute('aria-selected', String(i === index));
    button.tabIndex = i === index ? 0 : -1;
    panels[i].hidden = i !== index;
  });
}

tabs.setAttribute('role', 'tablist');
tabs.setAttribute('aria-labelledby', 'workspace-heading');
buttons.forEach((button, i) => {
  button.setAttribute('role', 'tab');
  panels[i].setAttribute('role', 'tabpanel');
  panels[i].setAttribute('aria-labelledby', button.id);
  panels[i].tabIndex = 0;
  button.addEventListener('click', () => activate(i));
  button.addEventListener('keydown', event => {
    const target = {
      ArrowLeft: (i + buttons.length - 1) % buttons.length,
      ArrowRight: (i + 1) % buttons.length,
      Home: 0,
      End: buttons.length - 1,
    }[event.key];
    if (typeof target !== 'number') return;
    event.preventDefault();
    activate(target);
    buttons[target].focus();
  });
});
activate(0);
tabs.hidden = false;
