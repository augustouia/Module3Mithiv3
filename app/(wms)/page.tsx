import { AlertsPreview, RecentMovements } from '@/components/wms/dashboard/activity-panels'
import { FlowChart } from '@/components/wms/dashboard/flow-chart'
import { HeroBanner } from '@/components/wms/dashboard/hero-banner'
import { KpiGrid } from '@/components/wms/dashboard/kpi-grid'
import { RolePermissions } from '@/components/wms/dashboard/role-permissions'
import { SpaceUtilization } from '@/components/wms/dashboard/space-utilization'
import { WorkspaceCards } from '@/components/wms/dashboard/workspace-cards'
import { PageHeader } from '@/components/wms/shared'
import { getCurrentStaff } from '@/lib/db/auth.tidb'

export default async function DashboardPage() {
  const staff = await getCurrentStaff()

  if (staff?.role === 'WAREHOUSE_PERSONNEL') {
    return (
      <>
        <PageHeader
          title="Floor Dashboard"
          description={`Receiving, picking and bin capacity for ${staff.assignedWarehouse}.`}
        />
        <HeroBanner />
        <KpiGrid />
        <div className="grid gap-4 lg:grid-cols-5">
          <RecentMovements />
          <AlertsPreview />
        </div>
        <SpaceUtilization />
        <RolePermissions />
      </>
    )
  }

  return (
    <>
      <PageHeader title="Inventory Control" description="Stock accuracy, valuation and holds across all Mithi warehouses." />
      <HeroBanner />
      <KpiGrid />
      <div className="grid gap-4 lg:grid-cols-5">
        <FlowChart />
        <SpaceUtilization />
      </div>
      <div className="grid gap-4 lg:grid-cols-5">
        <RecentMovements />
        <AlertsPreview />
      </div>
      <WorkspaceCards />
      <RolePermissions />
    </>
  )
}
