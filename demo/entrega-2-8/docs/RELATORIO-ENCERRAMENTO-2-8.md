# Relatório de encerramento técnico — Entrega 2.8

**Data:** 04/12/2026

**Base:** `638e94f0dfcedf029f26a3fe9833f9d0b61ade86` (`develop`)

**URL:** http://127.0.0.1:18088

**Área operacional:** http://127.0.0.1:18088/operacional.html

**Classificação:** **VALIDADA TECNICAMENTE** — **HOMOLOGAÇÃO DO PROPRIETÁRIO PENDENTE**

> **Nota de preservação:** este relatório foi produzido na validação original. O material foi depois preservado na branch `backup/progresso-entrega-2-8`, sem merge, deploy ou alteração de `develop`/`main`.

## 1. Resultado executivo

A Entrega 2.8 foi revalidada no ambiente local real, com PostgreSQL 16, Flyway, backend Spring Boot e Chrome. As sete correções apontadas foram auditadas uma a uma; todas são de infraestrutura, dados ou configuração privada da demonstração, nenhuma altera código de produção, migração ou regra financeira. Por isso, não há correção versionável, branch, commit ou PR nova nesta fase.

Resultados desta execução:

- **Maven:** 407 testes, 0 falhas, 0 erros, 0 ignorados. `BUILD SUCCESS`.
- **Node:** 55 testes, 55 aprovados, 0 falhas.
- **Chrome — interface controlada:** 26 verificações aprovadas.
- **Chrome — Spring Boot + PostgreSQL reais:** 54 PASS, incluindo 8 verificações específicas da 2.8.
- **Fluxos A–G:** executados no banco real da demonstração e aprovados.
- **Persistência:** parada e retomada no mesmo volume, com dados preservados.
- **Estado final:** demonstração disponível, resetada ao estado inicial documentado.
- **2.7:** parada e intacta; não foi iniciada nem alterada.
- **Git/GitHub:** `develop` no HEAD oficial, `main` intocada, PR #11 integrada, CI verde no HEAD exato, nenhuma PR aberta.
- **Não houve** merge, deploy, push, commit ou início das Entregas 2.9/2.10.

A 2.8 está **tecnicamente validada** e pronta para a homologação humana. Ela **não é declarada homologada ou concluída** até que o proprietário execute as jornadas e aprove o resultado.

## 2. Git, GitHub e integração

- `develop` = `638e94f0dfcedf029f26a3fe9833f9d0b61ade86`.
- `main` = `ba275cd3b08b4e56c5b59628935b74378de8985d`, inalterada.
- Árvore de trabalho limpa (`git status --porcelain` sem linhas).
- PR #11 (`Entrega 2.8 — Delivery manual e venda rápida`) **merged**; o merge commit é exatamente o HEAD acima.
- CI run `45180937503`: conclusão `success` no SHA `638e94f0dfcedf029f26a3fe9833f9d0b61ade86`.
- Nenhuma PR aberta no repositório.
- Não existe branch nem PR `fix/entrega-2-8-homologacao-final`.
- Nenhum commit, push, merge ou deploy foi feito nesta fase.

Como não há alteração versionável, não foi criada PR vazia nem novo run de CI. A integração existente já está verde no HEAD exato.

## 3. Auditoria das sete correções

| # | Arquivo e linha | Causa | Tipo | Integração ao GitHub | Teste adicional | Risco de regressão |
|---|---|---|---|---|---|---|
| 1 | `demo/entrega-2-8/preparar.mjs:64,76` | As falhas de preparação de delivery/venda rápida exibiam apenas o status HTTP, sem o corpo da resposta. | Script de demonstração | Original privado ignorado; cópia sanitizada versionada | Repetição da preparação e leitura do corpo em resposta de erro | Nenhum: alteração restrita ao script de preparação |
| 2 | `demo/entrega-2-8/preparar.mjs:75`; `demo/entrega-2-8/validar-fluxos.mjs:27,70` | Os scripts enviavam `confirmadoExternamente: true` em pagamento DINHEIRO. A produção rejeita isso com HTTP 400 em `PagamentoService.java:68`. | Script de demonstração | Original privado ignorado; cópia sanitizada versionada | Fluxo de dinheiro com troco e quitação; a produção permaneceu inalterada | Nenhum: a regra de produção não foi modificada |
| 3 | `demo/entrega-2-8/demo-control.mjs:17` | A gravação direta do `estado.json` no Windows falhava com `EPERM`. | Infraestrutura da demonstração | Original privado ignorado; cópia sanitizada versionada | Ciclos repetidos de iniciar/parar/consultar | Nenhum: gravação atômica via temporário + cópia |
| 4 | `demo/entrega-2-8/preparar.mjs:71-72` | A preparação sempre criava um turno de caixa, podendo duplicá-lo em repetição. | Script de demonstração | Original privado ignorado; cópia sanitizada versionada | Repetição da preparação sem segundo turno | Nenhum: reutiliza o turno atual quando existe |
| 5 | `demo/entrega-2-8/preparar.mjs:27` | Cozinha e bar não tinham `DELIVERY_CONSULTAR`, `DELIVERY_STATUS_ALTERAR` e `PEDIDO_ENTREGAR`, necessárias às transições logísticas da 2.8. | Dados de demonstração | Original privado ignorado; cópia sanitizada versionada | Preparo e transições de delivery por cozinha/bar | Nenhum: a V21 não concede permissões automaticamente; a produção não foi alterada |
| 6 | `demo/entrega-2-8/demo-control.mjs:76` | A mensagem de inicialização apontava para um local incorreto do estado inicial. | Script de demonstração | Original privado ignorado; cópia sanitizada versionada | Reinício com captura da mensagem, agora apontando ao `LEIA-ME.md` | Nenhum: apenas texto de saída |
| 7 | `demo/entrega-2-8/private/` (estado privado) | Credenciais, estado, logs e dados privados precisavam ficar fora do Git e com ACL restrita. | Configuração privada | Original privado ignorado; cópia sanitizada versionada | `git check-ignore`, `git ls-files` e `icacls` | Nenhum: acesso restrito a `usuário local`, `SYSTEM` e `Administradores` |

## 4. Conclusão da auditoria

As sete correções são de **demonstração, dados ou configuração privada**. Nenhuma delas:

- altera `src/main/java`, `src/main/resources/db/migration` ou o frontend;
- altera regra financeira, de estoque, de permissão ou de auditoria;
- exige novo commit, branch, PR ou CI.

A única correção que toca um contrato de produção é a #2, mas de forma passiva: o script passou a respeitar a regra que **já existia** em `PagamentoService.java:68`. Não houve mudança de comportamento do produto.

Conclusão: **não há correção versionável pendente**. A ausência de PR é deliberada e comprovada, não uma omissão.

## 5. Ambiente real disponibilizado

- Container PostgreSQL 16: `kt-demo-28-<sufixo>`
- Volume exclusivo: `kt-demo-28-data-<sufixo>`
- Banco/usuário: `kt_demo_28`
- PostgreSQL: 16.16
- Porta: `18088` (loopback)
- URL: http://127.0.0.1:18088
- Área operacional: http://127.0.0.1:18088/operacional.html
- 49 tabelas; 23 migrações Flyway aplicadas (V1–V23; versão máxima 23)
- JAR de runtime e JAR compilado com o mesmo SHA-256: `64586419459A516E78C293FD4FE4A41BEC95B9C565B56C57DD198F40E1BBF398`

### Acessos privados

Arquivo privado com e-mails/senhas administrativos e identificadores/PINs:

`demo\entrega-2-8\private\ACESSOS-TESTE.md`

O arquivo é ignorado pelo Git e está restrito a `usuário local`, `AUTORIDADE NT\SISTEMA` e `BUILTIN\Administradores`. SHA-256 atual: `hash local não publicado`. Os segredos também estão em `private.json` e `postgres.env`, igualmente privados e ignorados. Nenhuma senha ou PIN é reproduzido neste relatório.

## 6. PostgreSQL 16, Flyway e dados iniciais

O ambiente foi resetado ao estado inicial documentado e revalidado no banco real:

- 12 usuários
- 2 unidades
- 12 mesas (6 por unidade)
- 20 itens de cardápio (10 por unidade), sendo 4 combos (2 por unidade)
- 1 delivery de exemplo
- 1 venda rápida de exemplo

### Unidade A

- 6 mesas; mesa 05 com hambúrguer aguardando cozinha.
- Balcão com água pronta para entrega pelo atendente.
- Delivery fictício de pizza registrado, com pagamento posterior.
- Venda rápida de refrigerante com pagamento em dinheiro registrado (R$ 8,00); retirada/encerramento pendentes para o exercício manual.
- Caixa aberto no ciclo 1, valor inicial R$ 100,00; dinheiro esperado inicial R$ 108,00; 2 lançamentos.
- Estoque dos produtos simples: 50, menos os itens dos exemplos (hambúrguer, pizza, refrigerante e água em 49).

### Unidade B

- 6 mesas livres, sem pedidos.
- Caixa fechado, sem turnos e sem lançamentos financeiros.
- Estoque inicial de 30 por produto simples.
- Nenhum delivery e nenhuma venda rápida.

## 7. Autenticação, PIN, permissões e isolamento

- Login do proprietário: OK; 2 unidades visíveis.
- Login do gerente: OK; 1 unidade visível.
- Acesso do gerente à unidade B: HTTP 403.
- 10 logins operacionais por PIN: OK (5 funcionários em cada unidade).
- PIN incorreto: HTTP 401.
- Acesso cruzado de operador da unidade A à unidade B: HTTP 403.
- Sessão de uma unidade não consulta delivery/venda rápida da outra.
- Sessão administrativa não substitui operador; cabeçalho de operador não autentica sozinho.
- CSRF obrigatório nas escritas; bloqueio de sessão e revogação de permissão são respeitados.
- Cozinha e bar têm, na demonstração, as capacidades logísticas de delivery; a V21 não concede essas permissões automaticamente em produção.
- O gerente não recebeu PIN nem poderes de proprietário.

## 8. Fluxo A — Mesa

Executado no banco real da demonstração:

- Mesa 01 aberta com a comanda `C-000007` e o pedido `P-000007`.
- Itens: água (BAR) e hambúrguer (COZINHA), ambos `AGUARDANDO`.
- Preparo: cozinha e bar marcaram `PRONTO`.
- Atendente confirmou a entrega dos dois itens.
- Desconto fictício de R$ 1,00 dentro do limite.
- Pagamento em DINHEIRO: valor aplicado `3200` centavos, recebido `3700`, troco `500`.
- Quitação registrada; conta `ENCERRADA`, saldo `0`, sem itens não entregues.
- Mesa voltou a `LIVRE`, sem comanda ativa.

Resultado esperado para o proprietário: ao quitar a conta, a mesa é liberada e o saldo fica zerado; pagar não libera a mesa antes da quitação.

## 9. Fluxo B — Balcão

Executado no banco real da demonstração:

- Comanda `C-000008` e pedido `P-000008`, modalidade BALCAO.
- Itens: água (BAR) e hambúrguer (COZINHA), ambos `AGUARDANDO`.
- Preparo: cozinha e bar marcaram `PRONTO`.
- Entrega confirmada pelo atendente.
- Pagamento em DINHEIRO: valor aplicado `3300`, recebido `3300`, troco `0`.
- Quitação registrada; conta `ENCERRADA`, saldo `0`.
- Nenhuma mesa foi ocupada ou liberada por esse fluxo.

Resultado esperado: o balcão segue o mesmo financeiro da 2.7, sem mesa associada.

## 10. Fluxo C — Delivery

- Delivery de exemplo: `REGISTRADO → PRONTO → ENTREGUE`.
- Preparo real de cozinha/bar; despacho e conclusão logística sem simular pagamento.
- Pagamento registrado pela conta existente; conta `ENCERRADA`, saldo `0`.
- O smoke real também cobriu: delivery manual com combo, dois setores, estoque, referência mínima, despacho/entrega pela interface, pagamento combinado Pix/débito, quitação sem duplicar receita, cancelamento setorial com reversão de baixa e histórico individual.
- Acesso de outra unidade ao delivery: HTTP 403.

Resultado esperado: pagar não conclui a logística; entregar não afirma pagamento; a quitação exige produção entregue e logística final.

## 11. Fluxo D — Venda rápida

- Venda rápida de exemplo: `REGISTRADO → PRONTO → RETIRADO`.
- Pagamento já existente; nenhum segundo pagamento foi criado.
- Conta `ENCERRADA`, saldo `0`.
- Nova venda rápida: pagamento em dinheiro com troco correto; `PRONTO → RETIRADO`; conta `ENCERRADA`, saldo `0`.
- Estoque da água na unidade A: `45 → 44`; unidade B permaneceu em `30`.
- O smoke real cobriu ainda: dinheiro R$ 80,00 / recebido R$ 100,00 / troco R$ 20,00; resposta perdida sem segundo POST; F5 preservando canal; ausência de preparo automático.

Resultado esperado: a venda rápida congela o carrinho, cobra uma vez, baixa estoque uma vez e não acelera o preparo.

## 12. Fluxo E — Caixa, quitação, cancelamentos e relatórios

- Caixa da unidade A com turno aberto; a execução de fluxos registrou dinheiro esperado `30300`, pagamentos em dinheiro `20300`, troco `1000` e 10 lançamentos.
- Relatório financeiro do proprietário: HTTP 200; vendas liquidadas `20300`; 7 comandas liquidadas; DINHEIRO `20300` em 7 transações.
- Relatório do gerente na unidade A: HTTP 200.
- Relatório do gerente na unidade B: HTTP 403.
- Unidade B: 0 vendas rápidas e 0 deliveries.
- Cancelamento setorial autorizado: smoke real confirmou reversão de baixa apenas enquanto o item estava aguardando, histórico e logística `CANCELADO`.
- Cancelamento de venda paga não contorna a regularização financeira; estorno não cancela pedido e cancelamento não simula estorno bancário.
- Nenhuma regra financeira foi alterada para a demonstração passar.

Observação: os totais de caixa e relatório acima incluem os exemplos iniciais e as execuções de fluxo desta validação. O estado final, após o reset, volta a R$ 108,00 esperados e 2 lançamentos.

## 13. Fluxo F — Segurança operacional

- PIN incorreto: HTTP 401.
- Acesso cruzado entre unidades: HTTP 403.
- Segundo operador da unidade A enxerga as 6 mesas da unidade A.
- Gerente não acessa a unidade B.
- Sessão administrativa não cria delivery/venda rápida como operador.
- Escrita sem CSRF é rejeitada.
- Cabeçalho `X-Operador-Vinculo` de outro operador não autentica.
- Permissão revogada impede replay e nova transição.
- Sessão bloqueada responde 423.
- Nenhum PIN, senha, token ou cookie foi reproduzido neste relatório ou nos logs públicos.

## 14. Fluxo G — Persistência e reinício

- `PARAR-KITCHEN-TABLE-2-8.ps1` encerrou somente o backend e o container da 2.8; a porta `18088` ficou livre.
- `INICIAR-KITCHEN-TABLE-2-8.ps1` retomou o mesmo banco e volume.
- A mensagem de inicialização exibida aponta ao estado inicial documentado no `LEIA-ME.md`.
- Snapshot antes/depois: **idêntico**.
- Hash do `ACESSOS-TESTE.md`: **idêntico** antes/depois.
- Health após a retomada: `UP`.
- Dados, estoques, caixa e exemplos preservados.
- Após os testes destrutivos, a demonstração foi resetada ao estado inicial e revalidada. O reset final recriou o banco e gerou novas credenciais; o hash vigente está na seção 5.

## 15. Concorrência, idempotência e regressão 2.1–2.7

### Maven

Devido a uma conexão de `COMMIT` sem resposta no proxy TCP do Docker Desktop após ~40 métodos, a suíte foi executada em duas partes, sem alteração de código:

```powershell
mvn --batch-mode --no-transfer-progress '-Ddebug=false' '-Dlogging.level.org.springframework=INFO' '-Dtest=ExternoPostgresTest' '-Dsurefire.timeout=600' test
mvn --batch-mode --no-transfer-progress '-Ddebug=false' '-Dlogging.level.org.springframework=INFO' '-Dtest=!ExternoPostgresTest' '-Dsurefire.timeout=3600' verify
```

- **407 testes** no total: 45 da classe `ExternoPostgresTest` em JVM/container isolados + 362 do restante da suíte.
- **0 falhas, 0 erros, 0 ignorados.**
- As duas execuções terminaram com sucesso (`BUILD SUCCESS`).
- A separação da classe foi necessária porque o proxy TCP do Docker Desktop no Windows deixou uma conexão de `COMMIT` sem resposta após ~40 métodos; a mesma classe passou 45/45 isolada, sem alteração de código. O restante passou 362/362. A soma é a suíte completa.

### Node

`node --test scripts/test-interface-contexto.mjs scripts/test-atendimento.mjs scripts/test-cardapio.mjs scripts/test-pedidos.mjs scripts/test-financeiro.mjs scripts/test-externos.mjs`

- **55 testes; 55 pass; 0 fail.**

### Chrome — interface controlada

`node scripts/test-interface-browser.mjs`

- **26 verificações aprovadas**; `INTERFACE_BROWSER_SUCCESS`.

### Chrome — Spring Boot + PostgreSQL reais

`node scripts/smoke-funcionarios.mjs`

- **54 PASS**, incluindo **8 PASS específicos da 2.8**.
- `SMOKE_BROWSER_SUCCESS`.
- Banco descartável e navegador exclusivos do teste; nenhum dado operacional da demonstração foi acessado.

### Concorrência e idempotência

Cobertura real: retentativa com a mesma chave sem duplicar estoque/pedido/pagamento; conflito de chave com outro corpo; chave de outro operador; resposta perdida consultável pelo autor; revogação impedindo replay; serialização financeira; unicidade e triggers de proteção; concorrência de delivery/venda rápida.

### Regressão 2.1–2.7

A suíte cumulativa do repositório cobre os contratos anteriores; nenhum teste foi removido ou ignorado. Node e Chrome cobrem a interface e o contexto; o smoke cobre o fluxo operacional real. A demonstração 2.7 permaneceu parada e intocada.

## 16. Situação final, comandos, homologação e registro de problemas

### Situação final

- Demonstração **disponível** em http://127.0.0.1:18088.
- Health `UP`; banco real, volume exclusivo, 23 migrações.
- Estado inicial documentado restaurado e revalidado.
- 2.7 parada e intacta.
- 2.9/2.10 não iniciadas.
- Nenhum merge, deploy ou alteração em `main`.

### Comandos

Na pasta `demo\entrega-2-8`:

```powershell
# Iniciar (Docker Desktop precisa estar aberto)
powershell -NoProfile -ExecutionPolicy Bypass -File .\INICIAR-KITCHEN-TABLE-2-8.ps1

# Consultar estado, saúde e URL (não exibe senhas)
powershell -NoProfile -ExecutionPolicy Bypass -File .\STATUS-KITCHEN-TABLE-2-8.ps1

# Parar somente a 2.8, preservando banco e volume
powershell -NoProfile -ExecutionPolicy Bypass -File .\PARAR-KITCHEN-TABLE-2-8.ps1
```

Observação: nesta pasta existem apenas os scripts `.ps1`; use os comandos acima. Os scripts não alteram a política de execução do Windows.

### Jornadas de homologação

| Fluxo | Onde | Resultado esperado |
|---|---|---|
| A — Mesa | Atendente abre mesa, lança itens, cozinha/bar preparam, atendente entrega, caixa recebe e quita | Mesa liberada somente após quitação; saldo zero; troco correto |
| B — Balcão | Atendente abre balcão, lança itens, produção e entrega, caixa recebe e quita | Conta encerrada sem ocupar mesa |
| C — Delivery | Delivery: registrar, preparar, despachar, entregar; pagar pela conta | Logística e financeiro separados; entrega não afirma pagamento |
| D — Venda rápida | Venda rápida: nova venda, pagamento imediato, produção, retirada | Carrinho congelado, cobrança e baixa únicas, sem preparo automático |
| E — Financeiro | Caixa: receber, desconto, estorno, sangria/reforço, conferência, fechamento, relatórios | Saldo, troco, limites e relatórios coerentes; autorizações quando necessário |
| F — Segurança | Login administrativo, PIN, troca de operador, unidades A/B, permissões | Sem acesso cruzado; PIN/senha nunca em log ou captura |
| G — Persistência | Parar e iniciar; consultar dados | Mesmo volume, mesmos dados, health `UP` |

### Como registrar problemas

1. Anote o fluxo (A–G), a unidade, o operador (sem PIN), o horário e o passo exato.
2. Descreva o resultado esperado e o observado; copie a mensagem de erro sem credenciais.
3. Se possível, anexe captura de tela **sem** senhas, PINs, tokens ou dados pessoais.
4. Guarde os logs privados em `demo/entrega-2-8/logs/`; não os publique.
5. Não envie `ACESSOS-TESTE.md`, `private.json` ou `postgres.env` por chat, issue ou captura.
6. Entregue o registro ao responsável técnico/proprietário para decisão.

### Homologação

- **VALIDADA TECNICAMENTE:** todos os testes e fluxos acima passaram nesta execução.
- **HOMOLOGADA PELO PROPRIETÁRIO:** pendente. Somente o proprietário pode declarar a 2.8 concluída após executar as jornadas e aprovar o resultado.
- **Não declarar encerramento oficial** antes dessa aprovação humana.

### Fora de escopo

Produção, HTTPS, cookies seguros, backup/restauração, observabilidade, limites de taxa, integração bancária/fiscal e as Entregas 2.9/2.10 permanecem fora desta validação. Não houve merge nem deploy.
