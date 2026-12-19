import { Award, CheckCircle2, Flame, X } from 'lucide-react';
import { useApp } from '@app/ServicesContext';
import { useI18n } from '@ui/i18n';
import { getPlatformCopy } from '@ui/i18n/platform-copy';

export function NotificationCenter() {
  const { notifications, dismissNotification, setRoute } = useApp();
  const { language } = useI18n();
  const copy = getPlatformCopy(language);

  if (!notifications || notifications.length === 0) return null;

  return (
    <div className="notification-stack" role="status" aria-live="polite">
      {notifications.map((item) => {
        const icon =
          item.type === 'goalCompleted' ? (
            <CheckCircle2 size={20} style={{ color: 'var(--status-success)', flexShrink: 0 }} />
          ) : item.type === 'streakRecord' ? (
            <Award size={20} style={{ color: 'var(--accent-primary)', flexShrink: 0 }} />
          ) : (
            <Flame size={20} style={{ color: 'var(--accent-flame)', flexShrink: 0 }} />
          );
        return (
          <div key={item.id} className="notification-glass-card">
            <div className="notification-glass-body">
              {icon}
              <div>
                <div className="notification-glass-title">{item.title}</div>
                <div className="notification-glass-sub">{item.body}</div>
              </div>
            </div>
            <div className="row" style={{ gap: 6, flexShrink: 0 }}>
              {item.actionRoute && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    dismissNotification(item.id);
                    setRoute(item.actionRoute!);
                  }}
                >
                  {copy.confirm.confirmLabel === 'Confirm' ? 'Open' : language === 'uk' ? 'Відкрити' : 'Открыть'}
                </button>
              )}
              <button
                type="button"
                className="icon-btn"
                aria-label={copy.confirm.cancelLabel}
                onClick={() => dismissNotification(item.id)}
              >
                <X size={16} />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
