# Data Model: Feature 2

Migração `0006_ajustes_e_edicao.sql`. Campos em camelCase no aparelho.

## profiles (novos)
| Campo | Tipo | Regra |
|---|---|---|
| sound_set, sound_rest, sound_record | boolean, padrão true | copiados de `sound` na migração |
| volume | int, padrão 100 | 0 a 100, de 10 em 10 |
| text_size | text, padrão `md` | `md`, `lg`, `xl` |

`sound` fica: vale "algum grupo ligado", para versões antigas do app.

## sessions (novo)
| Campo | Tipo | Regra |
|---|---|---|
| planned | jsonb, nulo | `[{ "id": fichaExerciseId, "sets": n }]`, gravado ao concluir; nulo nos antigos |

## rest_alarms (novo)
| Campo | Tipo | Regra |
|---|---|---|
| kind | text, padrão `rest` | `rest` ou `test` |

## Só no aparelho (localStorage)
- `kata-push-off`: aviso desligado neste aparelho.
- `kata-text`: tamanho do texto, mantido depois de sair.

## Estados do aviso
`unsupported` | `install` (iPhone fora da Tela de Início) | `blocked` (permissão negada) | `off` | `on`

## Correção de um treino
Entrada: dia, respostas e a lista final de séries de trabalho (`id` ou nova). Validação: ao menos uma série;
carga ≥ 0; reps ≥ 1; dia entre a criação da conta e hoje (o dia original é sempre aceito); nota até 500.
Saída, numa transação: sessão, séries mudadas, séries novas, séries removidas e marcas refeitas.
Exercício sem série de trabalho perde também os aquecimentos.
