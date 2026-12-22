# Contratos: Feature 2

## Rotas
| Rota | Tela | Título |
|---|---|---|
| `/historico/editar/:sessionId` | Editar treino | "Editar treino" |

Treino inexistente, apagado ou em andamento volta para `/historico`. Sair com mudanças pede confirmação.

## Banco
- `claim_rest_alarms(max_rows)` devolve também `kind`; só `service_role` executa.
- Gatilho `keep_deleted` em `sessions` e `set_logs`: `deleted_at` preenchido nunca volta a nulo.

## Push (`send-rest-alarms` → service worker)
| kind | type | title | body | url |
|---|---|---|---|---|
| rest | `rest-end` | Descanso acabou | Próxima série de {exercício} | /treino |
| test | `test` | Aviso de teste | Tudo certo: o fim do descanso vai chegar assim. | /pessoal |

A função aceita `kind` ausente como `rest`. O app só envia `kind` no teste.

## Ordem de publicação
1. Migração 0006. 2. Função `send-rest-alarms`. 3. App (push na `main`). O app novo antes da migração quebra o envio do perfil e dos treinos.
