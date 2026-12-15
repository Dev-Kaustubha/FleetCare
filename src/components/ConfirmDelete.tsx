import { useState } from 'react'
import Modal from './Modal'
import { Notice } from './AuthShell'
import { useI18n } from '../i18n'

// Asks "are you sure?" before anything is deleted. onConfirm returns true when it worked.
export default function ConfirmDelete({
  title, body, name, onConfirm, onClose, onDone,
}: { title: string; body: string; name?: string; onConfirm: () => Promise<boolean>; onClose: () => void; onDone: () => void }) {
  const { t } = useI18n()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  async function go() {
    setBusy(true)
    setFailed(false)
    const ok = await onConfirm()
    setBusy(false)
    if (ok) onDone()
    else setFailed(true)
  }

  return (
    <Modal title={title} onClose={busy ? () => {} : onClose}>
      {failed && <Notice kind="error">{t('deleteFailed')}</Notice>}
      {name && <p className="mono mb-2 text-base text-navy">{name}</p>}
      <p className="mb-5 text-sm text-muted">{body}</p>
      <div className="flex justify-end gap-2">
        <button className="btn-ghost" onClick={onClose} disabled={busy}>{t('cancel')}</button>
        <button className="btn !bg-bad hover:!bg-[#b91c1c]" onClick={go} disabled={busy}>{busy ? t('deleting') : t('delete')}</button>
      </div>
    </Modal>
  )
}
