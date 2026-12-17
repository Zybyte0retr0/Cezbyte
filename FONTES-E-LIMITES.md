# Cezbyte 5.6 — Referências técnicas

Implementação própria sobre Cezbyte 4.0. Nenhum código dos projetos externos ou CRX foi incorporado.

- BrowserKing: https://github.com/Mushisushi28/BrowserKing/blob/master/README.md — inspiração para separar painel, ferramentas de leitura e ação, e adaptadores. O projeto usa chaves de API próprias; esse mecanismo não foi incorporado, para preservar a utilização da sessão web sem API adicional. Seu README declara MIT; não foi possível confirmar um arquivo LICENSE no caminho padrão.
- Open Claude in Chrome: https://github.com/noemica-io/open-claude-in-chrome/blob/main/README.md e https://github.com/noemica-io/open-claude-in-chrome/blob/main/host/mcp-server.js — inspiração para MCP stdio e ponte local. O README declara MIT, mas o arquivo LICENSE consultado estabelece PolyForm Noncommercial 1.0.0: https://github.com/noemica-io/open-claude-in-chrome/blob/main/LICENSE. Não incorporamos o código, a remoção de bloqueios nem o modo de execução arbitrária.
- CRX LKIAFFAAILMMPPNDGJMDBGPMBMIGGHNF_1_0_0_0: Claude Code Browser Control 1.0.0. Inspeção estática do manifesto, background, offscreen e popup. Inspiração: comunicação local, estado de conexão e comandos. Não executado. Não incorporamos código, mecanismo de licença, WebSocket sem pareamento, permissões de cookies, debugger, management ou clipboard.

O MCP é implementado com Node.js nativo e HTTP autenticado em loopback. Não usa o OAuth da extensão oficial. O modo Web é assistência manual; o modo CLI expõe oito ferramentas independentes, sem afirmar compatibilidade integral com Anthropic. Nenhum repositório remoto foi modificado.

Na versão 5.4, a contagem de tarefas é heurística, obtida exclusivamente pela interface visível do Claude. Não diferencia processos de shell de subagentes de IA. Se o contador não estiver exposto, não inventa uma contagem.
