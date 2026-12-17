const $ = id => document.getElementById(id);
const labels = {
  idle: 'Em repouso', working: 'Programando', thinking: 'Pensando',
  making: 'Criando arquivos', processing: 'Claude no navegador',
  notification: 'Horário de renovação', error: 'Erro detectado', success: 'Concluído'
};

function show(snapshot, enabled) {
  const { state, monitored = 0, codexCount = 0, subagentsKnown, subagents } = snapshot;
  $('status').textContent = enabled ? labels[state] || labels.idle : 'Desativado';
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
