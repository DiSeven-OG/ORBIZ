# Organização e compatibilidade

A origem é a pasta `public-facility` do ZIP fornecido, que continha a versão recente publicada. Os arquivos da raiz desse ZIP estavam parcialmente desatualizados. Regras e índices foram preservados byte a byte. Dois ícones adicionais do PWA foram recuperados da candidata V8 local, para completar as referências do manifesto e do HTML.

## Compilação

`src/js/order.json` declara a ordem dos arquivos que formam `app.js`. São scripts clássicos com estado compartilhado, não módulos ES independentes. A compilação concatena os trechos para preservar a declaração antecipada de funções e a integração atual. Não carregar cada trecho isoladamente no HTML: algumas funções são usadas antes de sua declaração no arquivo seguinte. O SDK Firebase é o módulo ES separado, compilado pelo esbuild.

A divisão por responsabilidade permite manutenção sem reescrever a aplicação ou introduzir um framework. Uma futura migração para imports/exports pode ser feita em etapas, com testes de regressão. Funções globais e listeners compartilhados são uma limitação técnica ainda existente.

`Style.css` mantém a ordem original de precedência: PWA, base, layout, orçamento, estoque, login, área interna e navegação. O esbuild resolve os imports e gera um único CSS em cada saída. O service worker ganha uma versão derivada de todos os arquivos compilados e mantém o cache restrito a recursos públicos neutros. Nenhum dado de conta entra nesse cache.

## Ambientes

`.firebaserc`, `firebase.json` e `firebase.local.json` apontam o desenvolvimento para `orbiz-seven` e emuladores. `configuracao-facility.json` contém a configuração pública do cliente Firebase; não é credencial administrativa. `firebase.facility.json` define somente Hosting, Rules e Indexes de produção. Não há Functions.

Os scripts locais removem credenciais de ambiente e bloqueiam acesso a serviços remotos durante os emuladores. Não substitua regras por permissões abertas para desenvolver. Funções e permissões continuam sendo validadas no Firestore, incluindo request.time e registros de auditoria.

## Portabilidade

Node 22 e Java 21+ devem estar no PATH. O runner aceita Java portátil em `ferramentas/java/bin`, sem incluir essa ferramenta no Git. Opcionalmente `ORBIZ_EMULATOR_CACHE` aponta um cache local já instalado. Parte dos testes de UI admite `ORBIZ_BROWSER_PATH`; outros têm o caminho padrão do Chrome Windows. Para macOS/Linux, ajuste apenas o local do executável do navegador nesses testes ou use o Chromium instalado pelo Playwright. A aplicação web não depende desse caminho.

Não incluímos downloads, node_modules, credenciais, dados exportados nem evidências antigas na distribuição. O lockfile é versionado para reproduzir as dependências.
