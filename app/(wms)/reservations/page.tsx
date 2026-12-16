import type { Metadata } from 'next'
import { ReservationTable } from '@/components/wms/reservations/reservation-table'

export const metadata: Metadata = { title: 'Reservations — Mithi WMS' }

export default function ReservationsPage() {
  return <ReservationTable />
}
