import type { Product, Warehouse } from './types'
import { STOCK_STATUS_LABEL, available, stockStatus } from './format'

export async function exportInventoryReport(products: Product[], warehouses: Warehouse[], preparedBy: string) {
  const { default: ExcelJS } = await import('exceljs')
  const wb = new ExcelJS.Workbook()
  wb.creator = preparedBy
  wb.created = new Date()

  const warehouseName = (id: number) => warehouses.find((w) => w.id === id)?.name ?? ''
  const value = (p: Product) => p.physical * p.averageCost
  const header = (ws: import('exceljs').Worksheet) => {
    const row = ws.getRow(1)
    row.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F2933' } }
    ws.views = [{ state: 'frozen', ySplit: 1 }]
  }
  const peso = '"₱"#,##0.00'

  const items = wb.addWorksheet('Inventory')
  items.columns = [
    { header: 'SKU', key: 'sku', width: 16 },
    { header: 'Product', key: 'name', width: 34 },
    { header: 'Brand', key: 'brand', width: 16 },
    { header: 'Category', key: 'category', width: 18 },
    { header: 'Warehouse', key: 'warehouse', width: 24 },
    { header: 'Bin', key: 'bin', width: 14 },
    { header: 'UOM', key: 'uom', width: 8 },
    { header: 'Physical', key: 'physical', width: 11 },
    { header: 'Reserved', key: 'reserved', width: 11 },
    { header: 'Available', key: 'available', width: 11 },
    { header: 'Damaged', key: 'damaged', width: 10 },
    { header: 'Reorder point', key: 'reorderPoint', width: 14 },
    { header: 'Status', key: 'status', width: 14 },
    { header: 'ABC', key: 'abc', width: 6 },
    { header: 'Avg. cost', key: 'cost', width: 13, style: { numFmt: peso } },
    { header: 'Total value', key: 'value', width: 16, style: { numFmt: peso } },
  ]
  products.forEach((p) =>
    items.addRow({
      sku: p.sku,
      name: p.name,
      brand: p.brand,
      category: p.category,
      warehouse: warehouseName(p.warehouseId),
      bin: p.binCode,
      uom: p.uom,
      physical: p.physical,
      reserved: p.reserved,
      available: available(p),
      damaged: p.damaged,
      reorderPoint: p.reorderPoint,
      status: STOCK_STATUS_LABEL[stockStatus(p)],
      abc: p.abc,
      cost: p.averageCost,
      value: value(p),
    }),
  )
  header(items)
  items.autoFilter = { from: 'A1', to: 'P1' }
  const totalRow = items.addRow({ name: 'TOTAL', physical: products.reduce((s, p) => s + p.physical, 0), value: products.reduce((s, p) => s + value(p), 0) })
  totalRow.font = { bold: true }

  const byWh = wb.addWorksheet('By Warehouse')
  byWh.columns = [
    { header: 'Warehouse', key: 'name', width: 28 },
    { header: 'SKUs', key: 'skus', width: 8 },
    { header: 'Units', key: 'units', width: 12 },
    { header: 'Value', key: 'value', width: 18, style: { numFmt: peso } },
  ]
  warehouses.forEach((w) => {
    const list = products.filter((p) => p.warehouseId === w.id)
    byWh.addRow({ name: w.name, skus: list.length, units: list.reduce((s, p) => s + p.physical, 0), value: list.reduce((s, p) => s + value(p), 0) })
  })
  header(byWh)

  const abc = wb.addWorksheet('ABC Analysis')
  abc.columns = [
    { header: 'Class', key: 'cls', width: 8 },
    { header: 'SKUs', key: 'skus', width: 8 },
    { header: 'Value', key: 'value', width: 18, style: { numFmt: peso } },
    { header: 'Share', key: 'share', width: 10, style: { numFmt: '0.0%' } },
  ]
  const total = products.reduce((s, p) => s + value(p), 0)
  ;(['A', 'B', 'C'] as const).forEach((cls) => {
    const list = products.filter((p) => p.abc === cls)
    const v = list.reduce((s, p) => s + value(p), 0)
    abc.addRow({ cls, skus: list.length, value: v, share: total ? v / total : 0 })
  })
  header(abc)

  const buffer = await wb.xlsx.writeBuffer()
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `mithi-inventory-report-${new Date().toISOString().slice(0, 10)}.xlsx`
  a.click()
  URL.revokeObjectURL(url)
}
