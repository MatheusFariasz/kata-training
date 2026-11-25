# Data Model: Kata MVP

**Feature**: [spec.md](./spec.md) · **Research**: [research.md](./research.md)

Unidades do domínio: carga em kg (decimal), reps inteiras, tempo em segundos, datas em ISO. O mesmo
modelo existe no aparelho (Dexie, nomes em camelCase) e na nuvem (Postgres, snake_case).

## Campos comuns (todas as tabelas sincronizadas)

| Campo | Tipo | Regra |
|---|---|---|
| `id` | uuid | Gerado no aparelho (`crypto.randomUUID()`). |
| `user_id` | uuid | Dono da linha. RLS: só o dono lê e escreve. Exceção: em `profiles` o dono é o próprio `id`. |
| `created_at` | timestamptz | Definido ao criar. |
| `updated_at` | timestamptz | Definido pelo servidor em todo insert/update (gatilho). Cursor da sincronização. |
| `deleted_at` | timestamptz \| null | Apagar = preencher. Linhas apagadas não aparecem nas telas. |

## Entidades sincronizadas

### profiles (1 por conta)

| Campo | Tipo | Regra |
|---|---|---|
| `id` | uuid | = id do usuário no Auth. |
| `name` | text | Obrigatório, 1–60 caracteres. |
| `body_weight_kg` | numeric \| null | Opcional, 20–400. |
| `rest_s` | int | Padrão 90; 15–600, passo 15. |
| `rest_warm_s` | int | Padrão 45; 0–300, passo 15. |
| `vibration`, `sound`, `quotes` | bool | Padrão true. |
| `theme` | enum `system`\|`light`\|`dark` | Padrão `system`. |
| `tips_seen` | text[] | Telas cujas dicas já foram vistas; "Rever as dicas" esvazia. |
| `today_pick` | jsonb \| null | `{ weekStart, treinoId }`: troca do treino de hoje na fila (FR-011). |

### fichas

| Campo | Tipo | Regra |
|---|---|---|
| `name` | text | 1–40 caracteres. |
| `started_on` | date | "desde nov 2026". |
| `is_active` | bool | Exatamente uma ficha ativa por conta (não apagada). |

Transições: `guardada ⇄ ativa` (trocar bloqueado com sessão `in_progress`). "Copiar a atual" duplica
treinos e exercícios da ficha com ids novos; recorde e "última vez" seguem pelo `exercise_ref`.

### treinos

| Campo | Tipo | Regra |
|---|---|---|
| `ficha_id` | uuid → fichas | |
| `position` | int | 0–5. A letra é `"ABCDEF"[position]`, calculada. Excluir reposiciona os seguintes. |
| `name` | text | 1–40 caracteres. |
| `color` | enum `anil`\|`vermelhao`\|`pinheiro`\|`ocre`\|`ameixa`\|`sumi` | Ao criar, a primeira cor não usada na ficha. |

Regras: 1–6 treinos não apagados por ficha; não apaga o último.

### custom_exercises

| Campo | Tipo | Regra |
|---|---|---|
| `name` | text | 1–60 caracteres. |
| `muscles` | text[] | Opcional; mesmos códigos da biblioteca (`peito`, `costas`, `quad`…). |

### ficha_exercises

| Campo | Tipo | Regra |
|---|---|---|
| `treino_id` | uuid → treinos | |
| `exercise_ref` | text | `lib:<slug>` ou `custom:<uuid>`. Chave do recorde e da "última vez". |
| `name` | text | Nome mostrado (editável; não muda o `exercise_ref`). |
| `position` | int | Ordem no treino. |
| `sets` | int | 1–10. |
| `rep_min`, `rep_max` | int | 1–50, `rep_min ≤ rep_max`. |
| `load_step` | numeric | 1, 2, 2,5, 5 ou 10. |
| `note` | text | Opcional, até 120 caracteres. |

### sessions (um treino feito ou em andamento)

| Campo | Tipo | Regra |
|---|---|---|
| `ficha_id`, `treino_id` | uuid | Referência ao que foi treinado. |
| `letter`, `treino_name`, `color` | snapshot | Como estava no dia (histórico não muda se o treino mudar). |
| `ficha_size` | int | Número de treinos da ficha no dia (semana completa / bônus). |
| `status` | enum `in_progress`\|`done` | |
| `started_at`, `finished_at` | timestamptz | Duração = diferença. |
| `local_date` | date | Dia no fuso do aparelho; base do calendário e da semana (segunda a domingo). |
| `complete` | bool | Todas as séries planejadas de todos os exercícios feitas. Definido ao salvar. |
| `counts_in_queue` | bool | false quando veio de "Treinar mesmo assim" (FR-012). |
| `effort` | int 1–5 \| null | Questionário. |
| `energy` | enum `cansado`\|`normal`\|`disposto` \| null | |
| `pain` | text[] \| null | `ombro`, `cotovelo`, `lombar`, `joelho`, `outra`; `[]` = "Nenhuma"; null = pulou. |
| `note` | text | Opcional, até 500 caracteres. |

Transições: `in_progress → done` (salvar). Só pode existir uma `in_progress` por conta; ela sobrevive a
fechar o app e é retomada pelo Início.

### set_logs (séries registradas)

| Campo | Tipo | Regra |
|---|---|---|
| `session_id` | uuid → sessions | |
| `ficha_exercise_id` | uuid | Exercício da ficha no dia. |
| `exercise_ref` | text | Copiado do exercício da ficha. |
| `exercise_name` | text | Nome do dia (histórico, CSV). |
| `position` | int | Ordem dentro do exercício na sessão (aquecimentos incluídos). |
| `weight_kg` | numeric | ≥ 0; 0 = peso do corpo. |
| `reps` | int | ≥ 1. |
| `is_warmup` | bool | Não conta como série nem para recorde. |
| `record_kind` | enum `none`\|`planned`\|`surprise` | Definido ao registrar (FR-037). |
| `logged_at` | timestamptz | |

Editável e apagável só enquanto a sessão está `in_progress` (corrigir, remover, desfazer).

### push_subscriptions e rest_alarms (só nuvem e envio)

| Tabela | Campos | Regra |
|---|---|---|
| `push_subscriptions` | `endpoint` (único), `p256dh`, `auth`, `user_agent` | Uma por aparelho. Apagada quando o push devolve 404/410. |
| `rest_alarms` | `subscription_id`, `fire_at`, `status` `pending`\|`sent`\|`canceled`, `exercise_name` | Criado ao começar o descanso; cancelado ao registrar ou pular; o job envia os `pending` com `fire_at ≤ now()`. |

## Só no aparelho

| Tabela | Uso |
|---|---|
| `outbox` | `{ seq, table, rowId, op }` em ordem; limpo após envio confirmado. |
| `syncState` | Cursor `updated_at` por tabela e data do último envio. |
| `kata-accounts` (banco à parte) | Ids das contas que já entraram neste aparelho. |
| Estado de tela (Zustand, não persistido) | Exercício aberto, aba de aquecimento, modo recorde, valores ajustados (override), série extra, descanso (`endsAt`), aviso de "Registrar agora", último registro para desfazer. |

## Valores calculados (funções puras em `src/core`)

| Valor | Fonte | Regra |
|---|---|---|
| Última vez de um exercício | `set_logs` de trabalho da sessão `done` mais recente com o mesmo `exercise_ref` | Uma série por posição. |
| Recorde (1RM) | Maior `weight × (1 + reps/30)` entre séries de trabalho com carga do `exercise_ref` | Empate não é recorde (tolerância 0,05 kg). |
| Meta da série | Progressão dupla (FR-022) + deslocamento pela série anterior de hoje + teto anti-recorde (FR-023) | |
| Sugestão do modo recorde | FR-036 | |
| Fila da semana e treino de hoje | Treinos da ficha ativa em ordem − sessões `done` com `counts_in_queue` na semana; `today_pick` vai para a frente | |
| Pontos da faixa | Σ sessões `done`: 1 se `complete`, senão 0,5; ×1,5 se a sequência de semanas completas já terminadas antes da semana do treino for ≥ 4 (a semana em andamento não conta) | Semana completa = sessões completas cobrindo todos os `ficha_size` treinos. |
| Faixa e grau | Pontos nos limites 0/8/24/50/90/150/240, 4 graus iguais; depois da preta, faixa de 200 pontos para graus | |
| Tendência do exercício | 1RM das últimas 8 sessões; variação das últimas 4 | ≥ +2% subindo, > −1% igual, senão caiu; parado = igual há 3+ sessões. |
| Volume | Σ `weight × reps` das séries de trabalho | |
