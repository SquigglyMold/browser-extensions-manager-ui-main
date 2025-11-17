// Fetch the data.json file from the server
fetch('data.json')
  // When the response is received, parse it as JSON
  .then(response => response.json())
  // Once the JSON is parsed, use the data
  .then(data => {
    // Find the container element in the HTML where cards will be added
    const container = document.getElementById('extensions-container');
    // Loop through each extension object in the data array
    data.forEach(extension => {
      // Create a new div element for the extension card
      const card = document.createElement('div');
      // Set the class for the card, add 'active' if the extension is active
      card.className = 'extension-card' + (extension.isActive ? ' active' : '');
      // Set the inner HTML of the card with logo, name, and description
      card.innerHTML = `
        <img src="${extension.logo}" alt="${extension.name} logo" class="extension-logo" >
        
        <h3>${extension.name}</h3>
        <p>${extension.description}</p>
      `;
      // Add the card to the container in the DOM
      container.appendChild(card);
    });
  });

  document.addEventListener('DOMContentLoaded', () => {
  const themeToggle = document.getElementById('theme-toggle');

  // restore saved theme (light or dark) or default to light
  const saved = localStorage.getItem('theme') || 'light';
  document.documentElement.setAttribute('data-theme', saved);
  updateThemeIcon();

  // fetch and render JSON data
  fetch('data.json')
    .then(res => {
      if (!res.ok) throw new Error('Network response was not ok');
      return res.json();
    })
    .then(data => renderCards(data))
    .catch(err => {
      console.error('Failed to load data.json:', err);
      // optional: show a message in the UI
      const container = document.getElementById('extensions-container');
      if (container) container.innerHTML = '<p style="color:var(--muted)">Failed to load items.</p>';
    });

  // theme toggle button
  themeToggle?.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('theme', next);
    updateThemeIcon();
  });

  function updateThemeIcon(){
    if (!themeToggle) return;
    const t = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    themeToggle.textContent = t === 'dark' ? '☀️' : '🌙';
  }

  // filter buttons (All / Active / Inactive)
  // "All" button (id matches index.html)
  const btnAll = document.getElementById('first-button');
  const btnActive = document.getElementById('filter-active');
  const btnInactive = document.getElementById('filter-inactive');

  function clearFilterSelection(){
    [btnAll, btnActive, btnInactive].forEach(b => b?.classList.remove('filter-selected'));
  }

  // keep track of currently applied filter so card-level changes can re-run it
  let currentFilter = 'all';

  function applyFilter(mode){
    currentFilter = mode;
    const container = document.getElementById('extensions-container');
    if (!container) return;
    const cards = Array.from(container.querySelectorAll('.extension-card'));
    cards.forEach(card => {
      const isActive = card.classList.contains('active');
      if (mode === 'all') card.style.display = '';
      else if (mode === 'active') card.style.display = isActive ? '' : 'none';
      else if (mode === 'inactive') card.style.display = !isActive ? '' : 'none';
    });
  }

  // attach handlers
  // When "All" is clicked show all items (don't reload) so toggles stay responsive
  btnAll?.addEventListener('click', () => {
    clearFilterSelection();
    btnAll.classList.add('filter-selected');
    applyFilter('all');
  });
  btnActive?.addEventListener('click', () => { clearFilterSelection(); btnActive.classList.add('filter-selected'); applyFilter('active'); });
  btnInactive?.addEventListener('click', () => { clearFilterSelection(); btnInactive.classList.add('filter-selected'); applyFilter('inactive'); });

  // default state: select All
  if (btnAll) {
    btnAll.classList.add('filter-selected');
    // ensure filtering is applied on load
    applyFilter('all');
  }

  // create cards from JSON array
  function renderCards(list){
    const container = document.getElementById('extensions-container');
    if (!container) return;
    container.innerHTML = ''; // clear previous
    list.forEach(item => {
      const card = document.createElement('div');
      card.className = 'extension-card' + (item.isActive ? ' active' : '');
      // ensure card is positioned for absolute actions
      card.style.position = 'relative';

      // safe defaults if JSON property missing
      const logo = item.logo || 'assets/images/placeholder.svg';
      const name = item.name || 'Untitled';
      const desc = item.description || '';

      card.innerHTML = `
        <img src="${logo}" alt="${escapeHtml(name)} logo" class="extension-logo">
        <div class="extension-card-content">
          <h3>${escapeHtml(name)}</h3>
          <p>${escapeHtml(desc)}</p>
        </div>
        <div class="card-actions">
          <button type="button" class="remove-btn" aria-label="Remove ${escapeHtml(name)}">Remove</button>
          <button type="button" class="toggle-btn" role="switch" aria-checked="false" aria-label="Toggle remove for ${escapeHtml(name)}">
            <span class="toggle-track" aria-hidden="true"><span class="toggle-thumb"></span></span>
          </button>
        </div>
      `;
      container.appendChild(card);

      // attach behavior to buttons
      const toggle = card.querySelector('.toggle-btn');
      const removeBtn = card.querySelector('.remove-btn');
      if (toggle) {
        // set initial state from item.isActive
        const initialActive = !!item.isActive;
        if (initialActive) {
          toggle.classList.add('is-on');
          toggle.setAttribute('aria-checked', 'true');
          // ensure the card has the active class (it already should from render)
          card.classList.add('active');
        } else {
          toggle.setAttribute('aria-checked', 'false');
        }

        // clicking the toggle will flip the extension's active state and re-run current filter
        toggle.addEventListener('click', () => {
          const isOn = toggle.classList.toggle('is-on');
          toggle.setAttribute('aria-checked', String(isOn));
          if (isOn) {
            card.classList.add('active');
          } else {
            card.classList.remove('active');
          }
          // re-apply whichever filter is currently active so visibility updates immediately
          applyFilter(currentFilter);
        });

        // keyboard support for Space/Enter
        toggle.addEventListener('keydown', (e) => {
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            toggle.click();
          }
        });
      }

      if (removeBtn) {
        removeBtn.addEventListener('click', () => {
          // simple immediate hide/remove action
          card.style.display = 'none';
        });
      }
    });
  }

  // simple escape to avoid accidental HTML injection when showing JSON strings
  function escapeHtml(str){
    return String(str)
      .replaceAll('&','&amp;')
      .replaceAll('<','&lt;')
      .replaceAll('>','&gt;')
      .replaceAll('"','&quot;')
      .replaceAll("'",'&#39;');
  }
});
