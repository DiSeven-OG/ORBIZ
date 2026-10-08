# Compartilhar pelo GitHub

Nenhum repositório foi criado ou atualizado automaticamente. Estas instruções são para sua publicação manual.

1. Extraia e abra a pasta `ORBIZ-VSCODE` no VS Code.
2. Confira os arquivos em **Controle do Código-Fonte**. Se usar Git pela primeira vez, configure seu nome e e-mail de autor no Git.
3. Inicialize o repositório local e faça o primeiro commit:

```powershell
git init
git add .
git status
git commit -m "Organiza Orbiz em módulos, estilos e documentação"
git branch -M main
```

4. No GitHub, crie um repositório chamado `orbiz`. Escolha **Private** se o catálogo e os dados da empresa não devem ser públicos. Crie sem README, licença ou gitignore adicionais, pois o projeto já contém seus próprios arquivos.
5. Copie a URL do seu repositório. No terminal, substitua `SEU-USUARIO` pelo seu usuário real:

```powershell
git remote add origin https://github.com/SEU-USUARIO/orbiz.git
git push -u origin main
```

6. Em **Settings → Collaborators**, convide seus amigos pelos usuários do GitHub. Compartilhar o código não exige dar a eles acesso ao Firebase de produção.

Antes do push, confira `git status`: não devem aparecer `node_modules`, `public`, `public-facility`, logs, `.env` ou credenciais. O `.gitignore` já cobre esses arquivos. Não publique backups do Firestore, senhas reais ou arquivos de conta de serviço. Não inclua o ZIP inteiro como arquivo dentro do repositório.

## Trabalhar em melhorias

Cada pessoa clona o repositório, instala com `npm ci`, usa os emuladores e cria uma branch para a mudança. Depois abre uma Pull Request com a descrição da alteração e os testes realizados. Revise antes de incorporar na main. Publicar código no GitHub não publica o site no Firebase.

Não há licença de código aberto presumida. Antes de tornar o projeto público com permissão de uso por terceiros, escolha uma licença apropriada com o responsável pelo projeto.
