const $ = id => document.getElementById(id);
const labels = {
  idle: 'Em repouso', working: 'Programando', thinking: 'Pensando',
  making: 'Criando arquivos', processing: 'Claude no navegador',
  notification: 'Horário de renovação', error: 'Erro detectado', success: 'Concluído'
};

function show(snapshot, enabled) {
  const { state, monitored = 0, codexCount = 0, subagentsKnown, subagents } = snapshot;
  const both = snapshot.duo && state !== 'error' && state !== 'notification';
  const status = both ? 'Claude e Codex ativos' : labels[state];
  $('status').textContent = enabled ? status || labels.idle : 'Desativado';
  $('count').textContent = monitored
    ? `${monitored - codexCount} Claude · ${codexCount} Codex`
    : 'Nenhuma aba monitorada';
  $('subagents').hidden = !subagentsKnown;
  $('subagents').textContent = subagentsKnown ? `${subagents} tarefa(s) em segundo plano` : '';
}

async function refresh() {
  try {
    const result = await chrome.runtime.sendMessage({ type: 'CEZ_GET' });
    show(result.snapshot, result.settings.enabled);
  } catch {
    $('status').textContent = 'Reconectando…';
  }
}

refresh();
setInterval(refresh, 5000);
chrome.storage.onChanged.addListener((changes, area) => {
  if ((area === "local" && changes.enabled) || (area === "session" && changes.cezStateV4)) refresh();
});

// The same local setting drives content scripts and the new-tab page.
const size = $('size');
const defaultSize = Number(size.defaultValue);
let saving = false;
let queuedSize;

function displaySize(value) {
  size.value = Number.isFinite(value) ? value : defaultSize;
  const px = size.valueAsNumber;
  $('pixels').value = px + ' px';
  size.setAttribute('aria-valuetext', px + ' pixels');
  $('smaller').disabled = px <= Number(size.min);
  $('larger').disabled = px >= Number(size.max);
  $('resetSize').disabled = px === defaultSize;
}

async function changeSize(value) {
  displaySize(value);
  queuedSize = size.valueAsNumber;
  if (saving) return;
  saving = true;
  // Keep only the latest input during a pending write.
  while (queuedSize !== undefined) {
    const next = queuedSize;
    queuedSize = undefined;
    try {
      await chrome.storage.local.set({size: next});
      $('sizeError').hidden = true;
    } catch {
      $('sizeError').hidden = false;
    }
  }
  saving = false;
}

size.addEventListener('input', () => changeSize(size.valueAsNumber));
$('smaller').onclick = () => { size.stepDown(); changeSize(size.valueAsNumber); };
$('larger').onclick = () => { size.stepUp(); changeSize(size.valueAsNumber); };
$('resetSize').onclick = () => changeSize(defaultSize);
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.size && !saving) displaySize(changes.size.newValue);
});
displaySize(defaultSize);
chrome.storage.local.get('size').then(saved => {
  if (!saving) displaySize(saved.size);
});
