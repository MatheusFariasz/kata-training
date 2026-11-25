# Contrato: exportar dados (CSV)

- **Arquivo**: `kata-treinos-AAAA-MM-DD.csv`, UTF-8 com BOM (abre certo no Excel), separador `;`,
  decimal com vírgula, uma linha por série registrada de sessões `done`, em ordem de data e posição.
- **Colunas**, nesta ordem:

| Coluna | Exemplo |
|---|---|
| `data` | `2026-11-22` |
| `ficha` | `Hipertrofia` |
| `treino` | `A · Peito e tríceps` |
| `exercicio` | `Supino reto` |
| `serie` | `1` (aquecimentos numerados à parte: `aq1`) |
| `carga_kg` | `60` ou `62,5` |
| `reps` | `10` |
| `aquecimento` | `sim` / `nao` |
| `recorde` | `programado` / `surpresa` / vazio |
| `esforco` | `4` ou vazio |
| `energia` | `Disposto` ou vazio |
| `dor` | `Ombro, Lombar`, `Nenhuma` ou vazio |
| `nota` | texto entre aspas, com aspas internas duplicadas |

- Campos da sessão (`esforco`, `energia`, `dor`, `nota`) repetem em cada linha da sessão.
- Teste exigido: a exportação de um banco de exemplo bate com um arquivo esperado, byte a byte.
