# Tasks: Feature 2

TDD: em cada tarefa, teste primeiro, ver falhar, implementar. Cita o requisito entre parênteses.

## Fase 1: base
- [X] T001 Migração `supabase/migrations/0006_ajustes_e_edicao.sql` e teste `supabase/tests/ajustes.test.sql` (data-model.md: `profiles.sound_set`, `profiles.sound_rest`, `profiles.sound_record`, `profiles.volume`, `profiles.text_size`, `sessions.planned`, `rest_alarms.kind`; R4, R11)
- [X] T002 Tipos, fábricas e padrões: `src/core/types.ts`, `src/test/factories.ts` (data-model.md: `profiles.volume`, `profiles.text_size`, `sessions.planned`)
- [X] T003 `src/core/sound.ts` com teste: grupos, `soundPrefsOf`, legado (FR-007, FR-013)
- [X] T004 `src/data/repos/profile.ts` com teste: validação dos campos novos e `sound` legado (data-model.md: `profiles.sound_set`, `profiles.sound_rest`, `profiles.sound_record`, `profiles.volume`, `profiles.text_size`; FR-008, FR-018, FR-034)

## Fase 2: US1 aviso do descanso (P1)
- [X] T005 `src/data/push.ts` e `src/data/supabase.ts` com teste: estado, desligar por aparelho, teste (data-model.md: `rest_alarms.kind`; FR-001, FR-002, FR-004, FR-005)
- [X] T006 `supabase/functions/send-rest-alarms` e `src/sw.ts`: aviso de teste (FR-004)
- [X] T007 `src/features/pessoal/RestNotice.tsx` com teste; passo a passo de instalar reaproveitado; teste sem internet avisa e não promete (FR-001 a FR-004)
- [X] T008 `RestAlarm.tsx`: "Agora não" informa que dá para ligar em Pessoal (FR-006)

## Fase 3: US2 corrigir ou apagar treino (P1)
- [X] T009 `src/core/editSession.ts` com teste: marcas, mudança de dia, completo, impacto de apagar (FR-028 a FR-032)
- [X] T010 `src/data/repos/editSession.ts` com teste: salvar atômico, apagar, equivalência com conta certa; `planned` em `finishSession` (data-model.md: `sessions.planned`; FR-026, FR-029, FR-033, SC-005)
- [X] T011 `SessionSetsSheet.tsx` com teste: Editar e Apagar com confirmação e faixa (FR-025, FR-028)
- [X] T012 `EditSessionPage.tsx`, rota e teste: séries, dia, respostas, descarte, última série (FR-026, FR-027)

## Fase 4: US3 sons e US6 vibração
- [X] T013 `src/ui/sound.ts` com teste: volume, retomada, `ambient`, `canVibrate` (FR-008 a FR-012, FR-014)
- [X] T014 Telas do treino e do Início usam grupos e respeitam a vibração (FR-007, FR-015)
- [X] T015 `SoundSheet.tsx` e teste; volume zero avisa (FR-007 a FR-010)

## Fase 5: US4 leitura e US5 leitor de tela
- [X] T016 Tokens e CSS de contraste com teste que lê `tokens.css` (FR-016, FR-017)
- [X] T017 `--ts` em todo o CSS, `src/ui/textSize.ts`, mínimo de 12 px, "Feito" fixo; teste (FR-018 a FR-020)
- [X] T018 `src/ui/announce.tsx`, `Toast.tsx`, `src/app/titles.ts`, "Desfazer" 12 s, com teste (FR-021, FR-024)
- [X] T019 `Sheet.tsx`: foco recebe, prende e devolve, com teste (FR-023)
- [X] T020 `TuneRow.tsx`, `EditSetSheet.tsx` e ajustes de Pessoal anunciam o valor, com teste (FR-022)

## Fase 6: fechamento
- [X] T021 Pessoal por assunto com os ajustes novos e teste (FR-014, FR-034, FR-035)
- [X] T022 E2E `e2e/ajustes.spec.ts`, `e2e/historico-editar.spec.ts` (rodam com Docker)
- [X] T023 Conferir em 360×640, dois temas e três tamanhos no navegador (SC-006, SC-007)
- [X] T024 Documentos: README, ARQUITETURA, comentário da faixa em `belts.ts` (FR-031)
- [ ] T025 Rodar os testes de banco e E2E com o Docker instalado
- [ ] T026 Publicar: migração 0006, função e app, nesta ordem, com o ok do dono
- [ ] T027 Roteiro no iPhone (quickstart) pelo dono
- [ ] T028 Roteiro no Android (falta definir quem testa)

## Dependências
T001 a T004 antes de tudo; as histórias são independentes depois disso; T021 depende de T007, T015 e T017.
