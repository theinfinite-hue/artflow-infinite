export function showMessagePanel(title, message) {
  let dialog = document.getElementById('message-panel');
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.id = 'message-panel';
    dialog.className = 'message-panel';
    dialog.setAttribute('aria-labelledby', 'message-panel-title');
    dialog.innerHTML = `
      <div class="message-panel-content">
        <h2 id="message-panel-title"></h2>
        <pre class="message-panel-body"></pre>
        <button type="button" class="primary message-panel-close">CLOSE</button>
      </div>
    `;
    document.body.appendChild(dialog);
    dialog.querySelector('.message-panel-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
  }

  dialog.querySelector('#message-panel-title').textContent = title;
  dialog.querySelector('.message-panel-body').textContent = message;
  if (!dialog.open) dialog.showModal();
}
