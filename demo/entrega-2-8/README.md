# Toolkit local da Entrega 2.8 — cópia sanitizada

Esta pasta preserva, de forma versionável, os scripts e relatórios usados na homologação local da Entrega 2.8. Ela **não contém credenciais, PINs, tokens, banco, volume Docker, logs ou dados privados**. O estado privado é gerado em `private/` e ignorado pelo Git.

A cópia original permanece no computador em `pasta privada local da demonstração`, também ignorada pelo Git. Nada de `develop` ou `main` foi alterado para criar esta preservação.

## O que está aqui

- `demo-control.mjs` — ciclo de vida da demonstração: criar, iniciar, consultar e parar.
- `preparar.mjs` — preparação de unidades, funcionários, permissões, cardápio, mesas e exemplos.
- `validar.mjs`, `validar-dados.mjs`, `validar-fluxos.mjs`, `validar-atendimento.mjs` — validações locais.
- `snapshot.mjs` — fotografia sanitizada do estado da demonstração.
- `ajustar-permissoes.mjs` — ajuste pontual das capacidades de cozinha/bar.
- `resetar-demo.mjs` — limpeza do estado privado e do container/volume exclusivos.
- `DemoBootstrap.java` — criação inicial de proprietário, gerente e unidades no banco exclusivo.
- `INICIAR-KITCHEN-TABLE-2-8.ps1`, `PARAR-KITCHEN-TABLE-2-8.ps1`, `STATUS-KITCHEN-TABLE-2-8.ps1` — atalhos PowerShell.
- `docs/` — relatório de encerramento, relatório de validação e guia operacional sanitizados.
- `demo.env.example` — exemplo de configuração por variáveis de ambiente, sem segredos.

## Pré-requisitos

- Windows com PowerShell.
- Node.js 24.
- Java 17 (`java` e `javac`).
- Docker Desktop com PostgreSQL 16.
- Build Maven anterior contendo:
  - `target/kitchen-table-api-0.1.0-SNAPSHOT.jar`
  - `target/surefire-reports/TEST-com.kitchentable.funcionarios.FuncionariosPostgresTest.xml` (o script extrai o classpath desse relatório)

O toolkit usa o JAR já compilado e as migrações Flyway V1–V23. Ele não recompila o backend nem altera o código de produção.

## Configuração

Copie `demo.env.example` como referência e defina as variáveis no terminal. O diretório de estado deve ficar **fora do Git** ou em `private/`, que já é ignorado.

```powershell
$env:KT_DEMO_REPO = "C:\caminho\para\kitchen-and-table"
$env:KT_DEMO_STATE_DIR = "$env:LOCALAPPDATA\kt-demo-28"
$env:KT_DEMO_DOCKER_BIN = "C:\caminho\para\docker.exe"
$env:KT_DEMO_JAVA_BIN = "C:\caminho\para\java.exe"
$env:KT_DEMO_BASE = "638e94f0dfcedf029f26a3fe9833f9d0b61ade86"
$env:KT_DEMO_PORT = "18088"
```

Se `KT_DEMO_STATE_DIR` não for definido, o padrão é `demo/entrega-2-8/private`.

## Iniciar, consultar e parar

Na pasta `demo/entrega-2-8`:

```powershell
# Iniciar (Docker Desktop precisa estar aberto)
powershell -NoProfile -ExecutionPolicy Bypass -File .\INICIAR-KITCHEN-TABLE-2-8.ps1

# Consultar estado, saúde e URL
powershell -NoProfile -ExecutionPolicy Bypass -File .\STATUS-KITCHEN-TABLE-2-8.ps1

# Parar somente esta demonstração, preservando banco e volume
powershell -NoProfile -ExecutionPolicy Bypass -File .\PARAR-KITCHEN-TABLE-2-8.ps1
```

A primeira inicialização cria:

- `private/private.json` — estado e segredos gerados;
- `private/postgres.env` — credenciais do PostgreSQL;
- `private/ACESSOS-TESTE.md` — e-mails, senhas e PINs fictícios;
- `private/logs/` — logs do backend;
- `private/runtime/` — cópia do JAR usada na demonstração.

**Nunca** faça commit desses arquivos. Eles estão cobertos pelo `.gitignore` local.

## Validações e reset

Com a demonstração disponível:

```powershell
node .\snapshot.mjs
node .\validar.mjs
node .\validar-dados.mjs
node .\validar-fluxos.mjs
node .\validar-atendimento.mjs
```

O `validar-fluxos.mjs` e o `validar-atendimento.mjs` criam e quitam comandas fictícias; execute-os apenas em ambiente descartável e depois faça o reset.

```powershell
node .\resetar-demo.mjs
```

O reset remove o container, o volume e o estado privado **somente** quando os nomes começam pelos prefixos configurados. Ele não toca na demonstração 2.7.

## O que foi testado nesta preservação

- `node --check` em todos os arquivos `.mjs` desta pasta.
- Leitura do estado privado original por `demo-control.mjs status` e `snapshot.mjs`, usando `KT_DEMO_STATE_DIR` apontando para a cópia privada.
- Sintaxe dos scripts PowerShell e compilação isolada de `DemoBootstrap.java` quando o classpath do build está disponível.

A suíte completa **não foi repetida** para esta missão de preservação. Os resultados de 407 testes Maven, 55 testes Node, 26 verificações de interface e 54 PASS do smoke pertencem à validação registrada nos relatórios; eles não são reivindicados como resultado de uma nova execução a partir desta pasta.

## Segurança

- Não publique `private/`, `.env`, `ACESSOS-TESTE.md`, `private.json`, `postgres.env`, logs, bancos ou volumes.
- O arquivo `ACESSOS-TESTE.md` contém credenciais fictícias; mesmo assim, deve permanecer local.
- Os scripts não contêm senhas ou PINs fixos. As credenciais são geradas em tempo de execução.
- A branch de preservação não integra nada a `develop` ou `main` e não faz deploy.

## Documentação

- `docs/RELATORIO-ENCERRAMENTO-2-8.md`
- `docs/RELATORIO-VALIDACAO-2-8.md`
- `docs/LEIA-ME-DEMO.md`
- `docs/entrega-2-8.md` no diretório `docs/` do repositório
