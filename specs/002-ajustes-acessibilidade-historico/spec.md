# Feature Specification: Ajustes de som e avisos, acessibilidade e correção do histórico

**Feature Branch**: `002-ajustes-acessibilidade-historico`

**Created**: 2026-12-22

**Status**: Draft

**Input**: User description: "Feature 2 do Kata: aviso do fim do descanso em Pessoal (estado, ligar depois do 'Agora não' e teste); som com teste, volume e escolha do que toca, funcionando no iPhone; vibração só onde o aparelho vibra; acessibilidade (contraste, tamanho do texto, leitor de tela, mais tempo para desfazer); editar e apagar treino salvo no Histórico, com recálculo de recordes, última vez, progresso e faixa."

**Base**: esta feature altera o app da [Feature 1](../001-kata-mvp/spec.md). O que não é citado aqui continua como está lá. As mudanças de regra estão em "Mudanças em relação à Feature 1".

## Clarifications

### Session 2026-12-22

- Q: Apagar um treino salvo tira os pontos dele da faixa, já que "a faixa nunca cai"? → A: Sim. A faixa vale pelos treinos que existem e pode baixar quando a pessoa apaga ou corrige um treino; ficar sem treinar continua não baixando. O app avisa antes de apagar.
- Q: O que dá para editar num treino do Histórico? → A: Carga e reps, adicionar ou remover série, o dia do treino e as respostas do questionário (esforço, energia, dor e nota). Adicionar um exercício que não foi feito fica de fora.
- Q: Como a pessoa escolhe quais sons tocam? → A: Três grupos (ao registrar série; fim do descanso; recordes e conclusão) e um volume para todos.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Ligar e testar o aviso do fim do descanso (Priority: P1)

Em Pessoal, a pessoa vê se o aviso do fim do descanso está funcionando neste celular, liga quando quiser, mesmo que tenha tocado em "Agora não" no primeiro treino, e manda um aviso de teste para conferir.

**Why this priority**: hoje quem toca em "Agora não" perde o aviso para sempre e não tem como saber por quê. É o recurso que faz o descanso funcionar com o celular bloqueado.

**Independent Test**: num celular com o app instalado, recusar o pedido no primeiro treino, ligar o aviso em Pessoal, tocar em "Enviar aviso de teste", bloquear a tela e receber a notificação.

**Acceptance Scenarios**:

1. **Given** a pessoa tocou em "Agora não" no primeiro treino, **When** abre Pessoal, **Then** "Avisar no fim do descanso" aparece desligado e, ao ligar, o celular pede a permissão.
2. **Given** a permissão foi dada, **When** ela volta à tela, **Then** o ajuste aparece ligado e surge "Enviar aviso de teste".
3. **Given** o aviso ligado e com internet, **When** ela toca em "Enviar aviso de teste" e bloqueia o celular, **Then** a notificação de teste chega em até 15 s.
4. **Given** as notificações do Kata estão bloqueadas no celular, **When** ela abre Pessoal, **Then** o ajuste mostra "Bloqueado no celular" e explica onde liberar.
5. **Given** o Kata está aberto pelo navegador no iPhone, sem instalar, **When** ela abre Pessoal, **Then** o ajuste mostra que é preciso adicionar o Kata à Tela de Início e leva ao passo a passo.
6. **Given** o aviso ligado, **When** ela desliga, **Then** os próximos descansos deste celular não mandam notificação, e os outros aparelhos da conta não mudam.

---

### User Story 2 - Corrigir ou apagar um treino salvo (Priority: P1)

A pessoa percebe no Histórico que registrou 600 kg em vez de 60, que salvou o treino no dia errado ou que salvou um treino de teste. Ela corrige ou apaga, e recordes, "última vez", progresso e faixa passam a refletir o que aconteceu de verdade.

**Why this priority**: um erro de digitação hoje fica para sempre, vira recorde falso e estraga as metas seguintes.

**Independent Test**: com dois treinos salvos do mesmo exercício, um deles com carga errada que virou recorde, corrigir a carga e ver o recorde, a "última vez" e o Progresso mudarem; depois apagar o treino e ver o dia sair do calendário.

**Acceptance Scenarios**:

1. **Given** um treino aberto no Histórico, **When** a pessoa toca em "Editar treino", muda 600 kg para 60 kg e salva, **Then** volume, recorde, "última vez", Progresso e a próxima meta usam 60 kg.
2. **Given** a edição aberta, **When** ela adiciona uma série a um exercício feito, **Then** a série nova começa com a carga e as reps da última série daquele exercício.
3. **Given** a edição aberta, **When** ela muda o dia do treino para ontem, **Then** o treino passa para ontem no calendário, e a semana e a faixa são recalculadas.
4. **Given** a edição aberta com mudanças, **When** ela sai sem salvar, **Then** o app pergunta se quer descartar as mudanças.
5. **Given** um treino aberto no Histórico, **When** ela toca em "Apagar treino", **Then** a confirmação diz o que será perdido (treino, recordes dele e pontos da faixa) e só o segundo toque, em vermelho, apaga.
6. **Given** o treino apagado baixa a faixa ou o grau, **When** a confirmação aparece, **Then** ela mostra a mudança, por exemplo "Sua faixa volta para Amarela · 3 graus".
7. **Given** o celular sem internet, **When** ela edita ou apaga, **Then** a mudança aparece na hora e chega à conta quando a internet voltar.

---

### User Story 3 - Ajustar os sons (Priority: P2)

A pessoa ouve como os sons ficam, escolhe o volume e decide quais tocam: só o sino do descanso, por exemplo, sem som a cada série.

**Why this priority**: o ajuste de hoje é tudo ou nada, e no iPhone a pessoa não tem como saber por que não ouve nada.

**Independent Test**: em Pessoal, tocar em "Testar som", baixar o volume, desligar o grupo "Ao registrar série" e conferir num treino que só o sino do descanso toca.

**Acceptance Scenarios**:

1. **Given** Pessoal aberto, **When** a pessoa toca no ajuste de sons, **Then** vê o volume, os três grupos com sua chave e "Testar som" em cada grupo.
2. **Given** o volume em 50%, **When** ela toca em "Testar som", **Then** ouve o som do grupo nesse volume.
3. **Given** o grupo "Ao registrar série" desligado, **When** ela registra uma série comum, **Then** nada toca; **When** o descanso acaba, **Then** o sino toca.
4. **Given** um treino em andamento com o som ligado, **When** ela bloqueia o iPhone, desbloqueia e registra uma série, **Then** o som volta a tocar.
5. **Given** o iPhone com a chave de silencioso ligada, **When** ela toca em "Testar som", **Then** o som toca, ou, se o celular não permitir, a tela diz que a chave de silencioso cala os sons.
6. **Given** a pessoa tinha os sons desligados antes desta versão, **When** atualiza o app, **Then** os três grupos continuam desligados.

---

### User Story 4 - Ler e enxergar bem (Priority: P2)

Quem tem dificuldade para ler aumenta o texto do app e distingue botões, chaves e avisos nos temas claro e escuro.

**Why this priority**: há avisos abaixo do contraste mínimo, bordas quase invisíveis e texto de 11 px, usados no meio do treino, com luz ruim.

**Independent Test**: escolher o maior tamanho de texto, passar por todas as telas nos dois temas em 360×640 e conferir que nada fica cortado nem inacessível e que os contrastes passam.

**Acceptance Scenarios**:

1. **Given** Pessoal aberto, **When** a pessoa escolhe "Tamanho do texto: Muito grande", **Then** o texto do app inteiro aumenta na hora.
2. **Given** o texto "Muito grande" em 360×640, **When** ela faz um treino completo, **Then** nenhum texto ou botão fica cortado, e "Feito" continua visível sem rolar.
3. **Given** o tema claro, **When** aparece o aviso de recorde surpresa, um selo ocre, uma opção de tema não escolhida ou "Excluir conta", **Then** o texto tem contraste de no mínimo 4,5:1.
4. **Given** qualquer tema, **When** ela vê um campo ou uma chave desligada, **Then** o contorno se distingue do fundo com no mínimo 3:1.

---

### User Story 5 - Usar com leitor de tela (Priority: P2)

Uma pessoa cega faz um treino com o VoiceOver ou o TalkBack: sabe em que tela está, ouve a carga nova quando ajusta e não se perde quando uma folha sobe.

**Why this priority**: a constituição promete não excluir quem usa leitor de tela, e hoje o ajuste de carga é mudo e as folhas deixam o foco para trás.

**Independent Test**: com o leitor de tela ligado e sem olhar, fazer do Início até uma série registrada com carga ajustada, abrir e fechar o menu ⋯ e desfazer a série.

**Acceptance Scenarios**:

1. **Given** o leitor de tela ligado, **When** a pessoa muda de tela, **Then** ouve o nome da tela nova.
2. **Given** a tela do exercício, **When** ela toca em "+" da carga, **Then** ouve o valor novo, por exemplo "62,5 kg".
3. **Given** ela segura o "+", **When** solta, **Then** ouve só o valor final.
4. **Given** uma folha que sobe, **When** ela abre, **Then** o foco vai para a folha e fica preso nela; **When** fecha, **Then** o foco volta ao botão que a abriu.
5. **Given** uma série registrada, **When** o aviso com "Desfazer" aparece, **Then** ele é anunciado e fica disponível por no mínimo 12 s.

---

### User Story 6 - Vibração só onde funciona (Priority: P3)

No iPhone, onde o navegador não permite vibrar, o ajuste não aparece. No Android, desligar a vibração vale para o app inteiro.

**Why this priority**: é um ajuste que promete algo que não acontece; correção pequena.

**Independent Test**: abrir Pessoal num iPhone e num Android; no Android, desligar a vibração e trocar o treino no Início sem sentir nada.

**Acceptance Scenarios**:

1. **Given** um aparelho que não vibra pelo app, **When** a pessoa abre Pessoal, **Then** o ajuste "Vibração" não aparece.
2. **Given** a vibração desligada no Android, **When** ela troca o treino de hoje no Início, **Then** o celular não vibra.

### Edge Cases

- **Aviso de teste sem internet**: o botão explica que precisa de internet e não promete o envio.
- **Permissão bloqueada depois de ligada**: ao voltar para Pessoal, o estado muda para "Bloqueado no celular", sem reabrir o app.
- **Pedido de permissão recusado em Pessoal**: o ajuste volta para desligado ou bloqueado, conforme o celular responder, com a explicação.
- **Aviso desligado durante um descanso**: o aviso já agendado neste aparelho é cancelado.
- **Volume zero**: vale como sem som; "Testar som" avisa que o volume está em zero.
- **Remover todas as séries de um exercício**: o exercício sai do treino, depois de um aviso.
- **Remover a última série do treino**: não salva um treino vazio; o app oferece "Apagar treino".
- **Dia do treino**: não pode ser no futuro nem antes da criação da conta; dois treinos no mesmo dia são permitidos.
- **Treino em andamento**: não aparece para editar nem apagar no Histórico. Com um treino em andamento, corrigir ou apagar outro treino muda "última vez" e recorde usados nas próximas séries, sem mexer nas já registradas.
- **Correção que muda recordes seguintes**: se uma carga errada escondia recordes de treinos posteriores, eles passam a aparecer como recorde.
- **Exercício ou ficha já excluídos**: o treino antigo continua podendo ser corrigido e apagado, com o nome guardado no dia.
- **Mesmo treino mudado em dois aparelhos sem internet**: vale a última edição; apagado vence editado, como na Feature 1.
- **Texto "Muito grande" e telas sem rolagem**: nesse tamanho as telas principais podem rolar; no tamanho padrão, continuam cabendo.
- **Tamanho de texto e tela de entrada**: o tamanho escolhido vale também depois de sair da conta, neste aparelho.

## Requirements *(mandatory)*

### Functional Requirements

**Aviso do fim do descanso**

- **FR-001**: Pessoal MUST ter o ajuste "Avisar no fim do descanso" com o estado deste aparelho: ligado, desligado, "Bloqueado no celular" ou "Precisa instalar o app".
- **FR-002**: A pessoa MUST poder ligar o aviso em Pessoal a qualquer momento, mesmo depois de tocar em "Agora não"; se ainda não houver permissão, ligar MUST abrir o pedido do celular.
- **FR-003**: Os estados "Bloqueado no celular" e "Precisa instalar o app" MUST dizer o que fazer, com os passos do sistema em uso (iPhone ou Android).
- **FR-004**: Com o aviso ligado, MUST existir "Enviar aviso de teste", que chega como notificação em até 15 s, com o celular bloqueado ou não, e diz que é um teste.
- **FR-005**: Desligar MUST parar os avisos só neste aparelho e cancelar o que estiver agendado nele. Ligar e desligar MUST NOT mudar os outros aparelhos da conta.
- **FR-006**: Ao recusar no primeiro treino, o app MUST informar que o aviso pode ser ligado depois em Pessoal.

**Sons**

- **FR-007**: Os sons MUST ter três grupos com ligar e desligar separados: "Ao registrar série" (série e aquecimento), "Fim do descanso" e "Recordes e conclusão" (recorde programado, recorde surpresa e treino concluído). Uma série que bate recorde MUST seguir só o grupo dos recordes.
- **FR-008**: MUST existir um volume único, de 0 a 100% em passos de 10%, que vale para todos os sons do app.
- **FR-009**: Cada grupo MUST ter "Testar som", que toca o som do grupo no volume atual, mesmo com o grupo desligado.
- **FR-010**: No iPhone, os sons MUST tocar com a chave de silencioso ligada quando o sistema permitir; quando não permitir, o ajuste MUST avisar que a chave de silencioso cala os sons.
- **FR-011**: Os sons MUST voltar a tocar depois de bloquear e desbloquear o celular, de uma ligação ou de trocar de app, sem reabrir o Kata.
- **FR-012**: Os sons do Kata MUST NOT parar a música de outro app.
- **FR-013**: Quem já usa o app MUST manter a escolha atual: sons ligados viram os três grupos ligados em 100%; desligados viram os três desligados.

**Vibração**

- **FR-014**: O ajuste "Vibração" MUST aparecer só em aparelhos em que o app consegue vibrar.
- **FR-015**: Toda vibração do app MUST respeitar o ajuste, inclusive ao trocar o treino no Início.

**Leitura e contraste**

- **FR-016**: Todo texto MUST ter contraste de no mínimo 4,5:1 com o fundo real, ou 3:1 em texto grande, nos dois temas, incluindo o aviso de recorde surpresa, os selos de todas as cores, as opções não escolhidas e "Excluir conta".
- **FR-017**: Contornos de campos e botões, chaves desligadas e outros sinais visuais necessários para entender um controle MUST ter contraste de no mínimo 3:1 com o fundo ao lado, nos dois temas.
- **FR-018**: Pessoal MUST ter "Tamanho do texto" com Padrão, Grande (cerca de 115%) e Muito grande (cerca de 130%), aplicado na hora em todas as telas e guardado.
- **FR-019**: No tamanho Padrão, nenhum texto MUST ter menos de 12 px, e as telas principais MUST continuar cabendo sem rolagem em 360×640.
- **FR-020**: Nos tamanhos maiores, nenhum texto ou controle MUST ficar cortado, sobreposto ou fora de alcance; a tela pode rolar, mas "Feito" MUST continuar visível na tela do exercício.

**Leitor de tela**

- **FR-021**: Cada tela MUST ter um título próprio, anunciado ao entrar nela.
- **FR-022**: Mudar carga ou reps pelos botões − e + MUST anunciar o valor novo; ao segurar o botão, MUST anunciar só o valor final.
- **FR-023**: Toda folha que sobe MUST receber o foco ao abrir, mantê-lo dentro dela enquanto aberta e devolvê-lo ao controle de origem ao fechar; se ele não existir mais, ao título da tela.
- **FR-024**: Avisos rápidos MUST ser anunciados sem tirar o foco de onde está. Avisos com "Desfazer" MUST ficar no mínimo 12 s e MUST NOT cobrir o botão "Feito".

**Editar e apagar treino**

- **FR-025**: O treino aberto no Histórico MUST ter "Editar treino" e "Apagar treino".
- **FR-026**: Editar MUST permitir mudar carga e reps de cada série, adicionar e remover séries dos exercícios feitos, mudar o dia do treino e mudar esforço, energia, dor e nota. Nada muda no histórico até tocar em "Salvar", e a edição inteira é salva junta.
- **FR-027**: Sair da edição com mudanças não salvas MUST pedir confirmação.
- **FR-028**: Apagar MUST pedir confirmação em vermelho, com segundo toque, e dizer o que se perde: o treino, os recordes dele e a mudança na faixa, se houver.
- **FR-029**: Depois de editar ou apagar, MUST ser recalculados a partir dos treinos que restaram: volume, "última vez" e recorde de cada exercício, marcas de recorde, Progresso, treinos da semana e pontos, sequência, grau e faixa.
- **FR-030**: As marcas de recorde MUST ser refeitas em ordem de data para os exercícios mudados: uma série que deixa de passar do recorde perde a marca; uma que continua passando mantém a sua; uma que passa a ser recorde ganha a marca de recorde surpresa, sem animação nem som.
- **FR-031**: A faixa MUST poder baixar quando um treino é apagado ou corrigido. Ficar sem treinar MUST NOT baixar a faixa.
- **FR-032**: Um treino MUST voltar a ser avaliado como completo ou não conforme as séries que ficaram; mudar o dia MUST manter a duração registrada.
- **FR-033**: Editar e apagar MUST funcionar sem internet e chegar aos outros aparelhos da conta quando houver rede. O CSV exportado MUST refletir o resultado.

**Geral**

- **FR-034**: Os ajustes novos MUST valer na hora. Sons e tamanho do texto são guardados na conta; o aviso do descanso é de cada aparelho.
- **FR-035**: Os ajustes novos MUST manter Pessoal organizado por assunto (conta, treino, sons e avisos, aparência, dados) e cada um a até 3 toques da aba.

### Key Entities

- **Ajustes da conta**: passam a ter os três grupos de som, o volume e o tamanho do texto, além de descanso, vibração, frases e tema.
- **Aviso deste aparelho**: se o fim do descanso avisa neste celular e em que estado está (ligado, desligado, bloqueado, precisa instalar).
- **Treino salvo**: ganha a possibilidade de ser corrigido e apagado; continua com dia, duração, séries, respostas e se foi completo.
- **Série salva**: carga, reps, ordem e marca de recorde, que pode mudar quando o histórico é corrigido.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Quem recusou o aviso no primeiro treino consegue ligá-lo e receber um aviso de teste em menos de 1 minuto, sem ajuda.
- **SC-002**: Em 20 avisos de teste com internet, pelo menos 19 chegam em até 15 s.
- **SC-003**: Em 10 ciclos de bloquear e desbloquear o iPhone durante um treino, o som toca na série seguinte em todos.
- **SC-004**: Corrigir a carga de uma série salva leva menos de 30 s a partir da aba Histórico.
- **SC-005**: Em 100% dos casos de teste, depois de editar ou apagar, recordes, "última vez", Progresso e faixa ficam iguais aos de uma conta em que o treino corrigido tivesse sido registrado certo desde o início, exceto o tipo da marca de recorde (programado ou surpresa).
- **SC-006**: 100% dos textos e controles das telas principais passam nos contrastes mínimos, nos dois temas.
- **SC-007**: Com o texto "Muito grande" em 360×640, uma pessoa conclui um treino inteiro sem encontrar texto ou botão cortado.
- **SC-008**: Com o leitor de tela e sem olhar, uma pessoa vai do Início a uma série registrada com a carga ajustada, sem ajuda.
- **SC-009**: Registrar uma série prevista continua custando 1 toque.

## Assumptions

- "Escopo todo" = os grupos 1 e 2 da revisão de 2026-12-22 mais editar e apagar treino, como o dono do produto aprovou.
- **Fora do escopo**: reordenar arrastando, exercício por tempo, lembrete de treino, treino avulso, medidas do corpo, semana leve, adicionar a um treino salvo um exercício que não foi feito, recuperar treino apagado, privacidade e termos, e-mail e domínio próprios, login com Apple e app nativo com Atividade ao Vivo.
- A notificação do fim do descanso usa o som do próprio celular; volume e grupos valem para os sons de dentro do app.
- Um grupo de som por assunto basta; não há escolha de som diferente para cada momento.
- Para saber se um treino corrigido é completo, vale o que a ficha previa no dia. Nos treinos salvos antes desta versão, que não guardam essa informação, vale a ficha atual; se o exercício ou a ficha não existir mais, fica o estado original.
- O dia do treino muda, mas o horário não é editável.
- O tamanho de texto do iPhone não chega de forma confiável a apps instalados pela web; por isso o Kata tem o próprio ajuste. O zoom do sistema continua liberado.

## Mudanças em relação à Feature 1

| Regra da Feature 1 | O que muda | Por quê |
|---|---|---|
| FR-047: a faixa nunca cai | Pode baixar ao apagar ou corrigir um treino | Clarificação de 2026-12-22; a faixa precisa ser verdadeira |
| FR-050: ajustes de vibração e sons | Sons em três grupos com volume; vibração só onde funciona | O ajuste único não resolve no iPhone |
| FR-028a: permissão pedida no primeiro treino | Também pode ser ligada em Pessoal | Quem recusava não tinha volta |
| FR-025: "Desfazer" por 6 s | 12 s | Tempo curto demais para leitor de tela |
| Editar e apagar treino fora do escopo | Entram agora | Erro de digitação virava recorde permanente |

## Dependencies

- **Protótipo**: o dono do produto dispensou o desenho prévio e a revisão das telas em 2026-12-22 (registrado no plano).
- **Constituição, princípio I** ("telas principais cabem sem rolagem em 360×640"): vale para o texto Padrão. A rolagem nos tamanhos maiores (FR-020) está justificada no plano.
- **Teste em iPhone e Android de verdade**: som com a chave de silencioso, aviso com o celular bloqueado e leitor de tela não se comprovam só em celular emulado. O dono do produto testa no iPhone; falta definir quem testa no Android.
- **Teste com 5 pessoas da Feature 1 (T146)**: independe desta feature e pode acontecer antes; o que elas disserem pode ajustar as prioridades daqui.
