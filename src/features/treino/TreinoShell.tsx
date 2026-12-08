// Em volta das telas do treino: tela acesa (FR-033) e aviso do fim do descanso em qualquer tela
// do treino (FR-028: "Descanso acabou", vibração e sino conforme os ajustes) e, com o celular
// bloqueado, o push do fim do descanso (FR-028a).
import { useEffect, useRef } from 'react'
import { Outlet } from 'react-router-dom'
import { useDb } from '../../app/DbContext'
import { useLiveQuery } from '../../data/useLiveQuery'
import { playSound, vibrate } from '../../ui/sound'
import { SunriseHost } from '../../ui/Sunrise'
import { toast } from '../../ui/Toast'
import { DEFAULT_PREFS } from './queries'
import { RestAlarm } from './RestAlarm'
import { setRestEndHandler } from './workoutStore'
import { useWakeLock } from './useWakeLock'

export function TreinoShell() {
  const db = useDb()
  useWakeLock()
  const profile = useLiveQuery(() => db.profiles.get(db.userId), [db])
  const prefs = useRef(DEFAULT_PREFS)
  if (profile.status === 'ok' && profile.data && !profile.data.deletedAt) {
    const p = profile.data
    prefs.current = { restS: p.restS, restWarmS: p.restWarmS, vibration: p.vibration, sound: p.sound }
  }

  useEffect(() => {
    setRestEndHandler(() => {
      toast.show({ text: 'Descanso acabou' })
      vibrate([200, 100, 200], prefs.current.vibration)
      playSound('rest', prefs.current.sound)
    })
    return () => setRestEndHandler(null)
  }, [])

  return (
    <>
      <Outlet />
      <SunriseHost />
      <RestAlarm />
    </>
  )
}
