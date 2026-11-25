// Questionário pós-treino em 4 passos (FR-040; data-model.md › sessions.effort, sessions.energy,
// sessions.pain, sessions.note): escolha única avança sozinha; dá para voltar, pular e refazer.
import { ENERGY_LEVELS, PAIN_SPOTS, type Energy, type PainSpot } from '../../core/types'

export interface QuizState {
  /** 0 esforço, 1 energia, 2 dor, 3 nota, 4 fim. */
  step: number
  effort: number | null
  energy: Energy | null
  /** null = não respondeu; [] = "Nenhuma". */
  pain: PainSpot[] | null
  note: string
}

export const EMPTY_QUIZ: QuizState = { step: 0, effort: null, energy: null, pain: null, note: '' }

const EFFORT = ['Leve', 'Moderado', 'Puxado', 'Pesado', 'Máximo']
const ENERGY_LABEL: Record<Energy, string> = { cansado: 'Cansado', normal: 'Normal', disposto: 'Disposto' }
const PAIN_LABEL: Record<PainSpot, string> = { ombro: 'Ombro', cotovelo: 'Cotovelo', lombar: 'Lombar', joelho: 'Joelho', outra: 'Outra' }
const STEPS = 4

export function Quiz({ value: q, onChange }: { value: QuizState; onChange: (q: QuizState) => void }) {
  const set = (patch: Partial<QuizState>) => onChange({ ...q, ...patch })
  const go = (step: number) => set({ step })

  if (q.step >= STEPS) {
    const parts = [
      q.effort && `Esforço ${q.effort}/5`,
      q.energy && ENERGY_LABEL[q.energy],
      q.pain && (q.pain.length ? `Dor: ${q.pain.map((p) => PAIN_LABEL[p].toLowerCase()).join(', ')}` : 'Sem dor'),
      q.note.trim() && 'com nota',
    ].filter(Boolean)
    return (
      <div className="quiz">
        <div className="qdone">
          <span>{parts.join(' · ') || 'Sem respostas'}</span>
          <button type="button" className="link" onClick={() => go(0)}>
            Refazer
          </button>
        </div>
      </div>
    )
  }

  const pressed = (on: boolean) => ({ 'aria-pressed': on })
  return (
    <div className="quiz">
      <div className="qtop">
        {q.step ? (
          <button type="button" className="qb" aria-label="Voltar à pergunta anterior" onClick={() => go(q.step - 1)}>
            ‹ Voltar
          </button>
        ) : (
          <span className="lbl">Como foi o treino?</span>
        )}
        <div className="qdots" role="img" aria-label={`Pergunta ${q.step + 1} de ${STEPS}`}>
          {Array.from({ length: STEPS }, (_, j) => (
            <i key={j} className={j <= q.step ? 'on' : undefined} />
          ))}
        </div>
        <button type="button" className="qb" onClick={() => go(q.step + 1)}>
          Pular
        </button>
      </div>
      <div className="qstep">
        {q.step === 0 && (
          <>
            <div className="qq" id="q-effort">
              Esforço do treino
            </div>
            <div className="qopts n5 big" role="group" aria-labelledby="q-effort">
              {[1, 2, 3, 4, 5].map((v) => (
                <button key={v} type="button" aria-label={`${v} · ${EFFORT[v - 1]}`} {...pressed(q.effort === v)} onClick={() => set({ effort: v, step: 1 })}>
                  {v}
                </button>
              ))}
            </div>
            <div className="mu qscale">
              <span>1 leve</span>
              <span>5 máximo</span>
            </div>
          </>
        )}
        {q.step === 1 && (
          <>
            <div className="qq" id="q-energy">
              Como você chegou?
            </div>
            <div className="qopts big" role="group" aria-labelledby="q-energy">
              {ENERGY_LEVELS.map((v) => (
                <button key={v} type="button" {...pressed(q.energy === v)} onClick={() => set({ energy: v, step: 2 })}>
                  {ENERGY_LABEL[v]}
                </button>
              ))}
            </div>
          </>
        )}
        {q.step === 2 && (
          <>
            <div className="qq" id="q-pain">
              Sentiu dor ou desconforto?
            </div>
            <div className="qopts" role="group" aria-labelledby="q-pain">
              <button type="button" {...pressed(q.pain !== null && q.pain.length === 0)} onClick={() => set({ pain: [], step: 3 })}>
                Nenhuma
              </button>
              {PAIN_SPOTS.map((v) => {
                const on = !!q.pain?.includes(v)
                return (
                  <button
                    key={v}
                    type="button"
                    {...pressed(on)}
                    onClick={() => set({ pain: on ? q.pain!.filter((x) => x !== v) : [...(q.pain ?? []), v] })}
                  >
                    {PAIN_LABEL[v]}
                  </button>
                )
              })}
            </div>
            {!!q.pain?.length && (
              <button type="button" className="btn ghost qnext" onClick={() => go(3)}>
                Continuar ›
              </button>
            )}
          </>
        )}
        {q.step === 3 && (
          <>
            <label className="qq" htmlFor="q-note">
              Quer anotar algo?
            </label>
            <textarea
              id="q-note"
              className="f"
              maxLength={500}
              placeholder="Opcional. Ex.: dormi mal, academia cheia"
              value={q.note}
              onChange={(e) => set({ note: e.target.value })}
            />
            <button type="button" className="btn ghost qnext" onClick={() => go(4)}>
              Concluir
            </button>
          </>
        )}
      </div>
    </div>
  )
}
