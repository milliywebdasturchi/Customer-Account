import { useCallback, useMemo, useState } from 'react'
import { buildOrderView, scenarios } from '../domain/order'
import type { OrderView, PaymentStatus } from '../types'

const PARAM = 'scenario'

/** Сценарий хранится в URL (?scenario=3), чтобы на конкретное состояние можно было дать ссылку. */
function readInitialScenario(): string {
  const n = new URLSearchParams(window.location.search).get(PARAM)
  const id = n ? `scenario-${n}` : ''
  return scenarios.some((s) => s.id === id) ? id : scenarios[0].id
}

function writeScenario(id: string) {
  const url = new URL(window.location.href)
  url.searchParams.set(PARAM, id.replace('scenario-', ''))
  window.history.replaceState(null, '', url)
}

export interface UseOrder {
  view: OrderView | null
  error: string | null
  scenarioId: string
  paymentOverride: PaymentStatus | null
  selectScenario: (id: string) => void
  setPaymentOverride: (status: PaymentStatus | null) => void
  retry: () => void
}

export function useOrder(): UseOrder {
  const [scenarioId, setScenarioId] = useState(readInitialScenario)
  const [paymentOverride, setOverride] = useState<PaymentStatus | null>(null)
  const [attempt, setAttempt] = useState(0)

  const { view, error } = useMemo(() => {
    void attempt
    try {
      return { view: buildOrderView(scenarioId, paymentOverride), error: null }
    } catch (e) {
      return { view: null, error: e instanceof Error ? e.message : 'Неизвестная ошибка данных' }
    }
  }, [scenarioId, paymentOverride, attempt])

  const selectScenario = useCallback((id: string) => {
    setScenarioId(id)
    setOverride(null) // у каждого сценария — собственный статус оплаты
    writeScenario(id)
  }, [])

  return {
    view, error, scenarioId, paymentOverride, selectScenario,
    setPaymentOverride: setOverride,
    retry: () => { setScenarioId(scenarios[0].id); setOverride(null); setAttempt((a) => a + 1) },
  }
}
