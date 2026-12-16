import type { Metadata } from 'next'
import { WarehouseMap } from '@/components/wms/warehouse/warehouse-map'

export const metadata: Metadata = { title: 'Warehouse Map — Mithi WMS' }

export default function WarehousesPage() {
  return <WarehouseMap />
}
