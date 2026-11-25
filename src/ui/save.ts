// Gravar com o padrão de erro do app (FR-056): regra quebrada mostra o motivo;
// falha de gravação mostra "Não foi possível salvar." com "Tentar novamente".
import { RuleError } from '../core/errors'
import { showSaveError, toast } from './Toast'

/** Devolve true se gravou. Em erro, a tela continua aberta com o que a pessoa ajustou. */
export async function save(fn: () => Promise<unknown>, onDone?: () => void): Promise<boolean> {
  try {
    await fn()
    onDone?.()
    return true
  } catch (e) {
    if (e instanceof RuleError) toast.show({ text: e.message })
    else showSaveError(() => void save(fn, onDone))
    return false
  }
}
