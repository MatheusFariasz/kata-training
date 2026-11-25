// Respostas da ficha pronta entre as 3 perguntas (cada uma tem sua rota, para o voltar do celular).
import { create } from 'zustand'
import type { Respostas } from '../../core/fichaPronta'

export const useRespostas = create<Partial<Respostas>>(() => ({}))
export const resetRespostas = (): void => useRespostas.setState({ dias: undefined, objetivo: undefined, experiencia: undefined }, true)
