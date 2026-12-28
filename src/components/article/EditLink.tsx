import { Link } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { isAdminDevice } from '../../lib/admin/device'

export function EditLink({ slug, label }: { slug: string; label: string }) {
  const [visible, setVisible] = useState(false)
  useEffect(() => setVisible(isAdminDevice()), [])
  if (!visible) return null
  // Cloudflare Access のログイン画面を挟めるように、ページごと移動する
  return (
    <Link to="/admin/$slug" params={{ slug }} reloadDocument className="scribble">
      {label}
    </Link>
  )
}
