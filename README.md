# Cezbyte — Autonomous Browser Agent

Versão 6.5.1 para Chrome e Edge de computador, baseada no Cezbyte 5.6.0. A janela de comandos abre com **Ctrl+Shift+Y**. O botão da extensão continua abrindo o painel de atividade.  Confira a versão instalada na página de extensões.

## Dupla Claude e Codex

Deixe uma tarefa aberta em cada serviço. Quando o Cezbyte detectar atividade nos dois, o painel mostrará **Claude e Codex ativos** e o mascote se dividirá automaticamente. Cada um tem uma etiqueta e acompanha a própria tarefa, inclusive nas pausas para pensar.

- No Codex (`chatgpt.com/local/…` ou `chatgpt.com/codex/…`), o Codex fica grande e o Claude gira em volta dele.
- No Claude, o Claude fica grande e o Codex gira em volta dele.
- Nas demais páginas permitidas, incluindo a nova guia do Cezbyte e as conversas comuns do ChatGPT, os dois ficam pequenos, lado a lado.

Arraste o maior para mover a dupla. Quando estão lado a lado, você pode arrastar qualquer um. Com movimento reduzido, o menor fica parado ao lado do maior. Se a janela for pequena demais para a órbita, os dois ficam lado a lado.

Durante a dupla, a contagem de tarefas secundárias continua no painel e os miniagentes ficam ocultos. O controle do navegador pelo agente e a localização de erros pausam a dupla nessa aba. Quando só um serviço continua ativo, o mascote volta ao tamanho escolhido no painel.

## Tamanho do mascote

Clique no ícone do Cezbyte na barra do navegador. Abaixo de **Atividade**, arraste **Tamanho do mascote** para a esquerda ou use o botão **−**. O ajuste vai de 48 a 220 px, em passos de 4 px. A extensão salva o valor automaticamente neste navegador e aplica o tamanho às abas abertas e à nova guia. **Restaurar padrão** volta a 132 px sem alterar a posição salva. Durante o controle pelo agente, o mascote usa temporariamente no máximo 64 px.

## Nova guia e continuidade entre abas

Ao abrir uma guia normal, o Cezbyte substitui a página padrão pela sua própria tela com o mascote, relógio, busca e atalhos. Se o navegador pedir confirmação, mantenha a alteração para ver o mascote. A permissão `search` permite enviar uma busca ao mecanismo padrão do navegador quando você pressiona Enter. Endereços de sites também podem ser abertos diretamente.

Use **Adicionar** para criar um atalho ou **⋮** para editar e remover. Os atalhos do Cezbyte são locais. A extensão não importa o histórico nem os atalhos da página padrão. Outra extensão ou uma política do navegador pode controlar a nova guia. O mascote não aparece em páginas internas protegidas, como configurações, nem substitui a página anônima.

Ao mudar de aba, a extensão recupera a posição, a atividade, o sono e as reações ainda em curso. Após arrastar o mascote nesta versão, a posição também se adapta às proporções da janela. O olhar segue o ponteiro da página atual. O arraste em andamento e o cursor do agente continuam restritos à página em uso.

## Gestos do mascote

Experimente quando o Cezbyte estiver em repouso, sem tarefas ou alertas pendentes.

- Pare o ponteiro sobre o mascote por cerca de meio segundo para receber uma piscadela.
- Para fazer carinho, mantenha pressionado por 0,75 segundo sem arrastar ou faça duas idas e voltas amplas no rosto em até 1,6 segundo. Espere a piscadela terminar antes de começar o gesto. Os olhos viram corações.
- Arraste o mascote para reposicioná-lo. Ele se inclina na direção horizontal do movimento e dá um pequeno salto ao pousar.
- Um clique curto continua abrindo o status ou reconhecendo um alerta.

Durante as tarefas, procure os pontos animados enquanto ele pensa, os olhos concentrados e o símbolo de código enquanto programa e a lupa quando o agente lê a página. Uma conclusão dispara uma comemoração curta. O sinal verde permanece até o reconhecimento. Os gestos de brincadeira são desativados quando o navegador pede redução de movimento.

## Monitor automático do Codex Web

Abra uma tarefa em https://chatgpt.com/codex ou na rota `chatgpt.com/local/…` e deixe a aba aberta. Não precisa abrir a janela do agente nem cadastrar chave. O mascote indica pensamento ou execução. Clique na notificação para voltar à tarefa. O painel mostra a atividade e a contagem de abas e tarefas acima do ajuste de tamanho.

O monitor interpreta controles de parada e indicadores de estado em português e inglês no DOM. Não acessa APIs privadas nem envia conversas para modelos. A conclusão é inferida após uma atividade observada encerrar ou perder os indicadores por cinco segundos. Isso não garante sucesso do código. Mudanças de interface, abas suspensas ou páginas com várias tarefas podem causar atrasos, omissões ou alertas incorretos. Não acompanha o CLI, aplicativo desktop ou IDE.

## Instalação

1. Extraia **Cezbyte-6.5.1.zip** para uma pasta permanente. O pacote de uso contém a extensão e a documentação. Nenhum servidor, executável, Node.js ou Python é necessário.
2. No Chrome abra `chrome://extensions`. No Edge abra `edge://extensions`. Ative **Modo do desenvolvedor**.
3. Se você já usa o 5.6, evite executar duas cópias. Para atualizar uma extensão descompactada, guarde uma cópia da pasta antiga, mantenha o mesmo caminho de instalação e recarregue a extensão após atualizar os arquivos. Uma instalação em outro caminho pode receber outro ID e armazenamento separado.
4. Para uma nova instalação, escolha **Carregar sem compactação** e selecione a pasta que contém `manifest.json`. Confira as permissões. Use uma versão atual do navegador e permita acesso ao site que deseja controlar. Recarregue abas já abertas.
5. Abra um site público HTTPS. Pressione **Ctrl+Shift+Y** (no Mac, Command+Shift+Y) ou abra **Opções da extensão** nos detalhes do Cezbyte. Se houver conflito, configure os atalhos em `chrome://extensions/shortcuts` ou `edge://extensions/shortcuts`.

## Primeiro uso

Escolha a aba na janela do agente. O modo inicial **Comandos simples** funciona sem IA e sem custo de API. Numa página com um campo de busca identificado, escreva **pesquise café** e clique em **Executar tarefa**. Confira o site, autorize a leitura e confirme o Enter. Para uma demonstração sem formulário, tente **role 500; leia** numa página longa.

Para um pedido livre, escolha uma IA antes de executar. Por exemplo, abra uma página de produtos e peça “Compare os três cafés mais baratos nesta página, calcule o preço por quilo e mostre uma tabela”. O agente recebe o objetivo e a observação, valida uma ação por vez, executa e lê novamente. O resultado aparece na janela. Confira as conclusões da IA. Cada tarefa começa sem a memória da anterior.

Mantenha a janela do agente aberta ao lado do navegador. O mascote usa o tamanho reduzido durante o controle, respeitando as preferências de visibilidade e movimento. O selo IA indica o controle do agente inclusive em comandos simples. A janela mostra o histórico das últimas 100 atividades até ser fechada.

**Interrompa com Parar, Esc na janela ou na página controlada, ou Ctrl+Shift+9**. Em uma página em carregamento, prefira Parar ou o atalho global. Parar cancela as próximas operações e solicitações pendentes. Ações já realizadas não são desfeitas. Se fechar a janela à força, a marca visual pode levar até 15 segundos para sumir.

## Escolha do modelo

- **OpenAI** usa [Responses API](https://platform.openai.com/docs/api-reference/responses). Informe uma chave da API e um modelo disponível na sua conta, inicialmente `gpt-4.1-mini`. O conector solicita saída JSON e usa `store:false`.
- **Claude** usa [Messages API](https://platform.claude.com/docs/en/api/messages) com a chave pessoal da Anthropic e o modelo configurável, inicialmente `claude-sonnet-4-6`. Usa acesso direto do navegador.
- **Chrome** usa [Prompt API](https://developer.chrome.com/docs/ai/prompt-api) de texto quando a instalação oferece `LanguageModel` e o dispositivo suporta Gemini Nano. Pode exigir espaço, hardware compatível e download do modelo. Prefira inglês. Não presuma disponibilidade no Edge.
- **Comandos simples** interpreta uma lista limitada em português. Exemplos válidos incluem `digite café em Buscar; enter em Buscar; leia`, `clique em Aplicar`, `mova em Buscar`, `clique duas vezes em 150,330`, `role -400`, `capture`, `aguarde`, `abra https://example.org`, `nova aba https://example.org; aba 1`. As coordenadas são pixels CSS a partir do canto superior esquerdo da área da página. O nome do elemento deve ser inequívoco. A captura fica na janela.

As APIs remotas requerem internet, conta de desenvolvedor, chave e saldo ou cota. Cada etapa pode gerar cobrança. Assinar ChatGPT ou Claude não fornece automaticamente créditos de API. O comando é dado **na janela do agente**. A extensão não captura conversas do ChatGPT, Claude ou Codex para executar instruções.

**Codex e MCP.** Um [cliente MCP como o Codex](https://developers.openai.com/codex/mcp/) precisa de um servidor compatível. Uma extensão MV3 sozinha não fornece um processo stdio ou um servidor HTTP permanente. A ponte opcional 5.6 para Claude Code foi preservada apenas no ZIP de fontes, com documentação histórica. O painel de atividade não inclui controles MCP. A ponte é um fluxo separado, externo ao modo somente navegador. Não foi testada com Codex ou Claude Code reais.

## Autorização e segurança

- A autorização vale por origem e tarefa. Um redirecionamento pode carregar outro site, mas a leitura depende de nova autorização. O agente usa a aba selecionada e as que ele cria. Limites de cinco abas, cinco minutos, 24 rodadas e duas tentativas consecutivas de recuperação para falhas previstas.
- Cliques, teclas, URLs e escrita fora de uma busca literal exigem confirmação. Leia o destino e o texto. Recuse qualquer ação inesperada. Se um pedido reproduzir conteúdo de página enganoso, ignore-o. Não autorize compras, transferências ou envios sensíveis. Não use em bancos, páginas de autenticação, prontuários ou documentos confidenciais.
- O agente filtra campos protegidos e alguns padrões de credenciais. Trata a página como dados não confiáveis. Uma lista fechada de ações impede execução arbitrária de JavaScript pelo modelo. Essas proteções são parciais. Páginas maliciosas podem trocar alvos ou induzir a IA a errar.
- Nas APIs remotas, o provedor recebe objetivo, origem, título, texto do recorte visível, estrutura e rótulos dos controles, incluindo alguns fora da tela, além do histórico da tarefa. A imagem só é enviada após prévia e autorização. Informações pessoais podem aparecer nesses dados. O histórico inclui dados das páginas anteriores da mesma tarefa.
- A chave fica na memória da janela. Feche-a ao terminar. Nunca distribua uma extensão com chave embutida. Use uma chave com orçamento limitado em perfil confiável. Em produção compartilhada prefira um servidor de gestão de credenciais, que exigiria infraestrutura externa.
- A permissão ampla `debugger` permite CDP e pode exibir um aviso do navegador. O agente conecta para cada operação que precisa de CDP e desconecta depois. As permissões originais mantêm monitoramento, armazenamento, notificações, abas, painel e alarmes. As novas origens de API são fixas.

## Limites e solução de problemas

Páginas internas do navegador, lojas de extensões, iframes, documentos protegidos e controles em shadow DOM de terceiros não são alvos suportados. O agente aceita HTTPS e loopback HTTP de desenvolvimento. Use páginas carregadas e feche o DevTools se houver conflito de depuração. Se a aba perder a seleção, selecione-a e reinicie a tarefa. Abas abertas espontaneamente por um site não entram automaticamente na tarefa.

A árvore semântica é uma representação reduzida do DOM e ARIA, sem a árvore nativa completa do Chromium. A visão usa JPEG da área da página, com possível diferença de escala em telas de alta densidade. O modelo local trabalha só com texto. Páginas extensas podem exceder o contexto do modelo. Em erros HTTP, confira a chave, modelo, crédito, restrições de rede e limites. Veja [TESTES.md](TESTES.md) para a cobertura real e [ARQUITETURA.md](ARQUITETURA.md) para a auditoria e os módulos.
