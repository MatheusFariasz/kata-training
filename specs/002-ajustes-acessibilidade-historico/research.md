# Research: Feature 2

## R1. Som no iPhone com a chave de silencioso (FR-010, FR-012)
- **Decisão**: sessão de áudio `ambient` (`navigator.audioSession.type`, onde existir) e aviso fixo na folha de sons do iPhone: "A chave de silencioso cala os sons do Kata."
- **Por quê**: `playback` toca com a chave ligada, mas interrompe a música de outros apps. FR-012 é absoluto; FR-010 aceita o aviso.
- **Recusado**: elemento `<audio>` mudo em laço para forçar `playback` (mesmo efeito na música).

## R2. Som que não volta depois de bloquear (FR-011)
- **Decisão**: retomar o AudioContext em qualquer estado diferente de `running` (o iOS usa `interrupted`), ao tocar e ao voltar o foco. Se não retomar em 400 ms, fechar e criar outro.
- **Por quê**: hoje só `suspended` é tratado. A causa não foi comprovada no aparelho: o dono confere no iPhone.

## R3. Volume e grupos (FR-007 a FR-009, FR-013)
- **Decisão**: um GainNode mestre; ganho = (volume/100)². Colunas `sound_set`, `sound_rest`, `sound_record`, `volume`. O campo antigo `sound` continua sendo gravado (algum grupo ligado) para aparelhos ainda na versão anterior.
- **Linha local sem os campos novos**: grupos seguem `sound`, volume 100. A regra fica em `soundPrefsOf`.

## R4. Aviso de teste (FR-004)
- **Decisão**: linha em `rest_alarms` com `kind = 'test'` e `fire_at` daqui a 3 s. O job de 5 s entrega em cerca de 8 s. É o caminho real, então o teste prova o aviso de verdade.
- **Recusado**: `showNotification` local (não testa o envio) e função nova (mais uma peça).
- `claim_rest_alarms` passa a devolver `kind`; como o tipo de retorno muda, é `drop` + `create` com os grants refeitos.

## R5. Desligar por aparelho (FR-005)
- **Decisão**: marca `kata-push-off` no localStorage e cancelamento, na nuvem, dos alarmes pendentes da inscrição deste navegador. A inscrição fica, então religar é imediato.

## R6. Tamanho do texto (FR-018 a FR-020)
- **Decisão**: `--ts` (1, 1.15, 1.3) multiplica cada `font-size` por `calc()`; números grandes de tela usam `--tsb` (1, 1.05, 1.1), que já são muito maiores que o texto. O valor fica em `data-text` no `<html>` e no localStorage, como o tema.
- **Recusado**: `zoom` (encolhe a largura útil para 277 px e quebra alturas em vh) e `rem` com fonte raiz (mesmo resultado, com números menos legíveis).

## R7. Contraste (FR-016, FR-017)
- **Decisão**: tokens próprios para texto (`--prt`, `--okt`, `--gdt`) e para contorno de controle (`--bd`); `--line` fica só para divisórias. Um teste lê `tokens.css` e calcula os pares nos dois temas.
- **Itens feitos** deixam de usar `opacity`, que derruba o contraste.

## R8. Marcas de recorde ao corrigir (FR-030)
- **Decisão**: refazer em ordem de `local_date` e `started_at`, só dos exercícios mudados, com a regra do registro: o primeiro treino do exercício não marca recorde, e o recorde corre dentro do treino.
- O treino em andamento não entra.

## R9. Mudar o dia (FR-026, FR-032)
- **Decisão**: `started_at`, `finished_at` e `logged_at` andam o mesmo intervalo que o dia. A duração não muda, e "última vez", Progresso e CSV, que ordenam por esses campos, ficam certos.

## R10. Completo ou não (FR-032)
- **Decisão**: `sessions.planned` (jsonb) guarda, ao concluir, as séries previstas de cada exercício. Só reavalia se o número de séries mudou. Treino antigo usa a ficha atual; se faltar o treino ou algum exercício feito, mantém o estado.

## R11. Apagado vence editado
- **Achado**: o envio é `upsert`; uma edição feita sem internet noutro aparelho poderia ressuscitar um treino apagado (`deleted_at` nulo).
- **Decisão**: gatilho no servidor em `sessions` e `set_logs`: se a linha já está apagada, continua apagada.

## R12. Leitor de tela (FR-021 a FR-024)
- **Decisão**: uma região `aria-live` do app, repetida dentro da folha aberta (o VoiceOver ignora o que está fora de `aria-modal`). Título por rota em `document.title` e anunciado. Avisos rápidos passam pela mesma região.
