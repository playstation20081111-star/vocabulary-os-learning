import { useEffect, useState } from 'react';
import { Check, Download, Sparkles } from 'lucide-react';
import { STARTER_PACKS, type StarterPackId } from '@core/starter-packs';
import { installStarterPacks } from '@app/starter-seeder';
import { useApp } from '@app/ServicesContext';
import { useI18n } from '@ui/i18n';

interface StarterPacksCardProps {
  compact?: boolean;
  onInstalled?: () => void;
}

const copy = {
  ru: {
    title: 'Готовые встроенные наборы',
    subtitle: 'Добавляйте в 1 клик — импорт файлов нужен только как дополнение.',
    installAll: 'Добавить все наборы',
    add: 'Добавить',
    added: 'Добавлено',
    words: 'слов',
    busy: 'Добавляем...',
  },
  uk: {
    title: 'Готові вбудовані набори',
    subtitle: 'Додавайте в 1 клік — імпорт файлів потрібен лише як доповнення.',
    installAll: 'Додати всі набори',
    add: 'Додати',
    added: 'Додано',
    words: 'слів',
    busy: 'Додаємо...',
  },
  en: {
    title: 'Built-in starter packs',
    subtitle: 'Install in one tap — file import is only needed as an extra.',
    installAll: 'Add all packs',
    add: 'Add',
    added: 'Added',
    words: 'words',
    busy: 'Adding...',
  },
} as const;

export function StarterPacksCard({ compact = false, onInstalled }: StarterPacksCardProps) {
  const { services, storageReady, dataVersion, refreshData } = useApp();
  const { language } = useI18n();
  const t = copy[language];

  const [installedIds, setInstalledIds] = useState<Set<string>>(new Set());
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!storageReady || !services.storage) return;
    let active = true;
    void services.storage.listDecks().then((decks) => {
      if (!active) return;
      setInstalledIds(new Set(decks.map((d) => d.id)));
    });
    return () => {
      active = false;
    };
  }, [storageReady, services.storage, dataVersion]);

  const missingIds = STARTER_PACKS.filter((p) => !installedIds.has(p.id)).map((p) => p.id);

  async function handleInstall(ids: StarterPackId[], key: string) {
    if (!services.storage || ids.length === 0) return;
    setBusyId(key);
    try {
      await installStarterPacks(services.storage, ids, language);
      setInstalledIds((prev) => {
        const next = new Set(prev);
        for (const id of ids) next.add(id);
        return next;
      });
      refreshData();
      onInstalled?.();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="stack" style={{ gap: 10 }}>
      <div className="row-between" style={{ flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h2 className="lg-section-label" style={{ marginBottom: 2 }}>
            {t.title}
          </h2>
          {!compact && <p className="meta-inline">{t.subtitle}</p>}
        </div>
        {missingIds.length > 0 && (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={busyId !== null}
            onClick={() => void handleInstall(missingIds, 'all')}
          >
            <Sparkles size={14} />
            <span>{busyId === 'all' ? t.busy : t.installAll}</span>
          </button>
        )}
      </div>

      <div className="lg-inset-group">
        {STARTER_PACKS.map((pack) => {
          const installed = installedIds.has(pack.id);
          return (
            <div className="lg-inset-row" key={pack.id} style={{ flexWrap: 'wrap', gap: 10 }}>
              <div className="lg-row-lead" style={{ flex: '1 1 220px' }}>
                <span className={`lg-icon-badge lg-icon-sm ${pack.tone}`} style={{ fontWeight: 700, fontSize: '0.72rem' }}>
                  {pack.level}
                </span>
                <div className="lg-row-text">
                  <span className="lg-row-title">{pack.title[language]}</span>
                  <span className="lg-row-sub">
                    {pack.count} {t.words}
                    {!compact ? ` · ${pack.description[language]}` : ''}
                  </span>
                </div>
              </div>
              {installed ? (
                <span className="status-pill success">
                  <Check size={14} />
                  <span>{t.added}</span>
                </span>
              ) : (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={busyId !== null}
                  onClick={() => void handleInstall([pack.id], pack.id)}
                >
                  <Download size={14} />
                  <span>{busyId === pack.id ? t.busy : t.add}</span>
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
