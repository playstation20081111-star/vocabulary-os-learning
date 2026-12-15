import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Plus, Search, Volume2, X } from 'lucide-react';
import type {
  CefrLevel,
  Deck,
  EntryKind,
  NmtTopic,
  PartOfSpeech,
  SrsStatus,
  VocabEntry,
} from '@contracts/models';
import { useApp } from '@app/ServicesContext';
import { speakEnglish } from '@app/speech';
import { useI18n } from '@ui/i18n';
import { EmptyState } from '@ui/components/EmptyState';
import { ModulePendingNotice } from '@ui/components/ModulePendingNotice';

const KINDS: EntryKind[] = ['word', 'phrasal_verb', 'idiom', 'sentence', 'collocation'];
const STATUSES: SrsStatus[] = ['new', 'learning', 'review', 'mastered'];
const PARTS_OF_SPEECH: PartOfSpeech[] = [
  'noun',
  'verb',
  'adjective',
  'adverb',
  'preposition',
  'conjunction',
  'pronoun',
  'phrase',
  'other',
];
const CEFR_LEVELS: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const NMT_TOPICS: NmtTopic[] = [
  'general',
  'education',
  'technology',
  'environment',
  'health',
  'society',
  'culture_media',
  'work_career',
  'travel_world',
  'daily_life',
  'grammar_use_of_english',
  'phrasal_idioms',
];

export function LibraryScreen() {
  const { setRoute, services, settings } = useApp();
  const { dict } = useI18n();

  const [decks, setDecks] = useState<Deck[]>([]);
  const [entries, setEntries] = useState<VocabEntry[]>([]);
  const [search, setSearch] = useState('');
  const [deckFilter, setDeckFilter] = useState<string>('all');
  const [kindFilter, setKindFilter] = useState<EntryKind | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<SrsStatus | 'all'>('all');
  const [onlyDue, setOnlyDue] = useState(false);

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [formEnglish, setFormEnglish] = useState('');
  const [formRu, setFormRu] = useState('');
  const [formUk, setFormUk] = useState('');
  const [formIpaUk, setFormIpaUk] = useState('');
  const [formIpaUs, setFormIpaUs] = useState('');
  const [formKind, setFormKind] = useState<EntryKind>('word');
  const [formPos, setFormPos] = useState<PartOfSpeech>('noun');
  const [formCefr, setFormCefr] = useState<CefrLevel>('B1');
  const [formNmtTopic, setFormNmtTopic] = useState<NmtTopic>('general');
  const [formExample, setFormExample] = useState('');
  const [formTags, setFormTags] = useState('');
  const [formNotes, setFormNotes] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      if (!services.storage) {
        setDecks([]);
        setEntries([]);
        return;
      }
      const [loadedDecks, loadedEntries] = await Promise.all([
        services.storage.listDecks(),
        services.storage.listEntries({
          deckId: deckFilter === 'all' ? undefined : deckFilter,
          kind: kindFilter,
          srsStatus: statusFilter,
          onlyDue,
          search: search.trim() || undefined,
          nowIso: new Date().toISOString(),
          limit: 200,
        }),
      ]);
      if (!active) return;
      setDecks(loadedDecks);
      setEntries(loadedEntries);
    }
    void load();
    return () => {
      active = false;
    };
  }, [services.storage, deckFilter, kindFilter, statusFilter, onlyDue, search]);

  const missingModules = useMemo(() => {
    const missing: string[] = [];
    if (!services.availability.storage) missing.push('src/storage');
    return missing;
  }, [services.availability.storage]);

  const handleSaveEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!services.storage || !services.core) return;
    const english = formEnglish.trim();
    if (!english) return;

    const nowIso = new Date().toISOString();
    const splitList = (val: string) =>
      val
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);

    const entry: VocabEntry = {
      id: crypto.randomUUID(),
      deckId: deckFilter !== 'all' ? deckFilter : decks[0]?.id ?? 'default',
      kind: formKind,
      english,
      englishNormalized: services.core.filter.normalizeEnglish(english),
      translations: {
        ru: splitList(formRu),
        uk: splitList(formUk),
      },
      ipa: {
        uk: formIpaUk.trim() || undefined,
        us: formIpaUs.trim() || undefined,
      },
      partOfSpeech: formPos,
      cefr: formCefr,
      nmtTopic: formNmtTopic,
      examples: formExample.trim()
        ? [{ id: crypto.randomUUID(), english: formExample.trim() }]
        : [],
      synonyms: [],
      antonyms: [],
      collocations: [],
      notes: formNotes.trim() || undefined,
      tags: splitList(formTags),
      srs: services.core.srs.createInitialState(nowIso),
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    await services.storage.saveEntry(entry);
    setEntries((prev) => [entry, ...prev]);
    setIsAddOpen(false);
    setFormEnglish('');
    setFormRu('');
    setFormUk('');
    setFormIpaUk('');
    setFormIpaUs('');
    setFormExample('');
    setFormTags('');
    setFormNotes('');
  };

  return (
    <div className="stack" style={{ gap: '20px' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">{dict.library.title}</h1>
          <p className="page-subtitle">{dict.library.subtitle}</p>
        </div>
        <div className="row">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setIsAddOpen(true)}
          >
            <Plus size={17} />
            <span>{dict.library.addEntryButton}</span>
          </button>
        </div>
      </div>

      <ModulePendingNotice missingModules={missingModules} />

      <section className="card stack">
        <div className="row" style={{ gap: '10px' }}>
          <div style={{ flex: '1 1 240px', position: 'relative' }}>
            <Search
              size={16}
              style={{
                position: 'absolute',
                left: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
            <input
              type="search"
              className="input"
              style={{ paddingLeft: 36 }}
              placeholder={dict.library.searchPlaceholder}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="select"
            style={{ flex: '0 1 180px' }}
            value={deckFilter}
            onChange={(e) => setDeckFilter(e.target.value)}
          >
            <option value="all">{dict.library.filterAllDecks}</option>
            {decks.map((d) => (
              <option key={d.id} value={d.id}>
                {d.title}
              </option>
            ))}
          </select>

          <select
            className="select"
            style={{ flex: '0 1 170px' }}
            value={kindFilter}
            onChange={(e) => setKindFilter(e.target.value as EntryKind | 'all')}
          >
            <option value="all">{dict.library.filterAllKinds}</option>
            {KINDS.map((k) => (
              <option key={k} value={k}>
                {dict.library.kinds[k]}
              </option>
            ))}
          </select>

          <select
            className="select"
            style={{ flex: '0 1 170px' }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as SrsStatus | 'all')}
          >
            <option value="all">{dict.library.filterAllStatuses}</option>
            {STATUSES.map((st) => (
              <option key={st} value={st}>
                {dict.library.statuses[st]}
              </option>
            ))}
          </select>

          <button
            type="button"
            className={`btn btn-sm ${onlyDue ? 'btn-primary' : ''}`}
            onClick={() => setOnlyDue((v) => !v)}
          >
            {dict.library.filterOnlyDue}
          </button>
        </div>
      </section>

      {entries.length === 0 ? (
        <EmptyState
          icon={<BookOpen size={24} />}
          title={dict.library.emptyTitle}
          description={dict.library.emptyDescription}
          actions={
            <>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setRoute('import-export')}
              >
                {dict.common.goToImport}
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => setIsAddOpen(true)}
              >
                {dict.library.addEntryButton}
              </button>
            </>
          }
        />
      ) : (
        <div className="stack">
          {entries.map((entry) => (
            <article key={entry.id} className="card">
              <div className="row-between">
                <div className="stack" style={{ gap: 4 }}>
                  <div className="row">
                    <strong style={{ fontSize: '1.08rem' }}>{entry.english}</strong>
                    {settings.showIpa && (entry.ipa.uk || entry.ipa.us || entry.ipa.general) ? (
                      <span className="muted" style={{ fontFamily: 'var(--font-mono)' }}>
                        /{entry.ipa.uk || entry.ipa.us || entry.ipa.general}/
                      </span>
                    ) : null}
                    <span className="status-pill info">{dict.library.kinds[entry.kind]}</span>
                    <span className="status-pill">{dict.library.statuses[entry.srs.status]}</span>
                  </div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                    {entry.translations.ru.length > 0 ? `RU: ${entry.translations.ru.join(', ')}` : null}
                    {entry.translations.ru.length > 0 && entry.translations.uk.length > 0 ? ' · ' : null}
                    {entry.translations.uk.length > 0 ? `UK: ${entry.translations.uk.join(', ')}` : null}
                  </div>
                </div>

                <div className="row">
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => void speakEnglish(entry.english, 'uk', entry.audio?.ukUrl)}
                  >
                    <Volume2 size={15} />
                    <span>UK</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => void speakEnglish(entry.english, 'us', entry.audio?.usUrl)}
                  >
                    <Volume2 size={15} />
                    <span>US</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {isAddOpen ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <form className="modal-card" onSubmit={(e) => void handleSaveEntry(e)}>
            <div className="modal-header">
              <h2>{dict.library.formTitleAdd}</h2>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setIsAddOpen(false)}
                aria-label={dict.common.close}
              >
                <X size={18} />
              </button>
            </div>

            {!services.availability.storage ? (
              <div className="notice-banner warning">{dict.library.saveBlockedNotice}</div>
            ) : null}

            <div className="field-group">
              <label className="field-label">{dict.library.formEnglish}</label>
              <input
                className="input"
                required
                value={formEnglish}
                onChange={(e) => setFormEnglish(e.target.value)}
                placeholder="e.g. carry out / resilient"
              />
            </div>

            <div className="grid-2">
              <div className="field-group">
                <label className="field-label">{dict.library.formTranslationRu}</label>
                <input
                  className="input"
                  value={formRu}
                  onChange={(e) => setFormRu(e.target.value)}
                />
              </div>
              <div className="field-group">
                <label className="field-label">{dict.library.formTranslationUk}</label>
                <input
                  className="input"
                  value={formUk}
                  onChange={(e) => setFormUk(e.target.value)}
                />
              </div>
            </div>

            <div className="grid-2">
              <div className="field-group">
                <label className="field-label">{dict.library.formIpaUk}</label>
                <input
                  className="input"
                  value={formIpaUk}
                  onChange={(e) => setFormIpaUk(e.target.value)}
                  placeholder="/rɪˈzɪl.i.ənt/"
                />
              </div>
              <div className="field-group">
                <label className="field-label">{dict.library.formIpaUs}</label>
                <input
                  className="input"
                  value={formIpaUs}
                  onChange={(e) => setFormIpaUs(e.target.value)}
                  placeholder="/rɪˈzɪl.jənt/"
                />
              </div>
            </div>

            <div className="grid-2">
              <div className="field-group">
                <label className="field-label">{dict.library.formKind}</label>
                <select
                  className="select"
                  value={formKind}
                  onChange={(e) => setFormKind(e.target.value as EntryKind)}
                >
                  {KINDS.map((k) => (
                    <option key={k} value={k}>
                      {dict.library.kinds[k]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field-group">
                <label className="field-label">{dict.library.formPartOfSpeech}</label>
                <select
                  className="select"
                  value={formPos}
                  onChange={(e) => setFormPos(e.target.value as PartOfSpeech)}
                >
                  {PARTS_OF_SPEECH.map((pos) => (
                    <option key={pos} value={pos}>
                      {pos}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid-2">
              <div className="field-group">
                <label className="field-label">{dict.library.formCefr}</label>
                <select
                  className="select"
                  value={formCefr}
                  onChange={(e) => setFormCefr(e.target.value as CefrLevel)}
                >
                  {CEFR_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field-group">
                <label className="field-label">{dict.library.formNmtTopic}</label>
                <select
                  className="select"
                  value={formNmtTopic}
                  onChange={(e) => setFormNmtTopic(e.target.value as NmtTopic)}
                >
                  {NMT_TOPICS.map((topic) => (
                    <option key={topic} value={topic}>
                      {dict.nmt.topics[topic]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="field-group">
              <label className="field-label">{dict.library.formExample}</label>
              <input
                className="input"
                value={formExample}
                onChange={(e) => setFormExample(e.target.value)}
              />
            </div>

            <div className="grid-2">
              <div className="field-group">
                <label className="field-label">{dict.library.formTags}</label>
                <input
                  className="input"
                  value={formTags}
                  onChange={(e) => setFormTags(e.target.value)}
                />
              </div>
              <div className="field-group">
                <label className="field-label">{dict.library.formNotes}</label>
                <input
                  className="input"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                />
              </div>
            </div>

            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn"
                onClick={() => setIsAddOpen(false)}
              >
                {dict.common.cancel}
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={!services.availability.storage || !services.availability.core}
              >
                {dict.common.save}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
