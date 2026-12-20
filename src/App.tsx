import { useCallback, useState } from 'react'
import { AlertTriangle, RotateCcw } from 'lucide-react'
import { scenarios } from './domain/order'
import { useOrder } from './hooks/useOrder'
import { AppFooter } from './components/AppFooter'
import { AppHeader } from './components/AppHeader'
import { CustomerInfoCard } from './components/CustomerInfoCard'
import { HelpDialog } from './components/HelpDialog'
import { InvoiceCard } from './components/InvoiceCard'
import { NextActionCard } from './components/NextActionCard'
import { OrderTotalCard } from './components/OrderTotalCard'
import { PaymentStatusCard } from './components/PaymentStatusCard'
import { ProductsTable } from './components/ProductsTable'
import { RequestSummary } from './components/RequestSummary'
import { RequestTimeline } from './components/RequestTimeline'
import { ScenarioSwitcher } from './components/ScenarioSwitcher'
import { Button } from './components/ui'

const DEMO_MODE = import.meta.env.VITE_DEMO_MODE !== 'false'

export default function App() {
  const order = useOrder()
  const [helpOpen, setHelpOpen] = useState(false)
  const closeHelp = useCallback(() => setHelpOpen(false), [])
  const { view } = order

  if (!view) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6">
        <div role="alert" className="max-w-md rounded-2xl border border-red-200 bg-white p-6 text-center shadow-card">
          <AlertTriangle className="mx-auto h-8 w-8 text-red-500" aria-hidden />
          <h1 className="mt-3 text-lg font-semibold text-navy-900">Не удалось загрузить данные заявки</h1>
          <p className="mt-1 text-sm text-slate-600">{order.error}</p>
          <Button className="mt-4" icon={RotateCcw} onClick={order.retry}>Повторить</Button>
        </div>
      </main>
    )
  }

  return (
    <div className="min-h-screen">
      <AppHeader company={view.company} customer={view.customer} requestNumber={view.request.number} onHelp={() => setHelpOpen(true)} />
      {DEMO_MODE && (
        <ScenarioSwitcher
          scenarios={scenarios}
          activeId={order.scenarioId}
          onSelect={order.selectScenario}
          paymentStatus={view.payment.status}
          canChangePayment={view.totals.isFinal && view.scenario.invoiceAvailable}
          onPaymentChange={order.setPaymentOverride}
        />
      )}

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        <h1 className="sr-only">Заявка {view.request.number}</h1>
        <NextActionCard action={view.nextAction} />

        <div className="flex flex-col gap-6 lg:grid lg:grid-cols-3 lg:items-start">
          {/* На мобильных сначала цена, оплата и счёт — самое важное. */}
          <div className="order-1 flex flex-col gap-6 lg:order-2">
            <OrderTotalCard totals={view.totals} />
            <PaymentStatusCard payment={view.payment} />
            <InvoiceCard view={view} />
          </div>
          <div className="order-2 flex flex-col gap-6 lg:order-1 lg:col-span-2">
            <RequestSummary view={view} />
            <CustomerInfoCard customer={view.customer} payer={view.payer} />
            <RequestTimeline steps={view.timeline} />
          </div>
        </div>

        <div className="order-3">
          <ProductsTable products={view.products} totals={view.totals} />
        </div>
      </main>

      <AppFooter company={view.company} />
      {helpOpen && <HelpDialog company={view.company} requestNumber={view.request.number} onClose={closeHelp} />}
    </div>
  )
}
