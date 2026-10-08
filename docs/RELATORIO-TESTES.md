# Validação da reorganização · 08/10/2026

## Resultado

Compilações local e produção aprovadas. Nove testes unitários/estrutura aprovados. As 431 verificações de Rules passaram. Toda a suíte final de navegador passou com saída 0. Nenhum deploy ou acesso ao projeto remoto foi realizado.

## Origem e mudanças

Usamos os arquivos recentes em `public-facility` do ZIP `ORBIZ PRODUCAO (2).zip`, pois parte da raiz desse pacote estava antiga. HTML, estilos e lógica foram separados em `src/`, com entrada de CSS em `Style.css`. Imagens embutidas foram extraídas para arquivos. Foram adicionados documentação, configurações do VS Code, gitignore e modelo de Pull Request.

O HTML agora começa bloqueado e sem a tela de catálogo salva de uma sessão antiga. O login e as telas são montados pela aplicação. Os scripts aguardam o DOM por `defer`, preservando a ordem. Dois ícones ausentes no ZIP foram completados a partir da candidata PWA V8 local.

As regras e os índices permanecem idênticos aos anteriores:

- Rules SHA-256: `0A6EAE4DE9AC3B1BA56F22BC851BCFB223C587799868A3A1B98B1EECA708A187`.
- Indexes SHA-256: `BC34E8D33DA0CA4D21A16FA337AC65502B5547C3D10904C423802EC92AF37756`.

## Testes executados

| Grupo | Resultado |
|---|---|
| Compilação local/produção e verificação da candidata | Aprovado; Spark sem Functions, ambientes separados e PWA válido. |
| Testes unitários/estrutura | 9 aprovados: datas/jornadas, relatórios, configuração, todos os recursos locais presentes, inicialização bloqueada, defer e ordem do CSS. |
| Estoque — Rules | 70 verificações: transações, concorrência, saldo não negativo, histórico imutável, request.time e permissões. |
| Matriz de vendas — Rules | 203 verificações: vendas, catálogo, fornecedores, contas inativas, função protegida e administração exclusiva do ponto. |
| Ponto Spark inicial | 31 verificações: funcionários, unidades, GPS, sequência, timestamps, ocorrências, decisões e relatórios. |
| Ponto adversarial | 41 verificações: fraude direta, correções/auditoria, concorrência, sábado, domingo e virada do dia na Bahia. |
| Histórico/legado | 9 verificações de jornada histórica e auditoria; mais 11 de regras/consultas e 66 de módulos Orbiz e isolamento. |
| Provisionamento local | Perfil cliente, UTF-8, senha fora do log e duplicidade recusada. |
| Navegador integrado | Catálogo 400+ itens, fornecedores, orçamento/empresa persistidos, usuários, funcionários/unidades, GPS, ocorrência, correção, auditoria, CSV/PDF e celular. Zero erros JS e zero requisições externas. |
| Perfis | Administrador, vendedor, supervisor, auxiliar administrativo, técnico e auxiliar; permissões de edição/consulta verificadas. |
| Estoque móvel | Marca, busca, +/−, prévia, entrada, contagem, saldo insuficiente, edição, persistência, CSV e larguras 360/390/768/1280. |
| Login e visual | Checkbox por clique/teclado, persistência local/sessão, logout, tema, cadastro/recuperação, início e estoque responsivos. |
| Navegação | Barra com cinco funções e opções extras no menu; celular, tablet e computador sem rolagem horizontal. |
| PWA | Manifesto/ícones, service worker real, guia de instalação, operações recusadas sem internet, tela neutra offline, cache sem dados de conta e atualização com confirmação preservando formulário quando recusada. |

## Falhas encontradas e corrigidas

1. O PATH herdado do Windows usava `Path`, enquanto o runner criava `PATH`: normalizado para uma única chave, corrigindo a localização do Java.
2. A primeira tentativa de integrar os scripts separados inicializava o login antes de o elemento gate existir: os scripts da interface agora usam defer. A suíte de navegador foi repetida integralmente e aprovada.
3. Referências a ícones Apple/maskable sem os arquivos no ZIP: arquivos completados e todas as referências verificadas.

As evidências locais estão em `test-evidence/`. O primeiro log completo registra aprovação das 431 verificações de Rules e a falha inicial da interface; `v9-interface-final.log` registra toda a interface corrigida aprovada. Esses arquivos ficam fora do Git por padrão.

## Limitações e próximos passos

- A separação preserva scripts clássicos com estado global; não é uma reescrita completa com imports/exports, framework ou isolamento de módulos.
- Estilos calculados e estilos de impressão de documentos ainda podem aparecer nos geradores JavaScript. A interface principal usa o Style.css.
- Os testes foram feitos em Chrome no Windows, com emuladores e dados fictícios. Google em produção, GPS de aparelho real e instalação nativa do PWA em Android/Safari devem ser homologados em dispositivos reais depois da publicação autorizada.
- Sem backend, GPS pode ser falsificado pelo dispositivo; os cálculos de relatório continuam no navegador. A reorganização não muda essas limitações da versão Spark.
- Repositório GitHub ainda não criado/publicado; nenhum colaborador convidado. Consulte docs/GITHUB.md.
- A versão reorganizada ainda não substitui o site online. Consulte docs/PUBLICACAO.md quando decidir publicar.
