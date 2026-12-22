# Implementation Plan: Ajustes de som e avisos, acessibilidade e correção do histórico

**Branch**: `main` (sem branch própria) | **Date**: 2026-12-22 | **Spec**: [spec.md](spec.md)

## Summary

Seis histórias sobre o app da Feature 1. Regras novas em funções puras em `src/core` (grupos de som, correção
do histórico, marcas de recorde), gravação atômica no Dexie com a fila de envio que já existe, e uma migração
(`0006`) para os campos novos. Contraste e tamanho do texto saem dos tokens CSS. Nenhuma dependência nova.

## Technical Context

**Language/Version**: TypeScript 7 (estrito), React 19

**Primary Dependencies**: Vite, vite-plugin-pwa, Dexie, Supabase JS, Zustand, React Router 7 (todas já em uso)

**Storage**: IndexedDB (Dexie, sem mudança de versão: nenhum índice novo) e Postgres (migração 0006)

**Testing**: Vitest + Testing Library; Deno (Edge Function); pgTAP e Playwright (precisam do Docker, ausente neste PC)

**Target Platform**: PWA em iOS 16.4+ e Android; 360×640 como menor tela

**Project Type**: web app + Supabase

**Performance Goals**: salvar uma correção em menos de 1 s com 2 anos de treinos (~300 sessões)

**Constraints**: funciona sem internet, menos aviso do descanso (precisa de rede)

**Scale/Scope**: 1 rota nova, 2 folhas novas, 1 migração, 1 função alterada

## Constitution Check

| Princípio | Situação |
|---|---|
| I. Simples | Registrar continua em 1 toque. Editar: aba Histórico → folha do treino → Editar = 3 toques. **Exceção justificada abaixo** (rolagem com texto maior). |
| II. Local primeiro | Edição e exclusão gravam no Dexie numa transação e entram na fila. Exclusão é lógica. |
| III. TDD | Cada regra e tela tem teste antes do código. E2E e pgTAP são escritos, mas só rodam com o Docker de volta: **pendência declarada**. |
| IV. Núcleo puro | `core/sound.ts`, `core/editSession.ts`; `e1rm` e `rankOf` reaproveitados, sem fórmula repetida. |
| V. Acessível | Contraste testado a partir dos tokens; sons respeitam os ajustes. |
| VI. Privacidade | Campos novos em tabelas com RLS; nenhum dado novo sai do Supabase. |

Reavaliado depois do desenho: sem violação nova.

## Project Structure

```text
src/core/            sound.ts, editSession.ts (novos); belts.ts, types.ts
src/data/            push.ts, supabase.ts, repos/profile.ts, repos/sessions.ts, repos/editSession.ts (novo)
src/ui/              sound.ts, Sheet.tsx, Toast.tsx, announce.tsx, textSize.ts (novos: announce, textSize), tokens.css, base.css
src/app/             Layout.tsx, titles.ts (novo), ThemeSync.tsx, router.tsx
src/features/pessoal/    PessoalPage.tsx, SoundSheet.tsx, RestNotice.tsx (novos: SoundSheet, RestNotice)
src/features/historico/  SessionSetsSheet.tsx, EditSessionPage.tsx (novo)
src/features/treino/     TuneRow, EditSetSheet, ExerciseScreen, SummaryPage, TreinoShell, RestAlarm, queries
supabase/            migrations/0006_ajustes_e_edicao.sql, functions/send-rest-alarms, tests/ajustes.test.sql
```

## Complexity Tracking

| Exceção | Por que é necessária | Alternativa recusada |
|---|---|---|
| Telas principais rolam com o texto Grande e Muito grande (princípio I) | Texto 130% não cabe em 360×640 sem esconder conteúdo. Só acontece para quem escolheu o tamanho; no Padrão nada muda e "Feito" fica sempre visível | Limitar a 115% deixaria de atender quem mais precisa |
| Telas novas sem passar pelo protótipo aprovado | O dono do produto dispensou a revisão em 2026-12-22 ("nao vou revisar e confio em voce"). As telas usam só peças que já existem | Desenhar no protótipo sem ninguém revisar não agrega |
