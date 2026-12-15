import { supabase } from './supabase'

const FK_VIOLATION = '23503'

async function removeFiles(paths: (string | null | undefined)[]) {
  const list = paths.filter((p): p is string => !!p)
  if (list.length) await supabase.storage.from('fleet-files').remove(list) // best effort
}

// Deletes one document together with its earlier renewals, reminders and files.
export async function deleteDocument(docId: string): Promise<boolean> {
  // This document, then the older versions it was renewed from.
  const chain: { id: string; file_path: string | null }[] = []
  const seen = new Set<string>()
  let cur: string | null = docId
  while (cur && !seen.has(cur)) {
    seen.add(cur)
    const res = await supabase.from('documents').select('id, renewed_from, file_path').eq('id', cur).maybeSingle()
    if (res.error) return false
    const row = res.data as { id: string; renewed_from: string | null; file_path: string | null } | null
    if (!row) break
    chain.push({ id: row.id, file_path: row.file_path })
    cur = row.renewed_from
  }
  if (!chain.length) return false

  // Newest first, so a document is never deleted while a newer one still points to it.
  for (const d of chain) {
    let r = await supabase.from('documents').delete().eq('id', d.id).select('id')
    if (r.error?.code === FK_VIOLATION) {
      await supabase.from('document_reminders').delete().eq('document_id', d.id)
      r = await supabase.from('documents').delete().eq('id', d.id).select('id')
    }
    if (r.error || !r.data || r.data.length === 0) return false
  }
  await removeFiles(chain.map((d) => d.file_path))
  return true
}

// Deletes a vehicle with all its documents, maintenance records, reminders and files.
export async function deleteVehicle(vehicleId: string): Promise<boolean> {
  const [docs, recs, veh] = await Promise.all([
    supabase.from('documents').select('id, file_path').eq('vehicle_id', vehicleId),
    supabase.from('maintenance_records').select('id, receipt_path').eq('vehicle_id', vehicleId),
    supabase.from('vehicles').select('photo_path').eq('id', vehicleId).maybeSingle(),
  ])
  if (docs.error || recs.error || veh.error) return false
  const files = [
    ...((docs.data as { file_path: string | null }[]) ?? []).map((d) => d.file_path),
    ...((recs.data as { receipt_path: string | null }[]) ?? []).map((r) => r.receipt_path),
    (veh.data as { photo_path: string | null } | null)?.photo_path,
  ]

  // First try the vehicle alone: if the database removes its records by itself, we are done.
  // If it refuses (records are still linked), clear them and try again.
  let r = await supabase.from('vehicles').delete().eq('id', vehicleId).select('id')
  if (r.error?.code === FK_VIOLATION) {
    const docIds = ((docs.data as { id: string }[]) ?? []).map((d) => d.id)
    if (docIds.length) await supabase.from('document_reminders').delete().in('document_id', docIds)
    await supabase.from('documents').update({ renewed_from: null }).eq('vehicle_id', vehicleId)
    const steps = [
      supabase.from('documents').delete().eq('vehicle_id', vehicleId),
      supabase.from('maintenance_reminder_rules').delete().eq('vehicle_id', vehicleId),
      supabase.from('maintenance_records').delete().eq('vehicle_id', vehicleId),
    ]
    for (const s of steps) if ((await s).error) return false
    r = await supabase.from('vehicles').delete().eq('id', vehicleId).select('id')
  }
  if (r.error || !r.data || r.data.length === 0) return false
  await removeFiles(files)
  return true
}

// Deletes one maintenance entry and its receipt. The vehicle odometer is left as it is.
export async function deleteMaintenanceRecord(recordId: string): Promise<boolean> {
  const row = await supabase.from('maintenance_records').select('receipt_path').eq('id', recordId).maybeSingle()
  if (row.error) return false
  const r = await supabase.from('maintenance_records').delete().eq('id', recordId).select('id')
  if (r.error || !r.data || r.data.length === 0) return false
  await removeFiles([(row.data as { receipt_path: string | null } | null)?.receipt_path])
  return true
}
