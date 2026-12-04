# Guia local sanitizado — Entrega 2.8

> Cópia sanitizada do guia operacional. O estado privado (credenciais, PINs, banco, logs e JAR de runtime) é gerado em `private/`, ignorado pelo Git. Nenhum segredo é versionado.

## Abrir agora

O sistema foi preparado em http://127.0.0.1:18088. A área de funcionários é http://127.0.0.1:18088/operacional.html.

Na pasta `demo/entrega-2-8/`, execute **INICIAR-KITCHEN-TABLE-2-8.ps1**. Abra **private/ACESSOS-TESTE.md** no editor; ele contém os e-mails/senhas administrativos e o estabelecimento, identificador e PIN dos funcionários. NÃO o envie ao GitHub nem compartilhe capturas com credenciais.

Proprietário e gerente entram pela página inicial com e-mail e senha. Os outros perfis entram na área operacional: copie estabelecimento, identificador individual e PIN da unidade desejada. Não usar o e-mail ou a senha administrativa no campo PIN. O gerente tem login administrativo e não recebeu PIN ou poderes de proprietário.

Na mesma janela/cookies, administração e operação são acessos separados: saia antes de mudar o tipo de login. Entre funcionários use **Trocar operador**.

## Iniciar, parar e consultar

- **INICIAR-KITCHEN-TABLE-2-8.ps1**: ligue o Docker Desktop primeiro. O script cria um container PostgreSQL 16 exclusivo e inicia o backend real na porta 18088. Pode fechar a janela do terminal; o servidor continua ligado.
- **STATUS-KITCHEN-TABLE-2-8.ps1**: mostra estado, saúde, URL e banco exclusivo; não exibe senhas.
- **PARAR-KITCHEN-TABLE-2-8.ps1**: encerra somente a demonstração e seu container identificado; não remove o banco nem o volume.

Os scripts PowerShell usam política de execução apenas para aquele processo; não modificam a política do Windows nem exigem administrador.

Para retomar depois, abra Docker Desktop, execute INICIAR e depois abra o navegador. Seus pedidos, estoques e movimentações fictícias permanecem no mesmo volume. Se a porta estiver ocupada, o script interrompe e não encerra outros sistemas. Consulte os logs privados em `private/logs/` se necessário.

## O que está disponível

Base funcional integrada: `638e94f0dfcedf029f26a3fe9833f9d0b61ade86` (develop após a PR #11). JAR compilado existente foi preservado em `private/runtime/` para que futuros builds/branches não troquem a versão da demonstração.

- Proprietário: administra duas unidades, funcionários, funções, exceções, PINs, mesas, cardápio, política/equipe do caixa, autorizações e relatórios.
- Gerente: somente unidade A; cadastro/edição/ativação/desativação de funcionários comuns, mesas/cardápio, relatórios e reabertura expressamente delegada. Sem concessão de permissões, promoção de gerentes, alteração de proprietário ou autorização de exceções financeiras.
- Atendentes1/2: mesas, balcão, cardápio, pedidos, entrega, delivery e solicitações de alteração.
- Caixa: abertura, recebimento, dinheiro/troco, Pix/cartões simulados, descontos dentro dos limites ou com aprovação pontual, estorno com aprovação, quitação, sangria/reforço, conferência, fechamento, relatórios e venda rápida.
- Cozinha e bar: filas próprias, preparo, decisões setoriais e transições logísticas de delivery. Não têm poderes financeiros nem acesso à fila oposta.

Há duas unidades com dados e permissões próprios. O proprietário seleciona a unidade no painel; funcionários têm identificadores/PINs independentes por unidade no arquivo de acessos. O gerente não tem vínculo na unidade B. Produtos, estoques, mesas, comandas e caixas não são compartilhados.

O acesso administrativo gerencia os cadastros. Pedidos, preparo, entregas e pagamentos são feitos na área operacional com PIN e a capacidade específica; a sessão administrativa não substitui um funcionário autenticado.

## Estado inicial documentado

O caixa da unidade B começa **FECHADO**, sem turnos e lançamentos financeiros. Na unidade A, foi preparado um exemplo de venda rápida com pagamento em dinheiro e um turno de caixa aberto para demonstrar o fluxo; você pode continuar a partir dele ou abrir o caixa da unidade B.

Unidade A: seis mesas; 01,02,03,04 e06 livres. Mesa05 tem um hambúrguer aguardando cozinha. Há também um balcão com água pronta para o atendente entregar. Há um delivery fictício registrado (pizza, pagamento posterior) e uma venda rápida paga em dinheiro (refrigerante). São exemplos pequenos; você poderá concluí-los ou cancelá-los pelo fluxo autorizado.

Unidade B: seis mesas livres, sem pedidos. Cada unidade possui hambúrguer, batata, pizza, frango, refrigerante, água, suco, cerveja fictícia e dois combos. Preços em centavos; estoque inicial A50/B30 por produto simples, menos os itens dos exemplos de A. Combos encaminham componentes à cozinha/bar e cobram a linha comercial uma vez.

Políticas da demonstração: limite2 operadores no caixa; desconto atéR$5 e5% simultaneamente; sangria atéR$100, dentro do saldo físico; divergência de fechamento0. Acima dos limites ou para estorno, o sistema solicita autorização pontual do proprietário. Não concedemos permissões irrestritas a gerentes ou funcionários. Inatividade operacional5min e administrativa30min; se bloquear, identifique-se novamente.

## Primeira jornada que você pode realizar

1. Abra a janela Caixa e use seus identificadores/PIN da unidade A. Entre em **Caixa**. Se o turno já estiver aberto pelo exemplo de venda rápida, consulte o resumo; caso contrário, abra o caixa com o valor inicial desejado.
2. Abra Atendente1 em outra janela. Escolha uma mesa livre, abra a comanda e registre um produto ou combo pelo editor de pedidos. Revise e envie.
3. Abra Cozinha e Bar em suas próprias janelas. Atualize as filas. Inicie o preparo e marque os itens prontos. Os componentes do combo aparecem no setor correspondente.
4. Volte ao atendente e confirme a entrega dos itens prontos; o pedido “tudo junto” exige todos os setores prontos.
5. Na janela Caixa, consulte a comanda e sua conta. Registre o pagamento. Dinheiro entregue pode ser maior que o consumo: confira o troco. Para Pix/cartão use apenas a confirmação externa fictícia, sem dados bancários reais.
6. Confira saldo zero e encerre financeiramente a comanda. Pagar sozinho não libera a mesa; a quitação válida é necessária.
7. Para desconto acima do limite ou estorno, solicite aprovação. Na janela Proprietário, abra Caixa e analise a solicitação. Depois consulte a decisão e confirme novamente como Caixa.
8. Use a tela de Delivery para consultar o pedido fictício, despachar e concluir a entrega. O pagamento pode ser registrado depois, pela conta.
9. Use a tela de Venda rápida para conferir o exemplo pago e criar novas vendas com pagamento imediato.
10. Resolva também os exemplos e as demais comandas com consumo antes de conferir/fechar o caixa. Informe o dinheiro contado e revise a diferença.
11. Consulte os relatórios. Proprietário ou gerente expressamente autorizado pode reabrir com motivo; novo fechamento preserva o anterior. Reabrir caixa não reabre uma comanda quitada.

Não se trata de cobrança bancária, emissão fiscal ou ambiente de produção. Não utilize informações reais. Compensações são integrais e correções complexas após quitação permanecem bloqueadas conforme o contrato existente. Não há pagamento offline; em resultado desconhecido, consulte o servidor/histórico antes de iniciar outra operação.

## Organização e preservação

Os scripts e relatórios estão em `demo/entrega-2-8/` e são versionados. O estado privado — `private/private.json`, `private/postgres.env`, `private/ACESSOS-TESTE.md`, logs e runtime — é gerado em `private/`, ignorado pelo Git e protegido por permissões locais. Não editar nem publicar esses arquivos. O arquivo de acessos não é regravado ao reiniciar.

Backend real: src/main/java; frontend: src/main/resources/static; migrações: src/main/resources/db/migration; testes: src/test/java e scripts. Nenhum código funcional ou migração foi alterado para preparar a demonstração. Nenhum banco anterior ou operacional foi usado. A validação original não alterou `develop` nem `main`; este backup preserva o toolkit em branch separada, sem merge ou deploy.

Sua validação manual ainda deve ser executada por você; a verificação de disponibilidade não a substitui.