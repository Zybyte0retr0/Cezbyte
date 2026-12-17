# Correção 6.5.1

O teste `python -B tests/tabs-browser.py` abre oito abas em paralelo no Chromium, entre elas uma página do Claude e a nova guia. O teste atrasa o carregamento dos sites e as respostas da extensão. Verifica o desenho no canvas, a posição e o tamanho salvos, o retorno à aba, a preservação de uma atividade mais recente e o respeito às opções de visibilidade. As APIs da extensão e as mudanças de visibilidade são simuladas.

O teste `node tests/test.js` verifica que oito pedidos simultâneos compartilham uma leitura, mas um novo relatório de atividade entre dois pedidos gera uma leitura atualizada.

# Atualização 6.5.0

- `node tests/test.js` verifica a formação da dupla por serviço, os estados independentes, a expiração de registros e o retorno a uma tarefa com alerta de conclusão pendente.
- `node tests/mini-layout-test.js` verifica a trajetória, os limites da janela, as etiquetas e o movimento reduzido.
- `python -B tests/duo-browser.py` verifica no Chromium as abas do Claude, do Codex local e web e de outro site, a troca de rota do ChatGPT, a nova guia, o painel, o arraste da dupla, o tamanho, o fim da tarefa, a volta dos miniagentes e a pausa durante o controle do navegador.

O teste de navegador simula as mensagens da extensão e as tarefas. Para conferir em um perfil real, recarregue a extensão e as abas, mantenha uma tarefa em execução em cada serviço e alterne entre o Claude, o Codex e uma nova guia. Encerre uma das tarefas e confira se o outro mascote volta ao tamanho configurado.

# Atualização 6.4.0

O teste `python -B tests/size-browser.py` passou no Chromium com as APIs de extensão simuladas. Verificou os limites, o ajuste ao vivo, a etiqueta em 48 px, a persistência na reabertura do painel e da nova guia e a restauração de 132 px. Também passaram os testes de gestos, nova guia, miniagentes e controle do navegador. A instalação nativa continua pendente.

# Atualização 6.3.0

Passaram os testes Node, os gestos, o arraste de miniagentes, a integração do agente e o novo teste de duas páginas em Chromium. O teste de nova guia confirmou retomada e término do carinho, posição proporcional, fase de programação, abertura de endereço, envio da busca à API simulada e edição dos atalhos. O teste Node confirmou persistência na sessão e rejeição de horários desatualizados.

Execute `python -B tests/newtab-browser.py` para repetir o teste visual. A integração nativa com Ctrl+T e a pesquisa no mecanismo padrão ainda exigem um perfil que permita instalar a extensão. As APIs da extensão foram simuladas nesta máquina.

# Atualização 6.2.0

Passaram os testes de poses em Node e os testes de gestos em Chromium. Foram verificados piscadela, carinho por movimento ou toque longo, retorno ao clique normal, prioridade de atividade e alerta, arraste e cancelamento, pouso e redução de movimento. As suítes de miniagentes, monitor do Codex e agente com CDP também passaram. Os testes de gestos e agente usaram arquivos extraídos do ZIP. As APIs de extensão e respostas de IA foram simuladas. Instalação nativa e sessões autenticadas continuam pendentes.

Para repetir os gestos, execute `python -B tests/interactions-browser.py`. O teste de poses está entre as suítes JS abaixo.

# Correção 6.1.1

Chromium com DOM controlado e mensagens simuladas. Passaram navegação para /local/test?hostId=local, distinção de comando histórico e novo, estado working e conclusão. O teste Node confirmou o fluxo de alerta e foco na rota local. A sessão real do usuário não foi acessada.

# Atualização 6.1.0

O teste tests/codex-browser.py passou em Chromium com HTML controlado e transporte simulado. Valida pensamento, execução, término, erro, cancelamento e exclusão de conversas comuns. As suítes JS e MCP passaram, incluindo separação dos provedores e foco da aba com APIs simuladas. A interface real autenticada do Codex e a instalação nativa permanecem pendentes. Os resultados abaixo são históricos.

# Validação do Cezbyte 6.0.0

Ambiente Linux com Chromium 156.0.8078.79 em modo headless, Playwright e Node.js 24.22.3. Os testes usam páginas locais de ensaio com endereços HTTPS interceptados.

## Resultados

| Verificação | Resultado |
| --- | --- |
| Integridade dos ZIPs, versão MV3 e arquivos referenciados | Passou |
| Menu e recursos visuais comparados com o ZIP base | Idênticos |
| Sete testes unitários novos | Passaram. URLs, ações permitidas, coordenadas, credenciais, busca, ambiguidade, JSON e formatos de API |
| Suítes originais em Node | Passaram. Detecção, sessões, alertas, foco, animação, limites, miniagentes e MCP local com cliente de teste |
| Teste original de arraste no Chromium | Passou com DOM real e APIs de extensão simuladas |
| Painel e mascote no Chromium | Os documentos carregaram, o painel recebeu dados simulados e o mascote mudou de 132 para 64 px, acompanhou o alvo e voltou à posição anterior |
| Execução no Chromium | Passaram digitação, Enter, clique, clique duplo por coordenadas, rolagem, captura JPEG, criação e troca de páginas, navegação, leitura e busca simples |
| Segurança | Passaram Esc, botão Parar, recusa de alvo alterado, bloqueio de campo de senha antes da chamada à API e rejeição de ação fora da lista com nova observação |
| OpenAI e Anthropic | Passaram com respostas simuladas, incluindo múltiplas rodadas, resultado após clique, prévia e autorização de imagem |
| Instalação MV3 real | Bloqueada pela política administrativa da máquina de testes. A inicialização real do service worker, atalhos, integração com o painel nativo e chrome.debugger.attach continuam pendentes |
| APIs reais e IA local | Não testadas com chaves, faturamento ou modelo Gemini Nano disponível |
| Chrome e Edge em computador de usuário | Pendentes, incluindo possíveis conflitos de atalhos, permissões e depuração |

O teste de integração carregou os scripts do ZIP descompactado. O adaptador de teste simula chrome.runtime, chrome.tabs, chrome.storage e a conexão do depurador. As páginas, o DOM, os eventos de entrada e a captura foram executados em Chromium com uma sessão CDP real do Playwright. O painel foi carregado como documento. A simulação não valida a política de segurança ou o transporte entre contextos de uma instalação MV3. Nenhuma chamada real a um modelo foi cobrada.

## Reproduzir a partir das fontes

Para desenvolvimento, use Node.js, Python com Playwright e Chromium em /usr/bin/chromium. Esses programas não são necessários para o uso da extensão.

```sh
set -e
for f in tests/*.js tests/*.cjs; do node "$f"; done
node --test tests/agent-unit.mjs
python tests/mini-drag-browser-test.py
CEZ_HARNESS=1 python -B tests/agent-browser.py
python tests/package.py ../dist
```

Onde o navegador de testes aceitar extensões descompactadas, execute também `python -B tests/agent-browser.py` sem CEZ_HARNESS. Para testar uma pasta extraída, defina EXTENSION_PATH com o caminho absoluto. As respostas dos provedores continuam simuladas nesse teste.

## Aceitação manual pendente

Instale em um perfil de teste, abra o painel pelo ícone e a janela por atalho. Teste “role 500; leia” numa página pública longa. Confira o selo, a volta à posição original e Esc durante a execução. Com uma chave de uso limitado, escolha uma página pública sem dados privados e peça uma comparação de preços. Verifique os valores e recuse uma ação antes de repeti-la. Repita no Edge. Não use transações ou dados reais sensíveis nesses ensaios.
