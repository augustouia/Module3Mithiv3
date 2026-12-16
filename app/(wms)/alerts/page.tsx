import type { Metadata } from 'next'
import { AlertBoard } from '@/components/wms/alerts/alert-board'

export const metadata: Metadata = { title: 'Low Stock Alerts — Mithi WMS' }

export default function AlertsPage() {
  return <AlertBoard />
}
