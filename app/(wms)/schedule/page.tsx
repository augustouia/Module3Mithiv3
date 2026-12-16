import type { Metadata } from 'next'
import { SchedulePage } from '@/components/wms/schedule/schedule-page'
import { getCurrentStaff } from '@/lib/db/auth.tidb'
import { loadTidbSnapshot } from '@/lib/db/tidb-queries'
import { SCHEDULE_NOW } from '@/lib/wms/schedule'
import { dbScheduleToUi } from '@/lib/wms/schedule-adapter'

export const metadata: Metadata = {
  title: 'Inventory Schedule · Mithi Warehouse',
}

export default async function SchedulePageRoute() {
  const staff = await getCurrentStaff()
  if (!staff) return null // Layout handles redirect

  const snapshot = await loadTidbSnapshot(staff)

  // Convert DB data to UI schedule format
  const tasks = dbScheduleToUi(snapshot, staff, SCHEDULE_NOW)

  const warehouse = snapshot.warehouses.find((w) => w.id === staff.warehouseId)
  const hubName = warehouse?.name ?? 'All Warehouses'

  return (
    <SchedulePage
      initialTasks={tasks}
      hubName={hubName}
      userFirstName={staff.name.split(' ')[0]}
    />
  )
}