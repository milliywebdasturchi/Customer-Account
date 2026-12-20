import type { Company } from '../types'

export function AppFooter({ company }: { company: Company }) {
  return (
    <footer className="mt-10 border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-slate-500 sm:px-6 md:flex-row md:justify-between">
        <p>© 2026 {company.name}. Учебный прототип: все данные вымышлены, документы не для реальных платежей.</p>
        <p>
          Поддержка (учебный адрес): <a className="text-navy-700 hover:underline" href={`mailto:${company.email}`}>{company.email}</a>
        </p>
      </div>
    </footer>
  )
}
