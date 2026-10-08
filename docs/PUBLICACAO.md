# Publicação manual

Não é necessária para abrir no VS Code ou compartilhar no GitHub. Nenhum deploy foi executado na preparação desta versão.

Depois de testar e de o responsável autorizar a publicação:

```powershell
npm run build:production
npm run check
```

Confirme o projeto `orbiz-facility`, a conta Firebase correta e a pasta `public-facility`. Este projeto não muda as regras existentes; para publicar somente o código reorganizado, o comando manual é:

```powershell
node .\node_modules\firebase-tools\lib\bin\firebase.js deploy --project orbiz-facility --config firebase.facility.json --only hosting
```

Somente se houver uma mudança de Rules/Indexes revisada e autorizada, publique esses recursos separadamente:

```powershell
node .\node_modules\firebase-tools\lib\bin\firebase.js deploy --project orbiz-facility --config firebase.facility.json --only firestore:rules,firestore:indexes
```

Nunca use um deploy sem `--only` ou inclua Functions. Os comandos desta página são instruções; não são executados por build, testes ou GitHub.
