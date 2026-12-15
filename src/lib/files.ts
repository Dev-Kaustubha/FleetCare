import { supabase } from './supabase'

export const MAX_FILE_MB = 10

// Only these file types may be stored. The type is decided from the extension, not from what the browser claims.
const ALLOWED: Record<string, string> = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  heic: 'image/heic',
}

// Files go to the private "fleet-files" bucket. The path must start with the org id.
export async function uploadFleetFile(orgId: string, folder: string, file: File): Promise<string> {
  const ext = (file.name.split('.').pop() ?? 'bin').toLowerCase().replace(/[^a-z0-9]/g, '') || 'bin'
  const mime = ALLOWED[ext]
  if (!mime) throw new Error('File type not allowed')
  const path = `${orgId}/${folder}/${crypto.randomUUID()}.${ext}`
  const { error } = await supabase.storage.from('fleet-files').upload(path, file, { contentType: mime })
  if (error) throw error
  return path
}

// Opens a private file through a short-lived signed link.
export async function openFleetFile(path: string): Promise<boolean> {
  const w = window.open('', '_blank') // opened first so Safari does not block the popup
  const { data, error } = await supabase.storage.from('fleet-files').createSignedUrl(path, 300)
  if (error || !data) {
    w?.close()
    return false
  }
  if (w) {
    w.opener = null // the opened file must not be able to reach back into this app
    w.location.href = data.signedUrl
  }
  else window.location.href = data.signedUrl
  return true
}
