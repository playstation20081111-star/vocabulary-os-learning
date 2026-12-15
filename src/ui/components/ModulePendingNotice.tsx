import { Layers } from 'lucide-react';
import { useI18n } from '@ui/i18n';

interface ModulePendingNoticeProps {
  missingModules: string[];
}

export function ModulePendingNotice({ missingModules }: ModulePendingNoticeProps) {
  const { dict } = useI18n();
  if (missingModules.length === 0) return null;

  return (
    <div className="notice-banner warning" role="status">
      <Layers size={20} style={{ flexShrink: 0, marginTop: 2 }} />
      <div className="stack" style={{ gap: 4 }}>
        <strong>{dict.common.modulePendingTitle}</strong>
        <span style={{ fontSize: '0.88rem' }}>{dict.common.modulePendingBody}</span>
        <span className="muted" style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>
          {missingModules.join(' · ')}
        </span>
      </div>
    </div>
  );
}
