import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPush, type PushBackend, type PushEnv } from './push'

const USER = '11111111-1111-1111-1111-111111111111'
const SUB = { endpoint: 'https://push.example/abc', p256dh: 'p', auth: 'a' }

function setup(over: Partial<PushEnv> = {}) {
  let permission: NotificationPermission = 'default'
  const backend = {
    saveSubscription: vi.fn(async (row: { id: string }) => row.id),
    insertAlarm: vi.fn(async (_row: { id: string }) => undefined),
    cancelAlarm: vi.fn(async () => undefined),
    cancelPending: vi.fn(async () => undefined),
  } satisfies PushBackend
  const env: PushEnv = {
    vapidKey: 'BPUBLICA',
    supported: () => true,
    permission: () => permission,
    requestPermission: vi.fn(async (): Promise<NotificationPermission> => (permission = 'granted')),
    subscribe: vi.fn(async () => SUB),
    online: () => true,
    userAgent: () => 'teste',
    needsInstall: () => false,
    ...over,
  }
  const push = createPush(backend, env, localStorage)
  return { push, backend, env, setPermission: (p: NotificationPermission) => (permission = p) }
}

beforeEach(() => localStorage.clear())

describe('pedir permissão', () => {
  it('no primeiro treino pede uma vez; "Agora não" não pergunta de novo', () => {
    const { push } = setup()
    expect(push.shouldAsk()).toBe(true)
    push.decline()
    expect(push.shouldAsk()).toBe(false)
  })

  it('não pede sem suporte (iPhone fora da tela inicial), sem chave ou com permissão já decidida', () => {
    expect(setup({ supported: () => false }).push.shouldAsk()).toBe(false)
    expect(setup({ vapidKey: undefined }).push.shouldAsk()).toBe(false)
    const s = setup()
    s.setPermission('denied')
    expect(s.push.shouldAsk()).toBe(false)
  })

  it('permitir pede ao navegador e salva a inscrição na conta', async () => {
    const { push, backend, env } = setup()
    expect(await push.enable(USER)).toBe(true)
    expect(env.requestPermission).toHaveBeenCalled()
    expect(env.subscribe).toHaveBeenCalledWith('BPUBLICA')
    expect(backend.saveSubscription).toHaveBeenCalledWith(expect.objectContaining({ ...SUB, userAgent: 'teste' }))
    expect(push.shouldAsk()).toBe(false)
  })

  it('negado no navegador: não salva nada', async () => {
    const { push, backend } = setup({ requestPermission: vi.fn(async () => 'denied' as const) })
    expect(await push.enable(USER)).toBe(false)
    expect(backend.saveSubscription).not.toHaveBeenCalled()
  })
})

describe('alarme do descanso', () => {
  it('agenda ao começar o descanso com o horário de término e o exercício', async () => {
    const { push, backend, setPermission } = setup()
    setPermission('granted')
    await push.ready(USER)
    await push.schedule(new Date('2026-12-08T18:01:30Z'), 'Supino reto')
    expect(backend.insertAlarm).toHaveBeenCalledWith(
      expect.objectContaining({ fireAt: '2026-12-08T18:01:30.000Z', exerciseName: 'Supino reto', subscriptionId: expect.any(String) }),
    )
  })

  it('registrar ou pular cancela o alarme pendente', async () => {
    const { push, backend, setPermission } = setup()
    setPermission('granted')
    await push.ready(USER)
    await push.schedule(new Date(), 'Supino reto')
    const id = backend.insertAlarm.mock.calls[0][0].id
    await push.cancel()
    expect(backend.cancelAlarm).toHaveBeenCalledWith(id)
    await push.cancel()
    expect(backend.cancelAlarm).toHaveBeenCalledTimes(1)
  })

  it('pular logo depois de começar (sem esperar a nuvem) cancela o alarme que acabou de ser agendado', async () => {
    const { push, backend, setPermission } = setup()
    setPermission('granted')
    await push.ready(USER)
    void push.schedule(new Date(), new Promise<string>((r) => setTimeout(() => r('Supino reto'), 10)))
    await push.cancel()
    expect(backend.insertAlarm).toHaveBeenCalledOnce()
    expect(backend.cancelAlarm).toHaveBeenCalledWith(backend.insertAlarm.mock.calls[0][0].id)
  })

  it('um descanso novo cancela o anterior antes de agendar', async () => {
    const { push, backend, setPermission } = setup()
    setPermission('granted')
    await push.ready(USER)
    await push.schedule(new Date(), 'Supino reto')
    const first = backend.insertAlarm.mock.calls[0][0].id
    await push.schedule(new Date(), 'Supino reto')
    expect(backend.cancelAlarm).toHaveBeenCalledWith(first)
    expect(backend.insertAlarm).toHaveBeenCalledTimes(2)
  })

  it('sem permissão não faz nada', async () => {
    const { push, backend, env } = setup()
    await push.ready(USER)
    await push.schedule(new Date(), 'Supino reto')
    expect(env.subscribe).not.toHaveBeenCalled()
    expect(backend.insertAlarm).not.toHaveBeenCalled()
  })

  it('sem rede não faz nada (e não quebra o treino)', async () => {
    const { push, backend, setPermission } = setup({ online: () => false })
    setPermission('granted')
    await push.ready(USER)
    await push.schedule(new Date(), 'Supino reto')
    await push.cancel()
    expect(backend.saveSubscription).not.toHaveBeenCalled()
    expect(backend.insertAlarm).not.toHaveBeenCalled()
  })

  it('falha da nuvem é engolida: o descanso na tela continua valendo', async () => {
    const { push, backend, setPermission } = setup()
    setPermission('granted')
    backend.insertAlarm.mockRejectedValueOnce(new Error('Failed to fetch'))
    await push.ready(USER)
    await expect(push.schedule(new Date(), 'Supino reto')).resolves.toBeUndefined()
    await push.cancel()
    expect(backend.cancelAlarm).not.toHaveBeenCalled()
  })
})

describe('ajuste em Pessoal (Feature 2, US1)', () => {
  it('estado: desligado, ligado, bloqueado, precisa instalar e sem suporte', () => {
    const s = setup()
    expect(s.push.status()).toBe('off')
    s.setPermission('granted')
    expect(s.push.status()).toBe('on')
    s.setPermission('denied')
    expect(s.push.status()).toBe('blocked')
    expect(setup({ supported: () => false, needsInstall: () => true }).push.status()).toBe('install')
    expect(setup({ supported: () => false }).push.status()).toBe('unsupported')
  })

  it('liga mesmo depois de "Agora não"', async () => {
    const { push } = setup()
    push.decline()
    expect(await push.enable(USER)).toBe(true)
    expect(push.status()).toBe('on')
  })

  it('desligar cancela o agendado e para os próximos só neste aparelho; ligar volta', async () => {
    const { push, backend, setPermission } = setup()
    setPermission('granted')
    await push.ready(USER)
    await push.schedule(new Date(), 'Supino reto')
    await push.disable()
    expect(push.status()).toBe('off')
    expect(backend.cancelPending).toHaveBeenCalledWith(backend.saveSubscription.mock.calls[0][0].id)
    await push.schedule(new Date(), 'Supino reto')
    expect(backend.insertAlarm).toHaveBeenCalledTimes(1)
    await push.enable(USER)
    await push.schedule(new Date(), 'Supino reto')
    expect(backend.insertAlarm).toHaveBeenCalledTimes(2)
  })

  it('aviso de teste vai pelo caminho real, em segundos, marcado como teste', async () => {
    const { push, backend, setPermission } = setup()
    setPermission('granted')
    const before = Date.now()
    expect(await push.sendTest(USER)).toBe('sent')
    const row = backend.insertAlarm.mock.calls[0][0] as unknown as { kind: string; fireAt: string }
    expect(row.kind).toBe('test')
    expect(Date.parse(row.fireAt) - before).toBeLessThanOrEqual(5000)
  })

  it('aviso de teste: sem internet ou com falha, não promete o envio', async () => {
    const off = setup({ online: () => false })
    off.setPermission('granted')
    expect(await off.push.sendTest(USER)).toBe('offline')
    const bad = setup()
    bad.setPermission('granted')
    bad.backend.insertAlarm.mockRejectedValueOnce(new Error('x'))
    expect(await bad.push.sendTest(USER)).toBe('failed')
  })
})
