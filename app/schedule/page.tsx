import type { Metadata } from 'next'
import { SchedulePage } from '@/components/wms/schedule/schedule-page'
import { SEED_TASKS } from '@/lib/wms/schedule'

export const metadata: Metadata = {
  title: 'Inventory Schedule · Mithi Warehouse',
}

export default function Page() {
  return <SchedulePage initialTasks={SEED_TASKS} hubName="Zambales Main Hub" userFirstName="Maricel" />
}
