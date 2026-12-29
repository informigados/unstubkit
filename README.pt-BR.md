# 🔎 UnstubKit

[![Versão 1.0.0](https://img.shields.io/badge/vers%C3%A3o-1.0.0-2563eb)](https://github.com/informigados/unstubkit/releases/tag/v1.0.0)
[![CI](https://github.com/informigados/unstubkit/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/informigados/unstubkit/actions/workflows/ci.yml)
[![Node.js 22 ou superior](https://img.shields.io/badge/Node.js-22%2B-43853d?logo=node.js&logoColor=white)](#-primeiros-passos)
[![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-64748b)](LICENSE)

**Encontre funcionalidades incompletas antes de publicar.**

O UnstubKit é um analisador estático, local e leve para projetos web. Ele identifica sinais como eventos com funções vazias, respostas simuladas, links provisórios e rotas incompletas. Foi pensado para o desenvolvimento assistido por IA e funciona sem IA, chaves de API, serviços externos ou dependências npm em tempo de execução.

[🇺🇸 English](README.md) · [Regras](#-regras) · [Saída de demonstração](docs/demo-output.txt) · [Contribuir](CONTRIBUTING.md)

## 🧭 Por que usar o UnstubKit?

O UnstubKit aponta pendências que podem passar despercebidas numa revisão visual, como um botão bem acabado com um evento de clique vazio.

- **Análise somente leitura** · O código do projeto é lido sem execução ou edição.
- **Ocorrências detalhadas** · Cada sinal traz regra, gravidade, arquivo relativo, linha, coluna e uma sugestão.
- **Adoção com linha de base** · Registre as ocorrências existentes e bloqueie apenas as novas na CI.
- **Relatórios portáteis** · Texto, JSON, HTML autônomo com busca e filtros e anotações no GitHub Actions.
- **Zero dependências em tempo de execução** · Basta ter o Node.js. A análise roda localmente.

Use os sinais como pontos de revisão e confirme o comportamento com testes funcionais.

## 🚀 Primeiros passos

Requer Node.js 22 ou superior. Clone o repositório pelo menu **Code** no GitHub ou baixe o ZIP. Na raiz do repositório, rode a demonstração ou analise seu próprio projeto.

```sh
node bin/unstubkit.js scan examples/demo
node bin/unstubkit.js scan /caminho/do/seu/projeto
```

Para instalar o comando globalmente a partir da cópia local:

```sh
npm install -g .
unstubkit scan .
unstubkit rules
```

Esses comandos instalam a CLI diretamente da cópia local.

### 📋 Exemplo de saída

Este trecho da saída vem do projeto propositalmente incompleto em `examples/demo`.

```text
UnstubKit | unfinished-work scan

Scanned 3 files. 10 signals: 10 new, 0 known.
New by severity: 3 high / 4 medium / 3 low.
Skipped: 0 oversized, 0 non-text, 0 symlinks, 0 excluded paths.

[LOW / new] UK007 Placeholder content
  App.jsx:5:10
  Replace placeholder copy with final content or confirm it is intentional.
[HIGH / new] UK002 Empty UI event callback
  App.jsx:6:15
  Connect the event to real behavior; check if the control should be disabled until implemented.
```

### 📊 Relatório HTML

```sh
unstubkit scan . --format html --output unstubkit-report.html
```

Abra o arquivo em um navegador. O relatório inclui busca, filtros por gravidade e situação, localização, sugestões de correção e temas claro e escuro. Ele funciona sem recursos externos. Baixe e abra [docs/demo-report.html](docs/demo-report.html) para ver a demonstração ou gere o arquivo com `npm run demo:html`.

### 🚦 Bloqueie novas pendências na CI

Registre as ocorrências atuais e revise o resultado antes de versionar a linha de base.

```sh
unstubkit baseline . --output .unstubkit-baseline.json
unstubkit scan . --baseline .unstubkit-baseline.json --fail-on high
```

Com `high`, só uma ocorrência **nova** de gravidade alta reprova a análise. Use `medium` para bloquear ocorrências médias e altas ou `low` para bloquear qualquer ocorrência nova. Os sinais já conhecidos continuam visíveis.

A linha de base guarda identificadores hash. Cada ID considera a regra, o caminho relativo, o trecho correspondente, o conteúdo da linha inicial e a ordem das duplicatas. Inserir linhas fora do trecho costuma preservar o ID. Editar a ocorrência, mover o arquivo ou alterar duplicatas pode gerar outro ID. Um ID ausente pode indicar mudança no escopo ou no arquivo. Mantenha as mesmas opções entre análises e revise mudanças na linha de base antes de atualizá-la.

## ⌨️ Comandos

| Comando ou opção | Finalidade |
| --- | --- |
| `unstubkit scan [diretório]` | Analisa um diretório. O padrão é o diretório atual. |
| `unstubkit baseline [diretório] --output ARQUIVO` | Registra IDs de uma análise completa com ao menos um arquivo analisado. |
| `unstubkit rules` | Lista as regras disponíveis. |
| `--format text\|json\|html\|github` | Seleciona o formato de saída. O padrão é `text`. |
| `--output ARQUIVO` | Salva o resultado em um arquivo. A pasta de destino deve existir. |
| `--baseline ARQUIVO` | Marca IDs registrados como conhecidos. |
| `--fail-on none\|low\|medium\|high` | Define a gravidade mínima que reprova novas ocorrências. O padrão é `none`. |
| `--include-tests` | Inclui caminhos de testes, demonstrações, exemplos, fixtures e documentação. |
| `--exclude CAMINHO` | Exclui um caminho relativo ou qualquer item com o nome indicado. Pode ser repetido e usa valores literais. |
| `--max-kb N` | Limita o tamanho de cada arquivo em KiB. O padrão é 512 e o máximo é 10240. |
| `--force` | Permite sobrescrever um arquivo de saída existente. |
| `--help` / `--version` | Exibe a ajuda ou a versão. |

**Códigos de saída** · **0** para análise completa e critério aprovado, **1** para critério configurado reprovado e **2** para erro, análise incompleta ou nenhum arquivo compatível analisado. O relatório é gerado antes de retornar o código de saída da análise.

## 📏 Regras

| ID | Gravidade | Sinal |
| --- | --- | --- |
| UK001 | Alta | Erro explícito de funcionalidade não implementada |
| UK002 | Alta | Evento de interface no estilo JSX com função vazia |
| UK003 | Média | Bloco `catch` vazio |
| UK004 | Média | Retorno ou resposta usando uma variável reconhecida de dados simulados |
| UK005 | Alta | Rota HTTP no estilo Express com função vazia |
| UK006 | Baixa | Link vazio ou apontando apenas para `#` |
| UK007 | Baixa | Texto provisório Lorem ipsum |
| UK008 | Média | Comentário indicando implementação pendente |
| UK009 | Média | Resposta explicitamente marcada como simulada |

A gravidade indica a prioridade de revisão. Confirme cada ocorrência no contexto do projeto.

## 🔍 Escopo e limitações

- Extensões aceitas: JS, JSX, TS, TSX, MJS, CJS, MTS, CTS, HTML, HTM, Vue, Svelte e PHP. O suporte à sintaxe varia por regra.
- A análise usa expressões regulares. Pode deixar de encontrar pendências ou sinalizar simulações intencionais, âncoras, exemplos, comentários em linha e strings. Para validar o comportamento, execute testes unitários, de integração e de ponta a ponta.
- Caminhos ocultos, dependências, pastas comuns de build, arquivos JS minificados e caminhos comuns de teste, exemplo e documentação são ignorados por padrão. Arquivos fora de UTF-8, binários, arquivos acima do limite e links simbólicos internos também são ignorados.
- Use `--exclude` para ignorar caminhos adicionais. A ferramenta usa exclusões próprias, independentes do `.gitignore`. Confira a seção **Scan scope** do relatório.
- Analise um diretório local confiável e evite alterar arquivos durante a leitura. Os relatórios incluem caminhos relativos, IDs, localizações e hashes. Revise essas informações antes de compartilhar.

## 🛠️ Integração e desenvolvimento

```sh
npm ci
npm test
npm run demo
npm run demo:html
npm pack --dry-run
```

A CI do repositório cobre Linux, macOS e Windows com Node.js 22 e 24. Para usar o [workflow de exemplo](examples/unstubkit-workflow.yml) em outro projeto, copie-o para `.github/workflows/unstubkit.yml` e versione a linha de base gerada para esse projeto. O workflow instala o UnstubKit a partir da tag `v1.0.0`.

A API JavaScript também está disponível.

```js
import { scanProject, toText, exitCode } from 'unstubkit';

const report = await scanProject('.', {exclude: ['generated']});
console.log(toText(report));
process.exitCode = exitCode(report, 'high');
```

## 📝 Histórico de versões

Consulte as notas da versão 1.0.0 em [CHANGELOG.md](CHANGELOG.md).

## 👥 Autores

- [Alex Brito](https://github.com/alexbritodev)
- [INformigados](https://github.com/informigados)

## 📄 Licença

[MIT](LICENSE) © 2026 INformigados.
