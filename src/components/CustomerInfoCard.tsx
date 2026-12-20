import { Building2, Mail, MapPin, Phone, User, Wallet } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Customer, Payer } from '../types'
import { Card } from './ui'

function Item({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden />
      <div className="min-w-0">
        <dt className="text-xs text-slate-500">{label}</dt>
        <dd className="break-words text-sm text-slate-800">{children}</dd>
      </div>
    </div>
  )
}

export function CustomerInfoCard({ customer, payer }: { customer: Customer; payer: Payer }) {
  return (
    <Card title="Покупатель и плательщик" icon={Building2}>
      <dl className="grid gap-4 sm:grid-cols-2">
        <Item icon={Building2} label="Покупатель"><span className="font-semibold">{customer.company}</span></Item>
        <Item icon={Wallet} label="Плательщик">{payer.name}</Item>
        <Item icon={User} label="Контактное лицо">{customer.name}</Item>
        <Item icon={Mail} label="Электронная почта"><a className="text-navy-700 hover:underline" href={`mailto:${customer.email}`}>{customer.email}</a></Item>
        <Item icon={Phone} label="Телефон"><a className="text-navy-700 hover:underline" href={`tel:${customer.phone.replace(/\s/g, '')}`}>{customer.phone}</a></Item>
        <Item icon={MapPin} label="Адрес доставки">{customer.address}</Item>
      </dl>
    </Card>
  )
}
