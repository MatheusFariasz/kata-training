# Feature Specification: Kata MVP (tudo o que está no protótipo)

**Feature Branch**: `001-kata-mvp`

**Created**: 2026-11-22

**Status**: Draft

**Input**: User description: "Feature 1: registrar treino (fichas, tela do exercício com modo recorde, questionário pós-treino e histórico), seguindo o protótipo em docs/prototipo.html". Ampliado pelo dono do produto: "quero que já faça tudo que fizemos no protótipo".

**Referência**: `docs/prototipo.html` (versão v10). Onde esta spec não detalha uma tela, vale o protótipo. Os pontos em que a spec diverge dele estão em "Divergências do protótipo".

## Clarifications

### Session 2026-11-22

- Q: Ao criar ou copiar uma ficha com um exercício que já existe (ex.: Supino reto), a "última vez" e o recorde continuam valendo? → A: Sim. Recorde e "última vez" pertencem ao exercício, não à ficha, e seguem para qualquer ficha que o use.
- Q: O que conta como treino "pela metade" para a faixa? → A: Qualquer treino salvo sem todas as séries vale 0,5, mesmo com uma série só (como no protótipo).
- Q: Com a semana completa, a pessoa pode treinar de novo na mesma semana? → A: Sim. O card "Semana completa" tem um botão discreto "Treinar mesmo assim", que começa o próximo treino da ordem da ficha; esse treino vale ponto de faixa, mas não adianta a fila da semana seguinte.
- Q: Ao sair da conta, o que acontece com os dados no celular? → A: Ficam guardados no aparelho e só aparecem de novo quando a mesma conta entrar; outra conta no mesmo celular não vê esses dados.
- Q: O app vai para uso real antes das 9 histórias estarem prontas? → A: Não. O uso real começa só com as 9 histórias prontas e testadas juntas; as prioridades P1–P3 servem só para ordenar a construção.
- Q: Como a pessoa recupera a senha do login por e-mail? → A: "Esqueci a senha" na tela de entrar manda um link por e-mail para criar uma senha nova.
- Q: O login com Apple fica na Feature 1? → A: Não. A Feature 1 tem Google e e-mail; Apple entra quando o app abrir ao público ou virar app de loja (exige conta de desenvolvedor Apple, US$ 99/ano).
- Q: Com o celular bloqueado no descanso, o app avisa o fim por notificação? → A: Sim. Com internet, o app agenda o aviso na nuvem e uma notificação chega no fim do descanso (Android e iPhone com o app instalado, iOS 16.4 ou mais novo).
- Q: Onde o app fica hospedado, com que endereço, repositório e região? → A: Vercel, no endereço grátis (ex.: `kata-training.vercel.app`), sem domínio próprio por enquanto; repositório público no GitHub; banco do Supabase em São Paulo.
- Q: Como confirmar "Remover esta série" e "Remover a última série"? → A: Botão vermelho com segundo toque ("Toque de novo para remover"), igual a "Remover da ficha".
- Q: O que a pessoa vê quando algo dá errado numa tela? → A: Um aviso "Não foi possível salvar. Tentar novamente", sem perder o que foi digitado ou ajustado; se a tela não carrega, a mensagem aparece no lugar do conteúdo com "Tentar novamente".
- Q: Quando o bônus ×1,5 da faixa começa? → A: Na semana seguinte à 4ª semana seguida com a ficha completa; a semana em andamento só conta quando termina.
- Q: O aviso para adicionar o Kata à tela inicial pode ser fechado? → A: Sim. Aparece a cada abertura pelo navegador (nunca no meio de um treino), com "Instalar" e "Agora não"; com o app instalado, não aparece.
- Q: O que conta como "abrir" para o aviso de instalar? → A: Carregar a página do zero (digitar o endereço, abrir um link ou recarregar); voltar de outra aba ou app sem recarregar não mostra o aviso de novo.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Fazer o treino do dia e registrar as séries (Priority: P1)

A pessoa abre o app na academia, vê o treino de hoje e toca em "Começar treino". Na lista de exercícios escolhe um. Na tela do exercício aparece a meta da série (carga e reps) com o que ela fez da última vez embaixo de cada número. Ela faz a série e toca em "Feito". O descanso começa sozinho. Se fez diferente do previsto, ajusta com − e + antes de tocar. Ao terminar as séries, o botão leva ao próximo exercício.

**Why this priority**: é o motivo do app existir. Se registrar der trabalho, a pessoa volta para o papel.

**Independent Test**: com uma ficha de um treino e dois exercícios, iniciar o treino, registrar todas as séries com um toque cada e conferir que cada série ficou salva com a carga e as reps certas, inclusive com o celular sem internet.

**Acceptance Scenarios**:

1. **Given** um treino com "Supino reto 4 × 8–12" e última vez 60 kg × 8, **When** a pessoa abre o exercício, **Then** vê "Série 1 de 4", a meta pela progressão dupla, "última vez: 60 kg" e "última vez: 8 · faixa 8 a 12" embaixo dos números.
2. **Given** a tela do exercício, **When** a pessoa toca em "Feito", **Then** a série é registrada com um toque, aparece o aviso "Série 1 registrada: 60×9" com "Desfazer", o botão enche um pouco de água e o descanso de 1:30 começa.
3. **Given** o descanso correndo, **When** a pessoa toca em "Feito", **Then** o app não registra, avisa quanto falta e muda o botão para "Registrar agora"; um segundo toque registra.
4. **Given** a pessoa fez 10 reps em vez de 9, **When** toca em + nas reps e depois em "Feito", **Then** a série é salva com 10 reps.
5. **Given** todas as séries do exercício feitas, **When** a tela atualiza, **Then** mostra "Exercício completo" e o botão vira "Próximo exercício ›", que abre o próximo exercício com séries abertas.
6. **Given** a aba "Aquec." selecionada, **When** a pessoa toca em "Feito · aquec.", **Then** o aquecimento é salvo com metade da carga e 10 reps, não conta como série e o descanso é o de aquecimento (0:45).
7. **Given** uma série já feita, **When** a pessoa toca na aba "2✓", **Then** abre "Corrigir série 2", onde dá para mudar carga e reps ou remover a série.
8. **Given** o app fechado no meio do treino, **When** a pessoa abre de novo, **Then** o Início mostra "Retomar treino · 2/5" e nada do que foi registrado se perdeu.

---

### User Story 2 - Bater recorde de propósito ou de surpresa (Priority: P1)

A meta normal nunca vem pronta para bater recorde. Quando a pessoa quer tentar, toca em "Modo recorde": a tela muda de estilo, mostra o recorde atual ("recorde: 60 kg", "recorde: 9 reps com 60 kg") e sugere o mínimo que passa. Se ela passar do recorde fora do modo, conta como "recorde surpresa".

**Why this priority**: o recorde é a principal motivação do app e foi o que o dono do produto mais gostou no protótipo.

**Independent Test**: com um exercício de recorde conhecido, entrar no modo recorde, registrar a sugestão e ver o sol vermelho; repetir fora do modo com valores acima do recorde e ver o sol dourado.

**Acceptance Scenarios**:

1. **Given** um exercício cuja meta já passaria do recorde, **When** a tela abre, **Then** a sugestão fora do modo é igualar a última vez (ou reduzir reps até não passar), um sol vermelho aparece no canto do exercício na lista e o botão aparece cheio em vermelho: "Recorde ao alcance".
2. **Given** o modo recorde ligado, **When** os valores passam do recorde, **Then** a mensagem diz "Passa do seu recorde (1RM X kg). Pode subir mais se quiser." e o botão vira "Tentar recorde".
3. **Given** o modo recorde ligado, **When** a pessoa baixa os valores até não passar, **Then** a mensagem diz "Assim não passa do recorde. Suba a carga ou as reps." e o botão vira "Feito (sem recorde)".
4. **Given** o modo recorde, **When** a pessoa registra uma série acima do recorde, **Then** é um recorde programado: sol vermelho nascendo, som de taiko, vibração e o aviso "Recorde! 1RM est. X kg".
5. **Given** fora do modo recorde, **When** a pessoa ajusta valores que passam do recorde, **Then** aparece um sol dourado e a mensagem "60×10 passa do seu recorde. Se fizer, conta como recorde surpresa"; ao registrar, sol dourado com raios, aviso "Recorde surpresa!" e som próprio.
6. **Given** um exercício sem recorde ainda (primeira vez ou sem carga), **When** a tela abre, **Then** o botão de modo recorde não aparece.

---

### User Story 3 - Concluir o treino e responder o questionário (Priority: P1)

Ao finalizar, a pessoa vê o resumo (volume, comparação com a última vez do mesmo treino, recordes do dia e a variação de cada exercício) e responde um questionário curto em passos: esforço, energia, dor e uma nota opcional. Ao salvar, uma onda cobre a tela, folhas de bordo caem e o treino entra no histórico.

**Why this priority**: sem concluir, o treino não vira histórico, não atualiza a "última vez" e não conta para a faixa.

**Independent Test**: registrar ao menos uma série, finalizar, responder (ou pular) as 4 perguntas, salvar e conferir o treino no Histórico com as respostas.

**Acceptance Scenarios**:

1. **Given** um treino sem nenhuma série registrada, **When** a pessoa toca em finalizar, **Then** o app avisa "Registre ao menos uma série para finalizar".
2. **Given** exercícios com séries abertas, **When** a pessoa finaliza, **Then** o app lista os exercícios incompletos e oferece "Finalizar mesmo assim" ou "Voltar ao treino".
3. **Given** o resumo, **Then** mostra o volume total em kg, a variação em % contra o último treino com a mesma letra, o número de recordes batidos hoje (e quantos foram surpresa) e a variação de cada exercício, com "pulado" nos que não tiveram série.
4. **Given** o questionário, **When** a pessoa toca num esforço de 1 a 5, **Then** o app avança sozinho para "Como você chegou?" (Cansado, Normal, Disposto), depois "Sentiu dor ou desconforto?" (Nenhuma, Ombro, Cotovelo, Lombar, Joelho, Outra; várias ao mesmo tempo, com "Continuar") e por fim "Quer anotar algo?".
5. **Given** qualquer passo do questionário, **Then** dá para voltar, pular e, no fim, refazer.
6. **Given** a pessoa salva o treino, **Then** a onda cobre a tela, as folhas caem, o app volta ao Início, o treino sai da fila da semana e a "última vez" e o recorde de cada exercício feito são atualizados.

---

### User Story 4 - Montar e manter as fichas (Priority: P1)

A pessoa monta a ficha com treinos (letra automática pela ordem, nome livre e cor) e exercícios (séries, faixa de reps e passo de carga). Pode ter várias fichas: a em uso e as antigas guardadas com o histórico.

**Why this priority**: o app funciona a partir da ficha; sem ela não há treino.

**Independent Test**: criar uma ficha do zero com dois treinos, adicionar exercícios pela busca na biblioteca e por nome próprio, editar a regra de um exercício, trocar de ficha e voltar.

**Acceptance Scenarios**:

1. **Given** a aba Fichas, **Then** aparece o card "Em uso" com o nome da ficha, "desde nov 2026 · 3 treinos · 1 guardada" e "Trocar ou criar ›", e a grade de treinos com letra, cor, nome, número de exercícios e os dois primeiros exercícios.
2. **Given** menos de 6 treinos, **When** a pessoa toca em "+ Novo treino", **Then** o treino nasce com a próxima letra e uma cor ainda não usada, e abre a folha para dar nome e escolher a cor (Anil, Vermelhão, Pinheiro, Ocre, Ameixa, Sumi).
3. **Given** o detalhe de um treino, **When** a pessoa toca em "+ Adicionar exercício" e digita "sup", **Then** a busca mostra exercícios da biblioteca com esse trecho; sem resultado, oferece "Criar “texto digitado”".
4. **Given** um exercício na ficha, **When** a pessoa toca nele, **Then** edita nome, séries, "Repetições de … até …" e o passo de subida (+1, +2, +2,5, +5, +10 kg), com a regra explicada em uma frase; "Remover da ficha" é vermelho e pede um segundo toque.
5. **Given** o detalhe de um treino, **When** a pessoa toca na lixeira, **Then** o app pede confirmação, avisa que o histórico continua salvo e não deixa excluir o último treino da ficha.
6. **Given** a folha "Suas fichas", **Then** dá para renomear a ficha em uso, ativar uma guardada, "Copiar a atual" ou criar "Nova"; trocar de ficha guarda a atual com o histórico.
7. **Given** um treino em andamento, **When** a pessoa tenta trocar de ficha, **Then** o app pede para terminar o treino antes.
8. **Given** a pessoa mudou um peso durante o treino, **Then** a ficha não muda; só a "última vez" é atualizada ao salvar.

---

### User Story 5 - Entrar no app: conta, primeira ficha e dicas (Priority: P2)

Na primeira abertura a pessoa cria a conta (Google ou e-mail com nome e senha de 8+ caracteres) ou entra numa conta existente. Em seguida monta a primeira ficha, que é obrigatória: do zero ou "ficha pronta" (3 perguntas: dias por semana, objetivo, tempo de treino). Depois o app mostra dicas curtas uma vez em cada tela.

**Why this priority**: necessário para o app real, mas o registro (P1) pode ser testado antes com uma ficha criada direto.

**Independent Test**: instalar do zero, criar conta por e-mail, escolher ficha pronta (3 dias, Hipertrofia, Começando agora) e conferir que a ficha tem treinos A, B e C com 3 exercícios cada, 3 × 8–12.

**Acceptance Scenarios**:

1. **Given** a tela "Crie sua conta", **When** a pessoa preenche nome, e-mail inválido ou senha curta, **Then** o app avisa "Preencha nome e um e-mail válido" ou "A senha precisa ter 8 caracteres ou mais".
2. **Given** a tela de entrar com e-mail, **When** a pessoa toca em "Esqueci a senha" e informa o e-mail, **Then** recebe um link por e-mail que abre o app para criar uma senha nova, e depois entra normalmente.
3. **Given** a conta criada, **Then** aparece "Monte sua ficha" com "Montar do zero" e "Ficha pronta"; não dá para usar o app sem ficha.
4. **Given** "Ficha pronta", **When** a pessoa responde as 3 perguntas (com voltar), **Then** o app cria a ficha: 2 dias = Superiores/Inferiores; 3 = Peito-ombro-tríceps/Costas-bíceps/Pernas; 4 acrescenta Ombros e abdômen; 5 acrescenta Braços. Força = 5 × 3–5, Hipertrofia = 3 × 8–12, Resistência = 3 × 12–15. Começando = 3 exercícios por treino, 6 meses a 2 anos = 4, mais de 2 anos = 5.
5. **Given** "Montar do zero", **Then** o app cria o treino A vazio e abre o detalhe dele com a dica "Comece adicionando os exercícios deste treino".
6. **Given** um usuário novo, **When** visita cada tela pela primeira vez (Fichas, detalhe do treino, Início, exercício, Progresso, Histórico, Pessoal), **Then** vê dicas com destaque no elemento, "Próxima", "Pular" e "Entendi"; no Progresso as dicas usam dados de exemplo e depois a tela volta aos dados reais.
7. **Given** uma pessoa que já tem conta, **When** entra no novo celular, **Then** encontra fichas, histórico, recordes e faixa.
8. **Given** a pessoa abriu o Kata pelo navegador (sem o app instalado), **When** a primeira tela aparece, **Then** surge o aviso "Adicione o Kata à tela inicial" com "Instalar" e "Agora não"; no Android, "Instalar" abre a instalação do navegador; no iPhone, mostra o passo a passo (Compartilhar → Adicionar à Tela de Início).
9. **Given** a pessoa tocou em "Agora não", **When** abrir o Kata pelo navegador de novo, **Then** o aviso aparece outra vez; aberto pelo ícone da tela inicial, nunca aparece.

---

### User Story 6 - Início: treino de hoje e fila da semana (Priority: P2)

O Início mostra a data, quantos treinos da semana foram feitos, a saudação com o primeiro nome, a frase do dia, o card "Hoje" com o treino sugerido (exercícios com a meta e ↑ quando a carga sobe, recordes ao alcance, tempo estimado e data do último) e a fila da semana. Tocar em outro treino da fila troca o de hoje.

**Why this priority**: é o ponto de partida do treino, mas o treino também pode ser testado direto pela lista.

**Independent Test**: com ficha A, B, C e B feito, conferir que o Início sugere A, que tocar em C troca o de hoje para C e que "Começar treino" abre o treino C.

**Acceptance Scenarios**:

1. **Given** a fila A, C e B feito, **Then** a semana mostra B "feito", A "hoje" e C "próximo", com "Quer outro treino hoje? Toque nele.".
2. **Given** um treino em andamento, **When** a pessoa toca em outro treino da fila, **Then** o app avisa "Termine o treino atual antes de trocar".
3. **Given** todos os treinos da semana feitos, **Then** o card diz "Semana completa · 3 de 3 treinos feitos. Descanso também é treino." e mostra um botão discreto "Treinar mesmo assim", que começa o próximo treino da ordem da ficha.
4. **Given** o treino de hoje sem exercícios, **Then** o card diz "Sem exercícios ainda" com "Ir para Fichas".
5. **Given** a primeira abertura do Início no dia, **Then** uma folha de bordo atravessa a tela uma vez; a frase do dia troca sozinha a cada dia e pode ser desligada em Pessoal.

---

### User Story 7 - Ver o histórico (Priority: P2)

A aba Histórico mostra um calendário do mês: cada dia com treino tem a letra e a cor do treino, sol vermelho se houve recorde e dourado se houve recorde surpresa. Tocar num dia mostra o card do treino.

**Why this priority**: dá confiança de que nada se perdeu e é onde a pessoa relê suas notas.

**Independent Test**: salvar dois treinos em dias diferentes, abrir o Histórico, navegar entre meses e conferir o card de cada dia.

**Acceptance Scenarios**:

1. **Given** o mês atual, **Then** o topo mostra "N treinos · X t · Y recordes" e o calendário de segunda a domingo, com o dia de hoje marcado.
2. **Given** um dia com treino, **When** a pessoa toca nele, **Then** o card mostra letra, nome, data, duração, volume em toneladas, número de séries, esforço (ex.: "4/5 pesado"), etiquetas de energia, dor e recorde surpresa, a nota e "Ver séries de cada exercício ›".
3. **Given** "Ver séries de cada exercício", **Then** abre a lista com cada exercício e as séries feitas (ex.: "60×10, 60×9, 60×8").
4. **Given** um mês sem treino, **Then** aparece "Nenhum treino neste mês."; ‹ e › trocam o mês.

---

### User Story 8 - Ver o progresso e a faixa (Priority: P3)

A aba Progresso responde "Você está evoluindo?": uma frase do mês, o card da faixa e os exercícios agrupados em "Precisa de atenção", "Subindo" e "Igual", cada um com mini curva e variação. A faixa sobe com constância.

**Why this priority**: motiva a longo prazo, mas só tem valor depois de semanas de treino registrado.

**Independent Test**: com histórico de 8 sessões por exercício, conferir os grupos, as dicas, a curva de 1RM de um exercício e a faixa a partir dos pontos.

**Acceptance Scenarios**:

1. **Given** o mês, **Then** o primeiro card diz "Você está mais forte que no mês passado" (média ≥ +2%), "Você manteve a força este mês" (entre −1% e +2%) ou "Sua força caiu um pouco este mês", com treinos, recordes e força média do mês.
2. **Given** um exercício que caiu, **Then** aparece em "Precisa de atenção" com "Caiu. Tire 10% da carga e suba de novo"; um exercício igual há 3 treinos ou mais aparece lá com uma dica de destrave.
3. **Given** "Subindo", **Then** mostra os 3 primeiros e "Ver os outros N"; "Igual" abre e fecha.
4. **Given** um exercício na lista, **When** a pessoa toca nele, **Then** vê o recorde, o 1RM estimado e a curva das últimas 8 vezes, com uma recomendação.
5. **Given** o card da faixa, **Then** mostra a faixa desenhada com os graus, "Faixa verde · 2 graus", a barra até o próximo grau, "Faltam N treinos completos" e as semanas seguidas (com "bônus ×1,5" a partir de 4); tocar abre "Como a faixa funciona".
6. **Given** a pessoa salva um treino que a leva a um novo grau ou faixa, **Then** um grou de origami voa na tela e o aviso diz "Novo grau na faixa verde" ou "Faixa azul! Constância é tudo.".
7. **Given** nenhum exercício com duas sessões, **Then** aparece "Ainda sem treinos para comparar…".

---

### User Story 9 - Pessoal: conta e ajustes (Priority: P3)

A aba Pessoal mostra a conta (nome, e-mail, faixa, número de treinos) e os ajustes: descanso entre séries, descanso após aquecimento, vibração, sons tradicionais, frases na tela inicial e tema. Também: rever as dicas, exportar dados, sair e excluir a conta.

**Why this priority**: os valores padrão bastam para treinar; os ajustes refinam.

**Independent Test**: mudar o descanso para 2:00, desligar o som, trocar para tema escuro e conferir o efeito no treino; exportar os dados; excluir a conta.

**Acceptance Scenarios**:

1. **Given** o ajuste de descanso, **When** a pessoa toca em + ou −, **Then** muda de 15 em 15 s (entre séries de 0:15 a 10:00; após aquecimento de 0:00 a 5:00).
2. **Given** "Editar", **Then** a pessoa muda nome, e-mail e peso corporal opcional.
3. **Given** "Exportar meus dados", **Then** o app baixa um arquivo CSV com todos os treinos e séries.
4. **Given** "Sair da conta", **Then** o app pede confirmação, explica que os dados continuam na conta e volta para a tela de entrada; os dados ficam guardados no aparelho e voltam quando a mesma conta entrar, e outra conta no mesmo celular não os vê.
5. **Given** "Excluir conta" (vermelho), **Then** o app avisa que apaga para sempre as fichas, os N treinos, os recordes e a faixa, pede "Excluir para sempre" e apaga tudo do aparelho e da nuvem.
6. **Given** "Rever as dicas do app", **Then** as dicas voltam a aparecer uma vez em cada tela.

---

### Edge Cases

- **Sem internet na academia**: tudo do treino funciona e fica salvo no aparelho; a sincronização acontece quando a rede voltar, sem perder nada.
- **Sem internet na primeira abertura**: criar conta e entrar precisam de rede; o app avisa e oferece tentar de novo.
- **Celular bloqueado no descanso**: ao voltar, o tempo restante está certo (contado pelo horário de término); durante o treino a tela não apaga sozinha; no fim do descanso há aviso, vibração (onde o aparelho permite) e o sino.
- **Exercício de peso do corpo (carga 0)**: só aparecem as reps; a progressão é +1 rep; não há recorde por carga.
- **Exercício novo (primeira vez)**: "primeira vez: ajuste a carga"; a primeira carga registrada vira a referência de todas as séries.
- **Carga digitada mais de 25% acima da maior carga da última vez**: o app avisa e pede "Salvar mesmo assim".
- **Mais séries que a ficha**: série extra pelo menu ⋯ ("Fazer série extra"); as abas passam a mostrar a série extra.
- **Pular exercício**: pelo menu ⋯; ele fica como "pulado" no resumo.
- **Desfazer**: o aviso de série registrada tem "Desfazer" por 6 s; desfazer apaga a série e para o descanso.
- **Progressão em pirâmide**: cada série compara com a mesma série da última vez, então cargas diferentes por série funcionam.
- **Série anterior feita com carga diferente da meta**: a meta da série seguinte desloca a carga na mesma diferença.
- **Excluir um treino com histórico**: o histórico mantém a letra, o nome e a cor do dia em que foi feito.
- **Sair com treinos ainda não enviados**: como os dados ficam no aparelho, nada se perde; o envio continua quando a mesma conta entrar de novo.
- **Navegador sem instalação direta** (ex.: Firefox ou navegadores dentro de outros apps): o aviso de instalar mostra como adicionar pelo menu do navegador; no iPhone fora do Safari, orienta abrir no Safari.
- **Duas contas no mesmo celular**: cada conta vê só os próprios dados guardados no aparelho.
- **Dois treinos no mesmo dia**: o dia mostra o mais recente no card e permite alternar entre eles.
- **Ficha com 6 treinos**: "+ Novo treino" some.
- **Leitor de tela e movimento reduzido**: todos os botões têm rótulo; com movimento reduzido, onda, folhas, sol e grou viram uma troca simples sem movimento; com som desligado, nada toca.

## Requirements *(mandatory)*

### Functional Requirements

**Entrada e conta**

- **FR-001**: O app MUST exigir uma conta antes do uso: criar com Google ou e-mail (nome, e-mail válido e senha de no mínimo 8 caracteres) ou entrar numa conta existente. Login com Apple fica fora da Feature 1.
- **FR-001a**: O login por e-mail MUST ter "Esqueci a senha", que envia um link por e-mail para criar uma senha nova.
- **FR-002**: Depois da conta, o app MUST exigir a criação da primeira ficha, "Montar do zero" ou "Ficha pronta", antes de liberar as abas.
- **FR-003**: "Ficha pronta" MUST fazer 3 perguntas em passos com voltar (dias por semana 2–5, objetivo Hipertrofia/Força/Resistência, tempo de treino) e montar a ficha pelas regras do cenário 3 da US5, com exercícios marcados como "primeira vez".
- **FR-004**: O app MUST mostrar dicas destacando elementos na primeira visita de cada tela, com "Próxima", "Pular" e "Entendi"; no Progresso, as dicas usam dados de exemplo e a tela volta aos dados reais ao terminar.
- **FR-005**: A conta MUST manter fichas, treinos, recordes, faixa e ajustes iguais em qualquer aparelho em que a pessoa entrar.

**Navegação e layout**

- **FR-006**: O app MUST ter 5 abas com ícone e texto: Início, Fichas, Progresso, Histórico e Pessoal; durante o treino as abas somem.
- **FR-007**: As telas MUST caber sem rolagem num celular de 360×640, exceto Progresso e Pessoal; qualquer tela MUST ser alcançada em até 3 toques a partir de uma aba (4 em fluxos complexos).
- **FR-008**: Alvos de toque MUST ter no mínimo 44×44 px; ações destrutivas MUST ser vermelhas e pedir confirmação.

**Início**

- **FR-009**: O Início MUST mostrar dia e data, "N de M na semana", saudação pela hora com o primeiro nome, a frase do dia (troca sozinha a cada dia, pode ser desligada), o card "Hoje" e a fila da semana.
- **FR-010**: O card "Hoje" MUST mostrar letra e nome do treino, nome da ficha, número de exercícios, tempo estimado, data do último, "N recordes ao alcance hoje" quando houver, cada exercício com a meta da 1ª série (↑ se a carga sobe; "feito" se completo) e "Começar treino" ou "Retomar treino · feitos/total".
- **FR-011**: A fila MUST seguir a ordem da ficha, mostrar os feitos da semana, o de hoje e os próximos; tocar num próximo troca o de hoje (bloqueado com treino em andamento). A fila recomeça na segunda-feira.
- **FR-012**: O Início MUST tratar os estados "Semana completa" e "Sem exercícios ainda". Com a semana completa, "Treinar mesmo assim" começa o próximo treino da ordem; esse treino vale ponto de faixa e fica no histórico, mas não muda a fila da semana seguinte.

**Fichas**

- **FR-013**: A pessoa MUST poder ter várias fichas, uma em uso; as outras ficam guardadas com o histórico; MUST poder renomear a em uso, ativar uma guardada, copiar a atual ou criar uma nova; a troca é bloqueada durante um treino.
- **FR-014**: Cada ficha MUST ter de 1 a 6 treinos; a letra (A–F) vem da ordem na ficha; nome livre; cor entre 6 cores (Anil, Vermelhão, Pinheiro, Ocre, Ameixa, Sumi), com uma cor não usada sugerida ao criar.
- **FR-015**: Excluir um treino MUST pedir confirmação, manter o histórico e ser impedido se for o único da ficha.
- **FR-016**: Cada exercício da ficha MUST ter nome, número de séries, faixa de reps (mín.–máx.), passo de carga (1, 2, 2,5, 5 ou 10 kg) e observação opcional; a edição mostra a regra em uma frase; remover é vermelho e pede um segundo toque.
- **FR-017**: Adicionar exercício MUST usar uma biblioteca de pelo menos 100 exercícios com busca por trecho do nome e permitir criar um exercício com o nome digitado.
- **FR-018**: Mudanças de carga ou reps durante o treino MUST NOT alterar a ficha.
- **FR-018a**: O recorde e a "última vez" MUST pertencer ao exercício (o mesmo exercício da biblioteca ou o mesmo exercício criado pela pessoa), não à ficha; uma ficha nova ou copiada que use o exercício já começa com eles, e as curvas do Progresso não quebram ao trocar de ficha.

**Treino: lista**

- **FR-019**: Iniciar um treino MUST abrir a lista de exercícios com título, nome, contador de exercícios completos, barra de progresso em onda das séries e, por exercício, a meta de todas as séries, "feitas/total" e o sol vermelho no canto quando o recorde está ao alcance.
- **FR-020**: Sair do treino MUST manter o treino em andamento para retomar; o treino em andamento MUST sobreviver ao app fechado.

**Treino: tela do exercício**

- **FR-021**: A tela MUST mostrar o nome, a regra da ficha ("Ficha: 4 séries · 8 a 12 reps · observação"), as abas "Aquec." e uma por série (feitas com ✓), a etiqueta da série ("Série 2 de 4", "Série extra 5", "Aquecimento · não conta como série", "Modo recorde", "Exercício completo"), os números de carga e reps com − e +, e embaixo de cada número o que a pessoa fez da última vez e a faixa de reps com um marcador.
- **FR-022**: A meta MUST seguir a progressão dupla por série: se a mesma série da última vez chegou ao topo da faixa com carga, a carga sobe um passo e as reps voltam ao mínimo; senão, +1 rep até o topo. Sem carga, +1 rep.
- **FR-023**: Fora do modo recorde, a meta MUST NOT vir preenchida acima do recorde: se passaria, o app sugere igualar a última vez ou reduz as reps até não passar.
- **FR-024**: − e + MUST mudar a carga em um passo e as reps em 1; segurar acelera; tocar no número abre a edição por teclado com atalhos ("Última", −5, +2,5, +5).
- **FR-025**: "Feito" MUST registrar a série com um toque; o botão enche de água conforme as séries feitas; o aviso mostra a série e "Desfazer" por 6 s.
- **FR-026**: Depois de cada série (exceto a última do exercício), o descanso MUST começar sozinho com o tempo configurado (padrão 1:30; 0:45 após aquecimento), em um círculo de água que esvazia, com opção de pular; o tempo é contado pelo horário de término.
- **FR-027**: Tocar em "Feito" durante o descanso MUST apenas avisar o tempo restante e mudar para "Registrar agora"; o segundo toque registra.
- **FR-028**: No fim do descanso o app MUST avisar "Descanso acabou", vibrar e tocar o sino, conforme os ajustes.
- **FR-028a**: Com o celular bloqueado ou o app em segundo plano e com internet, o app MUST enviar uma notificação no fim do descanso, com no máximo 10 s de atraso; a notificação é cancelada se a pessoa registrar ou pular o descanso antes. A permissão de notificação é pedida no primeiro treino, explicando para que serve; sem permissão ou sem rede, valem só a tela acesa e o tempo certo ao voltar.
- **FR-029**: A aba "Aquec." MUST inverter as cores da tela, sugerir metade da carga e 10 reps, e o registro MUST NOT contar como série.
- **FR-030**: Tocar numa série feita MUST abrir "Corrigir série N" para mudar carga e reps ou remover a série; "Remover esta série" é vermelho e pede um segundo toque ("Toque de novo para remover").
- **FR-031**: O menu ⋯ MUST oferecer: ver a tabela de séries (série, última, meta, hoje, média; toque corrige), observação, passo da carga, série extra (quando as séries acabaram), remover a última série (vermelho, com segundo toque) e pular o exercício.
- **FR-032**: Com o exercício completo, o botão MUST virar "Próximo exercício ›" (ou "Ver lista ›" se não houver outro aberto).
- **FR-033**: Durante o treino a tela MUST NOT apagar sozinha.

**Recorde**

- **FR-034**: O recorde de cada exercício MUST ser o maior 1RM estimado pela fórmula de Epley (carga × (1 + reps/30)), só para séries com carga.
- **FR-035**: O botão de modo recorde MUST aparecer em exercícios com recorde, fora do aquecimento e com séries abertas; MUST ficar cheio em vermelho com "Recorde ao alcance" quando a meta passaria do recorde.
- **FR-036**: No modo recorde, o app MUST mudar o estilo da tela, mostrar o recorde como série ("recorde: 60 kg", "recorde: 9 reps com 60 kg"), sugerir a meta se ela já passa, senão o mínimo que passa (+1 rep se cabe na faixa, senão +1 passo de carga), e dizer se os valores atuais passam ou não.
- **FR-037**: Uma série que passa do recorde MUST ser "recorde programado" se feita no modo recorde (sol vermelho, taiko) e "recorde surpresa" se feita fora dele (sol dourado com raios, som próprio); fora do modo, valores ajustados acima do recorde MUST mostrar o sol dourado e o aviso de surpresa antes do registro.

**Conclusão e questionário**

- **FR-038**: Finalizar MUST exigir ao menos uma série e, com séries abertas, confirmar com a lista dos exercícios incompletos.
- **FR-039**: O resumo MUST mostrar volume total, variação contra o último treino da mesma letra, recordes de hoje (e surpresas) e variação de cada exercício ou "pulado".
- **FR-040**: O questionário MUST ter 4 passos em sequência (esforço 1–5 de Leve a Máximo, energia, dor por região com várias escolhas, nota opcional), com avanço automático nas escolhas únicas, voltar, pular e refazer.
- **FR-041**: Salvar MUST gravar o treino no histórico com data, duração, séries, volume, respostas e recordes; atualizar a "última vez" e o recorde de cada exercício feito; tirar o treino da fila; e somar os pontos da faixa.
- **FR-042**: Ao salvar, uma onda MUST cobrir a tela, folhas de bordo MUST cair, e com novo grau ou faixa um grou de origami MUST voar, com o aviso correspondente.

**Histórico**

- **FR-043**: O Histórico MUST mostrar o calendário do mês (segunda a domingo) com navegação de mês, o resumo do mês (treinos, toneladas, recordes), os dias com treino marcados pela letra e cor, sol vermelho para recorde e dourado para surpresa, e hoje destacado.
- **FR-044**: Tocar num dia MUST mostrar o card do treino com os dados do cenário 2 da US7 e acesso às séries de cada exercício.

**Progresso e faixa**

- **FR-045**: O Progresso MUST mostrar a frase do mês, o card da faixa e os exercícios em "Precisa de atenção", "Subindo" e "Igual", com mini curva do 1RM das últimas 8 sessões e variação das últimas 4 (≥ +2% subindo; > −1% igual; abaixo, caindo).
- **FR-046**: "Precisa de atenção" MUST reunir os que caíram e os iguais há 3 treinos ou mais, com uma dica; "Subindo" mostra 3 e expande; "Igual" abre e fecha; tocar num exercício abre recorde, 1RM e curva.
- **FR-047**: A faixa MUST somar 1 ponto por treino completo (todas as séries da ficha feitas) e 0,5 por qualquer outro treino salvo, mesmo com uma série só, ×1,5 a partir da semana seguinte à 4ª semana seguida de ficha completa (a semana em andamento só conta quando termina); pular uma semana zera a sequência; a faixa nunca cai.
- **FR-048**: As faixas MUST ser Branca 0, Amarela 8, Laranja 24, Verde 50, Azul 90, Marrom 150 e Preta 240 pontos, cada uma com 4 graus em partes iguais; depois da preta, um novo grau a cada 50 pontos, até 4; "Como a faixa funciona" explica as regras e o tempo estimado de cada faixa.

**Pessoal**

- **FR-049**: Pessoal MUST mostrar a conta (inicial, nome, e-mail, faixa, número de treinos) com edição de nome, e-mail e peso corporal opcional.
- **FR-050**: Pessoal MUST ter os ajustes de descanso entre séries, descanso após aquecimento, vibração, sons, frases e tema (Sistema, Claro, Escuro), aplicados na hora e guardados na conta.
- **FR-051**: Pessoal MUST permitir rever as dicas, exportar os dados em CSV, sair da conta (com confirmação) e excluir a conta com todos os dados (vermelho, com confirmação).

**Dados, identidade e sons**

- **FR-052**: Toda gravação MUST aparecer na tela na hora e ficar salva no aparelho mesmo sem internet, sendo enviada à conta quando houver rede, sem perder nada.
- **FR-053**: O visual MUST seguir a identidade do protótipo: Grande Onda numa faixa fina no topo, logo "Mar raso" (anilha com ondas e sol vermelho), paleta Onda de Kanagawa, tema claro e escuro com contraste AA, e kanji fora da navegação e dos títulos.
- **FR-054**: Os sons MUST ser os do protótipo (madeira ao registrar, taiko no recorde, som próprio no recorde surpresa, sino no fim do descanso e ao concluir) e as animações MUST durar menos de 3 s e respeitar o movimento reduzido e o ajuste de som.
- **FR-055**: Textos MUST estar em português do Brasil, com palavras de academia e carga em kg.

**Erros e instalação**

- **FR-056**: Quando uma gravação falha, a tela MUST mostrar o aviso "Não foi possível salvar. Tentar novamente" sem perder o que foi digitado ou ajustado; quando uma tela não consegue carregar, MUST mostrar a mensagem no lugar do conteúdo com "Tentar novamente". Nenhum erro tira a pessoa do treino em andamento.
- **FR-057**: Aberto pelo navegador sem estar instalado, o app MUST mostrar a cada abertura (cada vez que a página carrega do zero: endereço digitado, link ou recarregar; voltar de outra aba ou app sem recarregar não conta) o aviso "Adicione o Kata à tela inicial", com "Instalar" (instalação do navegador no Android; passo a passo Compartilhar → Adicionar à Tela de Início no iPhone; instruções do menu do navegador onde não houver instalação direta) e "Agora não". O aviso MUST NOT aparecer com o app instalado nem durante um treino, e fechar não bloqueia o uso no navegador.

### Key Entities

- **Conta**: a pessoa; nome, e-mail, peso corporal opcional e ajustes (descansos, vibração, som, frases, tema, dicas vistas).
- **Ficha**: conjunto de treinos; nome, data de início, se está em uso.
- **Treino da ficha**: letra (pela ordem), nome, cor; pertence a uma ficha; lista ordenada de exercícios.
- **Exercício da ficha**: nome, séries, faixa de reps, passo de carga, observação; ligado a um exercício da biblioteca ou criado pela pessoa.
- **Exercício da biblioteca**: nome e grupos musculares; 100+ itens; a pessoa pode criar os seus. Por pessoa, guarda a "última vez" (uma série por posição) e o recorde, compartilhados por todas as fichas que usam o exercício.
- **Sessão de treino**: um treino feito ou em andamento; data, duração, letra, nome e cor do dia, respostas do questionário (esforço, energia, dores, nota), se teve recorde e recorde surpresa, se foi completo, volume.
- **Série registrada**: pertence a uma sessão e a um exercício; carga, reps, se é aquecimento, se foi recorde programado ou surpresa, ordem.
- **Faixa**: pontos acumulados e semanas seguidas de ficha completa; a faixa e o grau saem dos pontos.
- **Fila da semana**: treinos feitos na semana e a ordem dos próximos, com o de hoje primeiro.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Registrar uma série feita como previsto custa 1 toque; uma série com reps diferentes custa no máximo 3 toques.
- **SC-002**: Do Início até a primeira série registrada leva no máximo 3 toques ("Começar treino", exercício, "Feito").
- **SC-003**: 100% das séries registradas sem internet continuam lá depois de fechar o app e aparecem no outro aparelho em até 1 minuto depois que a rede voltar.
- **SC-004**: Uma pessoa nova cria a conta e uma ficha pronta em menos de 2 minutos.
- **SC-005**: Concluir o treino e responder o questionário leva menos de 30 segundos.
- **SC-006**: Todas as telas principais cabem sem rolagem em 360×640 e passam no contraste AA nos temas claro e escuro.
- **SC-007**: O recorde e a meta calculados batem com as regras em 100% dos casos de teste (progressão, pirâmide, peso do corpo, recorde programado e surpresa).
- **SC-008**: Ao voltar de um celular bloqueado, o descanso mostra o tempo certo com erro de no máximo 1 segundo; com internet e permissão, a notificação do fim do descanso chega em até 10 s em 95% das vezes.
- **SC-009**: Em um teste com 5 pessoas que treinam, todas registram um treino completo na primeira vez sem ajuda.

## Assumptions

- **Escopo** = tudo o que está no protótipo v10, por decisão do dono do produto. Ficam para features próprias os itens do MVP que ainda não têm tela no protótipo: exercício por tempo, medidas do corpo, lembrete de treino, treino avulso, semana leve, editar e apagar treino no histórico e reordenar exercícios arrastando. Também ficam de fora: calculadora de anilhas, supersérie e drop set, vídeo, integração com Saúde, versão social e versão desktop.
- **Entrega**: o uso real começa só quando as 9 histórias estiverem prontas e testadas juntas. As prioridades P1–P3 ordenam a construção, não lançamentos separados.
- O botão "Foto da ficha de papel" (desativado com "Em breve" no protótipo) não entra.
- O botão "Ver com dados de exemplo" da entrada não entra; os dados de exemplo aparecem só nas dicas do Progresso.
- A letra do treino é a posição na ficha; ao excluir um treino, os seguintes sobem uma letra; o histórico guarda a letra, o nome e a cor do dia.
- A fila da semana recomeça na segunda-feira; "semana com ficha completa" (para o bônus da faixa) = todos os treinos da ficha feitos na semana, de segunda a domingo.
- "Tempo estimado" do treino no Início = média da duração das últimas sessões daquele treino; sem histórico, cerca de 55 min.
- A biblioteca de 100+ exercícios é montada pela equipe a partir dos nomes usados em academias brasileiras, com o grupo muscular de cada exercício.
- O CSV exportado tem uma linha por série: data, ficha, treino, exercício, ordem, carga, reps, aquecimento, recorde.
- Excluir a conta apaga os dados no aparelho e na nuvem; a conta segue a LGPD antes de abrir ao público.
- O descanso com a tela bloqueada segue `docs/ARQUITETURA.md`: tela acesa no treino, tempo pelo horário de término e notificação quando houver rede.

## Divergências do protótipo

| O que muda | Protótipo | App real | Por quê |
|---|---|---|---|
| Descanso | Contagem a cada segundo | Calculado pelo horário de término | Continua certo depois de bloquear o celular |
| Conta | Não salva nada fora do aparelho | Sincroniza com a nuvem | Backup e troca de celular (FR-005) |
| Login com Apple | Botão "Continuar com Apple" | Fora da Feature 1 | Exige conta de desenvolvedor Apple (US$ 99/ano); volta antes de abrir ao público |
| "Foto da ficha de papel" | Botão desativado "Em breve" | Não aparece | Nielsen: não mostrar o que não funciona |
| "Ver com dados de exemplo" | Botão na entrada | Não aparece; exemplo só nas dicas do Progresso | Conta obrigatória; evita confundir dados de exemplo com reais |
| "Esqueci a senha" e "Nova senha" | Não existem | Telas novas | Login por e-mail real precisa de recuperação (FR-001a) |
| Semana completa | Sem como treinar | Botão "Treinar mesmo assim" | Clarificação de 2026-11-22 (FR-012) |
| Notificação do descanso | Não existe | Pedido de permissão e aviso com o celular bloqueado | FR-028a |
| Sem internet na entrada e nova versão do app | Não existem | Avisos novos | Casos reais de um app instalado |
| Aviso para adicionar à tela inicial | Não existe | Aviso a cada abertura pelo navegador | Pedido do dono do produto; o app instalado abre em tela cheia e recebe a notificação do descanso no iPhone (FR-057) |
| Remover série | Remove direto | Vermelho, com segundo toque | Constituição: ações destrutivas pedem confirmação |
| Erros | Não tratados | Aviso com "Tentar novamente" | Constituição: toda tela trata o estado de erro (FR-056) |

As telas e os avisos novos desta tabela são prototipados em `docs/prototipo.html` e aprovados pelo dono do produto antes da implementação (constituição, fluxo de desenvolvimento).

## Dependências e pendências

- **Constituição**: emendada para a v2.0.0 em 2026-11-22. O princípio II agora exige conta antes do primeiro uso, como no protótipo.
- **Infraestrutura decidida**: hospedagem na Vercel (plano grátis, endereço `kata-training.vercel.app` ou o nome livre mais próximo), repositório público no GitHub, Supabase na região São Paulo, agendador na nuvem para a notificação do descanso, sem domínio próprio na Feature 1.
- **Atenção, repositório público**: nenhuma chave secreta pode entrar no código. Só a URL e a chave pública do Supabase ficam no app; chaves secretas ficam nos cofres da Vercel e do Supabase.
- **Atenção, Vercel grátis**: o plano Hobby não permite uso comercial. Se o Kata passar a cobrar ou ter anúncio, a hospedagem precisa do plano Pro ou de uma troca de hospedagem.
- **E-mails da conta** (confirmação e "Esqueci a senha"): na Feature 1 usam o envio padrão do Supabase, que tem limite baixo de e-mails por hora e serve para uso pessoal. Antes de abrir ao público, configurar um envio próprio com domínio.

### Tarefas do dono do produto (fora do código)

Estas tarefas precisam da conta ou da decisão do dono do produto. O `/speckit-tasks` deve incluí-las como tarefas marcadas "[Dono]" na fase de preparação, antes das tarefas que dependem delas.

1. Criar (ou usar) a conta no GitHub e autorizar a criação do repositório público `kata-training`.
2. Criar a conta no Supabase entrando com o GitHub e criar o projeto `kata-training` na região South America (São Paulo); guardar a senha do banco num gerenciador de senhas.
3. Passar a URL do projeto e a chave pública ("anon") do Supabase para o desenvolvimento. A chave secreta ("service_role") nunca vai para o código.
4. No Supabase, em Authentication: deixar ligado o login por e-mail com confirmação e cadastrar as URLs permitidas (o endereço da Vercel e `http://localhost:5173`).
5. Criar no Google Cloud o projeto do Kata, a tela de consentimento e as credenciais de login (OAuth, tipo Web) com o endereço de retorno do Supabase, e colar o ID e o segredo no Supabase, em Authentication → Google.
6. Criar a conta na Vercel entrando com o GitHub, importar o repositório `kata-training`, escolher o nome `kata-training` e cadastrar as variáveis com a URL e a chave pública do Supabase.
7. No Supabase, em Database → Extensions, ligar `pg_cron` (agendador) e `pg_net` (chamadas de rede), usados pela notificação do descanso.
8. Guardar como segredos do Supabase as chaves de notificação (VAPID), que o desenvolvimento gera.
9. Instalar e entrar na ferramenta de linha de comando do Supabase (`supabase login`), para o desenvolvimento aplicar o banco e as funções.
10. Instalar o Docker Desktop, usado pelo Supabase local nos testes (os testes nunca usam o projeto real).
11. No fim, testar no próprio celular: instalar o app na tela inicial, permitir notificações e fazer um treino com o celular bloqueado no descanso (no iPhone, iOS 16.4 ou mais novo).

12. Aprovar no protótipo as telas e os avisos novos da tabela "Divergências do protótipo", antes de eles serem implementados.
13. No fim, fazer um teste com 5 pessoas que treinam, cronometrando criar conta e ficha pronta (meta: menos de 2 min) e concluir o treino com o questionário (meta: menos de 30 s), sem ajuda.

**Para depois da Feature 1** (antes de abrir ao público): comprar domínio próprio, configurar envio de e-mail próprio, assinar o Apple Developer Program para o login com Apple e revisar a LGPD (termos e política de privacidade).
