# Atualização 6.5.0

O service worker agrupa as abas ativas por serviço e envia `snapshot.duo` com o estado e o horário de início de cada um quando ambos estão ativos. Ele prioriza a programação entre várias sessões do mesmo serviço e ignora registros vencidos e atividades de automação. Uma conclusão pendente continua acessível sem interromper a animação da tarefa que segue ativa.

Cada página escolhe o destaque a partir da URL atual, inclusive em navegações do ChatGPT sem recarga. O módulo `mini-layout.js` calcula os limites do arraste, a posição dos dois mascotes e a órbita de dez segundos pelo relógio compartilhado. O segundo canvas só é desenhado durante a dupla. O arraste salva a posição proporcional ao espaço disponível para o conjunto.

# Atualização 6.4.0

O painel grava o tamanho do mascote na preferência local size. As abas e a nova guia recebem as mudanças pelo evento de armazenamento. O controle pelo agente limita o tamanho a 64 px e respeita tamanhos menores.

# Atualização 6.3.0

O service worker guarda horários de atividade, despertar e reação na sessão. A extensão transmite somente o tipo de gesto reconhecido e os horários relevantes para sincronizar o mascote. O movimento do ponteiro e o conteúdo de teclas ficam na aba. As reações expiram pelo relógio compartilhado. O armazenamento local preserva a posição do mascote, as dimensões úteis no último arraste e os atalhos da nova guia.

A página declarada em chrome_url_overrides carrega os mesmos scripts de animação e monitoramento visual das abas comuns. Os scripts do agente de automação não rodam na nova guia. A página usa chrome.search.query para a busca.

# Atualização 6.2.0

As expressões usam curvas temporais e desenho vetorial em motion.js, inspirados nas sequências do MuseCharm fornecidas pelo usuário. O pacote dispensa a folha de imagens e o GIF de referência. Os gestos em content.js só alteram a animação local e cedem prioridade à atividade real. O agente usa a lupa durante a observação.

# Atualização 6.1.2

Painel lateral reduzido a cabeçalho e atividade. Os controles antigos e o cliente da ponte MCP foram retirados do painel. As descrições abaixo são históricas.

# Atualização 6.1.0

O módulo codex.js observa mudanças no DOM em rotas /codex e /local do chatgpt.com, inclusive navegação interna. O worker valida a origem e encaminha os estados ao mascote e às notificações. O painel original recebeu ajustes de texto, contagem e identificação do provedor. A análise abaixo refere-se à versão anterior.

# Cezbyte 6.0.0 · auditoria e implementação

## Inspeção dos anexos

A base 5.6.0 contém 31 arquivos. A referência Claude 1.0.117 contém 525 arquivos, incluindo 399 scripts JS. A inspeção estática percorreu os dois pacotes e mapeou manifestos, pontos de entrada, chamadas de APIs do Chromium e nomes de operações CDP. A referência é uma distribuição compilada. A varredura não equivale a uma revisão semântica linha por linha de todas as dependências. A extensão Claude não foi executada nem redistribuída.

O Claude separa carregador de service worker, scripts de acessibilidade e cursor, indicador visual, painel, opções e integração com sites. Os pacotes de execução de atalhos e prompts contêm operações de mouse, teclado, captura, DOM, navegação, rede e execução de scripts. Também há indícios de prompts salvos, agendamento, grupos de abas, Google Meet, captura de vídeo, diagnóstico de rede, downloads, políticas corporativas e comunicação nativa. Esses recursos extras e os mecanismos privados de autenticação não foram incorporados. O novo motor foi escrito sobre as APIs públicas. Não usa a chave de assinatura, código, fontes ou endpoints internos da referência.

## O que foi preservado

Os arquivos popup.html, popup.js, popup.css e bridge-panel.js do menu e painel 5.6 permanecem idênticos. Também permanecem os ícones e o mascote, o motor de animação, posições, preferências, miniagentes arrastáveis, estados de sono e despertar, monitoramento local do Claude, rascunhos, alertas, notificações, lembretes de limites e ferramentas manuais. O arquivo content.js ganhou uma prioridade temporária de animação. O arquivo background.js ganhou o tratamento dos atalhos. O armazenamento existente mantém suas chaves. A documentação histórica e a ponte antiga acompanham as fontes.

## Fluxo novo

| Componente | Responsabilidade |
| --- | --- |
| manifest.json e background.js | Uma extensão MV3, um service worker, painel original e atalhos para abrir ou interromper o agente |
| agent/index.html, agent/agent.css e agent/app.js | Janela própria, seleção da aba e modelo, autorizações, bloqueio de tarefas simultâneas, log em memória e parada |
| agent/planner.mjs | Interpretador local, Prompt API, Responses API, Messages API e análise de JSON |
| agent/policy.mjs | Lista de ações, campos obrigatórios, referências, coordenadas, URLs, teclas e limites |
| agent/engine.mjs | Planejamento iterativo, novas observações, recuperação, autorização por origem, abas, CDP, captura e cancelamento |
| agent/page.js | Observação no contexto isolado, estrutura semântica, filtragem, verificação de alvos, rolagem, cursor e redução temporária do mascote |
| content.js e motion.js | Desenho e animações originais, preferências e posição de repouso |

A janela controla o ciclo para que a execução não dependa da duração de vida do service worker MV3. As mensagens usam um espaço de nomes separado, com checagem de remetente. A cada rodada o agente lê novamente a página, cria referências curtas, valida uma ação e confere a origem e o documento. Para ações de ponteiro também confere o elemento sob o ponto e sua identidade depois da autorização. O Chrome executa a entrada via Input.dispatchMouseEvent, Input.dispatchKeyEvent e Input.insertText. A captura usa Page.captureScreenshot. A animação suave é do cursor visual e do mascote. O movimento CDP vai diretamente ao destino. A automação não move o mouse do sistema operacional.
