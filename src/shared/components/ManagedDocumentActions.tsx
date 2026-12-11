import { useState } from 'react';
import { Download, ExternalLink } from 'lucide-react';
import { managedMedia } from '../services/managedMedia';
import { getApiErrorMessage } from '../services/apiClient';
import { useToastStore } from './ToastNotification';

const linkClass = 'text-xs font-medium text-brand-primary hover:underline inline-flex items-center gap-1 disabled:opacity-60';

export function ManagedDocumentActions({ fileId, legacyUrl, label = 'Open' }: {
  fileId?: string | null; legacyUrl?: string | null; label?: string;
}) {
  const [opening, setOpening] = useState(false);
  const toast = useToastStore((state) => state.showToast);

  async function access(mode: 'preview' | 'download') {
    const tab = window.open('', '_blank');
    if (!tab) {
      toast('Allow pop-ups to open this file.', 'error');
      return;
    }
    tab.opener = null;
    try {
      setOpening(true);
      tab.location.replace(await managedMedia.accessDocument(fileId!, mode));
    } catch (error) {
      tab.close();
      toast(getApiErrorMessage(error, 'Could not open the document'), 'error');
    } finally {
      setOpening(false);
    }
  }

  if (!fileId) return legacyUrl ? (
    <a href={legacyUrl} target="_blank" rel="noreferrer" className={linkClass}>
      {label} <ExternalLink className="h-3 w-3" />
    </a>
  ) : null;

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button className={linkClass} type="button" disabled={opening} onClick={() => void access('preview')}>
        {label} <ExternalLink className="h-3 w-3" />
      </button>
      <button className={linkClass} type="button" disabled={opening} onClick={() => void access('download')}>
        Download <Download className="h-3 w-3" />
      </button>
    </span>
  );
}
