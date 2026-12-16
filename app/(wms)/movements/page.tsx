import type { Metadata } from 'next'
import { MovementLedger } from '@/components/wms/movements/movement-ledger'

export const metadata: Metadata = { title: 'Stock Movements — Mithi WMS' }

export default function MovementsPage() {
  return <MovementLedger />
}
