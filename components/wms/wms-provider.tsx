'use client'

import { createContext, useCallback, useContext, useMemo, useState, useTransition } from 'react'
import {
  recordMovementAction,
  setAlertStatusAction,
  settleReservationAction,
  type RecordMovementInput,
} from '@/app/actions/wms.tidb'
import type { WmsSnapshot } from '@/lib/db/tidb-queries'
import type { LowStockAlert, MovementType, Product, Reservation, StorageBin, Warehouse, Movement } from '@/lib/wms/types'
import { can as roleCan, type Permission, type StaffUser } from '@/lib/wms/permissions'

export type { RecordMovementInput }

interface WmsContextValue {
  user: StaffUser
  can: (permission: Permission) => boolean
  movementPreset: MovementType | null
  openMovementDialog: (preset?: MovementType) => void
  warehouses: Warehouse[]
  bins: StorageBin[]
  products: Product[]
  movements: Movement[]
  reservations: Reservation[]
  alerts: LowStockAlert[]
  isSaving: boolean
  actionError: string | null
  movementDialogOpen: boolean
  setMovementDialogOpen: (open: boolean) => void
  recordMovement: (input: RecordMovementInput) => Promise<string | null>
  commitReservation: (id: number) => void
  releaseReservation: (id: number) => void
  setAlertStatus: (id: number, status: LowStockAlert['status']) => void
  productById: (id: number) => Product | undefined
  warehouseById: (id: number) => Warehouse | undefined
}

const WmsContext = createContext<WmsContextValue | null>(null)

export function WmsProvider({
  user,
  initialData,
  children,
}: {
  user: StaffUser
  initialData: WmsSnapshot
  children: React.ReactNode
}) {
  const [data, setData] = useState(initialData)
  const [actionError, setActionError] = useState<string | null>(null)
  const [isSaving, startTransition] = useTransition()
  const [movementDialogOpen, setMovementDialogOpen] = useState(false)
  const [movementPreset, setMovementPreset] = useState<MovementType | null>(null)

  const can = useCallback((permission: Permission) => roleCan(user.role, permission), [user.role])
  const openMovementDialog = useCallback(
    (preset?: MovementType) => {
      if (!roleCan(user.role, 'movement:record')) return
      setMovementPreset(preset ?? null)
      setMovementDialogOpen(true)
    },
    [user.role],
  )

  const productById = useCallback((id: number) => data.products.find((p) => p.id === id), [data.products])
  const warehouseById = useCallback((id: number) => data.warehouses.find((w) => w.id === id), [data.warehouses])

  const apply = useCallback((result: Awaited<ReturnType<typeof recordMovementAction>>) => {
    if ('error' in result) {
      setActionError(result.error)
      return result.error
    }
    setActionError(null)
    setData(result.snapshot)
    return null
  }, [])

  const recordMovement = useCallback(
    async (input: RecordMovementInput) => apply(await recordMovementAction(input)),
    [apply],
  )

  const settle = useCallback(
    (id: number, outcome: 'COMMITTED' | 'RELEASED') =>
      startTransition(async () => {
        apply(await settleReservationAction(id, outcome))
      }),
    [apply],
  )

  const setAlertStatus = useCallback(
    (id: number, status: LowStockAlert['status']) =>
      startTransition(async () => {
        apply(await setAlertStatusAction(id, status))
      }),
    [apply],
  )

  const value = useMemo<WmsContextValue>(
    () => ({
      user,
      can,
      movementPreset,
      openMovementDialog,
      ...data,
      isSaving,
      actionError,
      movementDialogOpen,
      setMovementDialogOpen,
      recordMovement,
      commitReservation: (id) => settle(id, 'COMMITTED'),
      releaseReservation: (id) => settle(id, 'RELEASED'),
      setAlertStatus,
      productById,
      warehouseById,
    }),
    [user, can, movementPreset, openMovementDialog, data, isSaving, actionError, movementDialogOpen, recordMovement, settle, setAlertStatus, productById, warehouseById],
  )

  return <WmsContext.Provider value={value}>{children}</WmsContext.Provider>
}

export function useWms() {
  const ctx = useContext(WmsContext)
  if (!ctx) throw new Error('useWms must be used within WmsProvider')
  return ctx
}
