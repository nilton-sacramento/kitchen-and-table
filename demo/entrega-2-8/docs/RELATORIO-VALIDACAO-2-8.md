# Relatório de validação local — Entrega 2.8

**Data:** 04/12/2026

**Base:** `638e94f0dfcedf029f26a3fe9833f9d0b61ade86` (`develop`)

**Árvore Git:** limpa; nenhum commit, push, merge ou deploy nesta fase.

**URL:** http://127.0.0.1:18088

**Área operacional:** http://127.0.0.1:18088/operacional.html

**Health:** `UP` (HTTP 200)

> **Nota de preservação:** este relatório foi produzido na validação original. O material foi depois preservado na branch `backup/progresso-entrega-2-8`, sem merge, deploy ou alteração de `develop`/`main`.

## Resultado

O ambiente local da Entrega 2.8 está real, isolado, saudável e pronto para a **homologação manual do proprietário**. Não é ambiente de produção. A Entrega 2.8 **não é declarada homologada/concluída** até essa validação humana.

## 1. Ambiente preparado

- Container PostgreSQL 16 exclusivo: `kt-demo-28-<sufixo>`
- Volume exclusivo: `kt-demo-28-data-<sufixo>`
- Banco/usuário: `kt_demo_28`
- PostgreSQL: 16.16
- Porta: `18088` (a 2.7 usa `18087`)
- 49 tabelas; 23 migrações Flyway aplicadas com sucesso (V1–V23; versão máxima 23)
- JAR de runtime idêntico ao JAR compilado:
  - `target/kitchen-table-api-0.1.0-SNAPSHOT.jar`
  - `demo/entrega-2-8/runtime/kitchen-table-demo-2-8.jar`
  - SHA-256: `64586419459A516E78C293FD4FE4A41BEC95B9C565B56C57DD198F40E1BBF398`
- O backend foi iniciado com o JAR real da `develop`, sem alterar código funcional ou migrações para preparar a demonstração.

### Acessos privados

Arquivo privado com e-mails/senhas administrativos e identificadores/PINs:

`demo\entrega-2-8\private\ACESSOS-TESTE.md`

O arquivo é ignorado pelo Git e está restrito a `usuário local`, `AUTORIDADE NT\SISTEMA` e `BUILTIN\Administradores`. Os segredos também estão em `private.json` e `postgres.env`, igualmente privados e ignorados. Nenhuma senha ou PIN é reproduzido neste relatório.

## 2. Dados iniciais verificados no banco real

- 12 usuários
- 2 unidades
- 12 mesas (6 por unidade)
- 20 produtos (10 por unidade)
- 4 combos (2 por unidade)
- 1 delivery de exemplo
- 1 venda rápida de exemplo

### Unidade A

- 6 mesas; mesa 05 com hambúrguer aguardando cozinha.
- Balcão com água pronta para entrega pelo atendente.
- Delivery fictício de pizza registrado, com pagamento posterior.
- Venda rápida de refrigerante com pagamento em dinheiro registrado (R$ 8,00); retirada/encerramento ainda pendentes para o exercício manual.
- Caixa aberto no ciclo 1, valor inicial R$ 100,00; dinheiro esperado inicial R$ 108,00; 2 lançamentos.
- Estoque dos produtos simples: 50, menos os itens dos exemplos (hambúrguer, pizza, refrigerante e água em 49).

### Unidade B

- 6 mesas livres, sem pedidos.
- Caixa fechado, sem turnos e sem lançamentos financeiros.
- Estoque inicial de 30 por produto simples.
- Nenhum delivery e nenhuma venda rápida.

### Autenticação e isolamento

- Login do proprietário: OK; 2 unidades visíveis.
- Login do gerente: OK; 1 unidade visível.
- Acesso do gerente à unidade B: HTTP 403.
- 10 logins operacionais por PIN: OK (5 funcionários em cada unidade).
- Sessão de uma unidade não consulta delivery/venda rápida da outra.

## 3. Testes automatizados

### Java/Maven

Comando executado sobre o HEAD:

`mvn --batch-mode --no-transfer-progress '-Ddebug=false' '-Dlogging.level.org.springframework=INFO' verify`

Resultado:

- **407 testes**
- **0 falhas**
- **0 erros**
- **0 ignorados**
- **BUILD SUCCESS**
- JAR gerado e usado na demonstração (hash acima).

### Node

`node --test scripts/test-interface-contexto.mjs scripts/test-atendimento.mjs scripts/test-cardapio.mjs scripts/test-pedidos.mjs scripts/test-financeiro.mjs scripts/test-externos.mjs`

- **55 testes**
- **55 pass**
- **0 fail**

### Chrome — interface controlada

`node scripts/test-interface-browser.mjs`

- **26 verificações aprovadas**
- `INTERFACE_BROWSER_SUCCESS`

### Chrome — Spring Boot + PostgreSQL reais

`node scripts/smoke-funcionarios.mjs`

- **54 PASS**
- **8 PASS específicos da 2.8**
- `SMOKE_BROWSER_SUCCESS`
- Banco descartável e navegador exclusivos do teste; nenhum dado operacional acessado.
- Cobertura 2.8: delivery manual, preparo cozinha/bar, despacho/entrega, pagamento combinado, venda rápida com troco, retentativa sem segundo POST, F5, cancelamento setorial, histórico, combo sem cobrança duplicada, estoque sem duplicação e isolamento entre unidades.

Os resultados acima são da execução local atual; não foram usados resultados históricos de CI como evidência.

## 4. Fluxos 2.8 validados

Executados em uma preparação limpa e descartável; depois o ambiente foi resetado para o estado inicial documentado.

### Delivery

- `REGISTRADO → PRONTO → SAIU_PARA_ENTREGA → ENTREGUE`
- Pagamento registrado pela conta 2.7.
- Conta `ENCERRADA`, saldo `0`.

### Venda rápida de exemplo

- `REGISTRADO → PRONTO → RETIRADO`
- Pagamento já existente, sem segundo pagamento.
- Conta `ENCERRADA`, saldo `0`.

### Nova venda rápida

- Pagamento em dinheiro com troco correto.
- `PRONTO → RETIRADO`
- Conta `ENCERRADA`, saldo `0`.
- Estoque da água na unidade A: **49 → 48**.
- Estoque da água na unidade B: **30** (inalterado).

### Caixa e relatórios

- Resumo do caixa na execução de fluxos: dinheiro esperado `17300` centavos; pagamentos em dinheiro `7300`; troco `0`; vendas liquidadas `7300`; 4 lançamentos.
- Relatório financeiro do proprietário: HTTP 200; vendas liquidadas `7300`; 3 comandas liquidadas; DINHEIRO `7300` em 3 transações.
- Relatório do gerente na unidade A: HTTP 200.
- Relatório do gerente na unidade B: HTTP 403.
- Unidade B: 0 vendas rápidas e 0 deliveries.

### Estado final após o reset

O ambiente foi devolvido ao estado inicial documentado e revalidado:

- Health `UP`.
- 2 unidades; gerente com 1 unidade; unidade B 403.
- 6 mesas na unidade A.
- 1 delivery `REGISTRADO`.
- 1 venda rápida `REGISTRADO`.
- Caixa A aberto, R$ 108,00 esperados, 2 lançamentos.
- Caixa B fechado, sem turnos.
- Estoque A/B conforme documentado no `LEIA-ME.md`.

## 5. Persistência após parar e reiniciar

Teste realizado na mesma demonstração e mesmo volume:

- `PARAR-KITCHEN-TABLE-2-8.ps1` encerrou somente o backend e o container da 2.8; a porta `18088` ficou livre.
- `INICIAR-KITCHEN-TABLE-2-8.ps1` retomou o mesmo banco e volume.
- Snapshot antes/depois: **idêntico**.
- Hash do `ACESSOS-TESTE.md`: **idêntico** antes/depois.
- Health após retomada: `UP`.
- Dados, estoques, caixa e exemplos preservados.

## 6. Preservação da demonstração 2.7

- Pasta `pasta privada da 2.7`: 29 arquivos; arquivo mais recente com data de 25/11/2026 10:47:54. Nenhum arquivo foi alterado por esta validação.
- Container `kt-demo-27-<sufixo>`: presente, parado desde `2026-12-04T19:46:08Z` (16:46 local), antes do início da 2.8 (17:16 local).
- Volume `kt-demo-27-data-<sufixo>`: presente, criado em `2026-11-21T13:43:21Z`, não removido.
- Os scripts da 2.8 usam somente container/volume/porta/banco próprios e não referenciam a 2.7.
- A 2.7 permanece **parada e intacta**; não foi iniciada, parada ou modificada nesta fase. Se o proprietário quiser usá-la, deve iniciá-la pelo script próprio da 2.7.

## 7. Correções realizadas durante a validação

1. Respostas de erro da preparação de delivery/venda rápida passaram a incluir o corpo da resposta para diagnóstico.
2. Pagamento em DINHEIRO deixou de enviar `confirmadoExternamente: true`; usa `false`, sem afirmar confirmação externa.
3. Gravação do `estado.json` no Windows deixou de falhar com `EPERM` (uso de arquivo temporário + cópia).
4. Consulta do turno de caixa ficou idempotente: reutiliza o turno atual em vez de criar duplicado.
5. Cozinha e bar receberam `DELIVERY_CONSULTAR`, `DELIVERY_STATUS_ALTERAR` e `PEDIDO_ENTREGAR`, necessários às transições logísticas da 2.8.
6. A mensagem de inicialização foi corrigida para apontar ao estado inicial documentado no `LEIA-ME.md`.
7. A pasta e os arquivos privados da 2.8 foram restringidos a `usuário local`, `SYSTEM` e `Administradores`, removendo acesso de `Usuários`/`Todos`.

## 8. Pendências

- **Homologação manual do proprietário**: abrir a URL, seguir o `LEIA-ME.md` e validar as jornadas com os acessos privados. Esta é a pendência essencial para considerar a 2.8 homologada.
- **Entregas 2.9 e 2.10**: não iniciadas. Não há contrato/especificação dessas entregas no repositório; é necessário receber o escopo antes de abrir branches, commits, Draft PRs e CI.
- **Demonstração 2.7**: permanece parada; não é bloqueio da 2.8. Não foi modificada.
- **Produção**: HTTPS, cookies seguros, backup/restauração, observabilidade, limites de taxa e demais requisitos de piloto continuam fora do escopo desta demonstração local.

## 9. Conclusão

O ambiente 2.8 está disponível, isolado, com segredos privados, banco PostgreSQL 16 próprio, migrações V1–V23, dados reais de demonstração, autenticação administrativa/PIN, fluxos de delivery e venda rápida, caixa, relatórios, isolamento entre unidades e persistência após reinício. Está pronto para a homologação manual do proprietário.

Não houve commit, push, merge ou deploy. A 2.8 não é declarada concluída/homologada antes da validação humana. As Entregas 2.9 e 2.10 aguardam escopo.
