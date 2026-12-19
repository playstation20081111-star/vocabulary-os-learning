import { useEffect, useState } from 'react';
import {
  BookOpen,
  FileUp,
  FolderPlus,
  Pencil,
  Plus,
  Search,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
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
import { ConfirmSheet } from '@ui/components/ConfirmSheet';
import { StarterPacksCard } from '@ui/components/StarterPacksCard';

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

const PAGE_SIZE = 100;

export function LibraryScreen() {
  const { setRoute, services, storageReady, dataVersion, refreshData, settings } =
    useApp();
  const { dict } = useI18n();

  const [decks, setDecks] = useState<Deck[]>([]);
  const [entries, setEntries] = useState<VocabEntry[]>([]);
  const [totalFiltered, setTotalFiltered] = useState(0);
  const [limit, setLimit] = useState(PAGE_SIZE);

  const [search, setSearch] = useState('');
  const [deckFilter, setDeckFilter] = useState<string>('all');
  const [kindFilter, setKindFilter] = useState<EntryKind | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<SrsStatus | 'all'>('all');
  const [onlyDue, setOnlyDue] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Entry Add/Edit modal state
  const [editingEntry, setEditingEntry] = useState<VocabEntry | null>(null);
  const [isEntryModalOpen, setIsEntryModalOpen] = useState(false);
  const [formDeckId, setFormDeckId] = useState<string>('default');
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
  const [formExampleRu, setFormExampleRu] = useState('');
  const [formExampleUk, setFormExampleUk] = useState('');
  const [formSynonyms, setFormSynonyms] = useState('');
  const [formAntonyms, setFormAntonyms] = useState('');
  const [formCollocations, setFormCollocations] = useState('');
  const [formTags, setFormTags] = useState('');
  const [formNotes, setFormNotes] = useState('');

  // Deck modal state
  const [isDeckModalOpen, setIsDeckModalOpen] = useState(false);
  const [deckTitle, setDeckTitle] = useState('');
  const [deckDescription, setDeckDescription] = useState('');
  const [deckIsNmt, setDeckIsNmt] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState<
    { kind: 'entry'; id: string } | { kind: 'deck'; id: string } | null
  >(null);

  useEffect(() => {
    setLimit(PAGE_SIZE);
  }, [deckFilter, kindFilter, statusFilter, onlyDue, search]);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!storageReady || !services.storage) return;
      const query = {
        deckId: deckFilter === 'all' ? undefined : deckFilter,
        kind: kindFilter,
        srsStatus: statusFilter,
        onlyDue,
        search: search.trim() || undefined,
        nowIso: new Date().toISOString(),
      };
      const [loadedDecks, count, loadedEntries] = await Promise.all([
        services.storage.listDecks(),
        services.storage.countEntries(query),
        services.storage.listEntries({ ...query, limit }),
      ]);
      if (!active) return;
      setDecks(loadedDecks);
      setTotalFiltered(count);
      setEntries(loadedEntries);
    }
    void load();
    return () => {
      active = false;
    };
  }, [
    services.storage,
    storageReady,
    dataVersion,
    deckFilter,
    kindFilter,
    statusFilter,
    onlyDue,
    search,
    limit,
  ]);

  const openAddEntryModal = () => {
    setEditingEntry(null);
    setFormDeckId(
      deckFilter !== 'all' ? deckFilter : decks[0]?.id ?? 'default'
    );
    setFormEnglish('');
    setFormRu('');
    setFormUk('');
    setFormIpaUk('');
    setFormIpaUs('');
    setFormKind('word');
    setFormPos('noun');
    setFormCefr('B1');
    setFormNmtTopic('general');
    setFormExample('');
    setFormExampleRu('');
    setFormExampleUk('');
    setFormSynonyms('');
    setFormAntonyms('');
    setFormCollocations('');
    setFormTags('');
    setFormNotes('');
    setIsEntryModalOpen(true);
  };

  const openEditEntryModal = (entry: VocabEntry) => {
    setEditingEntry(entry);
    setFormDeckId(entry.deckId);
    setFormEnglish(entry.english);
    setFormRu(entry.translations.ru.join('; '));
    setFormUk(entry.translations.uk.join('; '));
    setFormIpaUk(entry.ipa.uk ?? entry.ipa.general ?? '');
    setFormIpaUs(entry.ipa.us ?? '');
    setFormKind(entry.kind);
    setFormPos(entry.partOfSpeech);
    setFormCefr(entry.cefr ?? 'B1');
    setFormNmtTopic(entry.nmtTopic ?? 'general');
    const ex = entry.examples[0];
    setFormExample(ex?.english ?? '');
    setFormExampleRu(ex?.translationRu ?? '');
    setFormExampleUk(ex?.translationUk ?? '');
    setFormSynonyms(entry.synonyms.join(', '));
    setFormAntonyms(entry.antonyms.join(', '));
    setFormCollocations(entry.collocations.join(', '));
    setFormTags(entry.tags.join(', '));
    setFormNotes(entry.notes ?? '');
    setIsEntryModalOpen(true);
  };

  const splitValues = (val: string) =>
    val
      .split(/[,;\n|]/)
      .map((item) => item.trim())
      .filter(Boolean);

  const handleSaveEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!services.storage || !services.core) return;
    const english = formEnglish.trim();
    if (!english) return;

    const nowIso = new Date().toISOString();
    let targetDeckId = formDeckId || 'default';
    const existingDeck = await services.storage.getDeck(targetDeckId);
    if (!existingDeck) {
      await services.storage.saveDeck({
        id: targetDeckId,
        title: dict.library.deckDefaultName,
        isNmt: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    }

    const updatedExample = formExample.trim()
      ? [
          {
            id: editingEntry?.examples[0]?.id ?? crypto.randomUUID(),
            english: formExample.trim(),
            translationRu: formExampleRu.trim() || undefined,
            translationUk: formExampleUk.trim() || undefined,
          },
          ...(editingEntry?.examples.slice(1) ?? []),
        ]
      : editingEntry?.examples.slice(1) ?? [];

    const entry: VocabEntry = {
      id: editingEntry?.id ?? crypto.randomUUID(),
      deckId: targetDeckId,
      kind: formKind,
      english,
      englishNormalized: services.core.filter.normalizeEnglish(english),
      translations: {
        ru: splitValues(formRu),
        uk: splitValues(formUk),
      },
      ipa: {
        uk: formIpaUk.trim() || undefined,
        us: formIpaUs.trim() || undefined,
        general: editingEntry?.ipa.general,
      },
      partOfSpeech: formPos,
      cefr: formCefr,
      nmtTopic: formNmtTopic,
      examples: updatedExample,
      audio: editingEntry?.audio,
      synonyms: splitValues(formSynonyms),
      antonyms: splitValues(formAntonyms),
      collocations: splitValues(formCollocations),
      notes: formNotes.trim() || undefined,
      tags: splitValues(formTags),
      srs: editingEntry?.srs ?? services.core.srs.createInitialState(nowIso),
      createdAt: editingEntry?.createdAt ?? nowIso,
      updatedAt: nowIso,
    };

    await services.storage.saveEntry(entry);
    setIsEntryModalOpen(false);
    refreshData();
  };

  const handleDeleteEntry = async (entryId: string) => {
    if (!services.storage) return;
    setConfirmTarget({ kind: 'entry', id: entryId });
  };

  const handleCreateDeck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!services.storage || !deckTitle.trim()) return;
    const nowIso = new Date().toISOString();
    const newDeck: Deck = {
      id: crypto.randomUUID(),
      title: deckTitle.trim(),
      description: deckDescription.trim() || undefined,
      isNmt: deckIsNmt,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    await services.storage.saveDeck(newDeck);
    setDeckTitle('');
    setDeckDescription('');
    setDeckIsNmt(false);
    setDeckFilter(newDeck.id);
    setIsDeckModalOpen(false);
    refreshData();
  };

  const handleDeleteDeck = async (deckId: string) => {
    if (!services.storage) return;
    setConfirmTarget({ kind: 'deck', id: deckId });
  };

  const executeConfirmedDelete = async () => {
    if (!services.storage || !confirmTarget) return;
    const target = confirmTarget;
    setConfirmTarget(null);
    if (target.kind === 'entry') {
      await services.storage.deleteEntry(target.id);
    } else {
      await services.storage.deleteDeck(target.id, true);
      if (deckFilter === target.id) {
        setDeckFilter('all');
      }
    }
    refreshData();
  };

  const hasActiveFilters =
    Boolean(search.trim()) ||
    deckFilter !== 'all' ||
    kindFilter !== 'all' ||
    statusFilter !== 'all' ||
    onlyDue;
  const activeFilterCount =
    (deckFilter !== 'all' ? 1 : 0) +
    (kindFilter !== 'all' ? 1 : 0) +
    (statusFilter !== 'all' ? 1 : 0) +
    (onlyDue ? 1 : 0);

  const filterBtnLabel =
    dict.nav.library === 'Library'
      ? 'Filters'
      : dict.nav.library === 'Словник'
      ? 'Фільтри'
      : 'Фильтры';

  return (
    <div className="stack lg-page-calm">
      <header className="page-header lg-enter">
        <div>
          <h1 className="page-title">{dict.library.title}</h1>
          <p className="page-subtitle">
            {totalFiltered > 0 ? `${totalFiltered} · ` : ''}
            {dict.library.subtitle}
          </p>
        </div>
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setRoute('import-export')}
          >
            <FileUp size={15} />
            <span>{dict.nav.importExport}</span>
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={openAddEntryModal}
          >
            <Plus size={16} />
            <span>{dict.library.addEntryButton}</span>
          </button>
        </div>
      </header>

      {(entries.length > 0 || hasActiveFilters) && (
        <section className="stack lg-enter lg-enter-1" style={{ gap: 10 }}>
          <div className="row" style={{ gap: 8, flexWrap: 'nowrap' }}>
            <div className="lg-search-wrap" style={{ flex: 1 }}>
              <Search size={17} />
              <input
                type="search"
                className="lg-search-input"
                placeholder={dict.library.searchPlaceholder}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <button
              type="button"
              className={`btn btn-sm ${filtersOpen || activeFilterCount > 0 ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFiltersOpen((v) => !v)}
            >
              {filterBtnLabel}
              {activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            </button>
          </div>

          {filtersOpen && (
            <div className="card stack" style={{ padding: 14, gap: 10 }}>
              <div className="bento-3" style={{ gap: 8 }}>
                <select
                  className="select"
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
              </div>
              <div className="row-between" style={{ flexWrap: 'wrap', gap: 8 }}>
                <div className="row" style={{ gap: 8 }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${onlyDue ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setOnlyDue((v) => !v)}
                  >
                    {dict.library.filterOnlyDue}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setIsDeckModalOpen(true)}
                  >
                    <FolderPlus size={14} />
                    <span>{dict.library.manageDecksButton}</span>
                  </button>
                </div>
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      setDeckFilter('all');
                      setKindFilter('all');
                      setStatusFilter('all');
                      setOnlyDue(false);
                    }}
                  >
                    {dict.common.reset}
                  </button>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {entries.length === 0 ? (
        hasActiveFilters ? (
          <EmptyState
            icon={<BookOpen size={26} />}
            title={dict.library.emptyTitle}
            description={dict.library.emptyDescription}
            actions={
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setSearch('');
                  setDeckFilter('all');
                  setKindFilter('all');
                  setStatusFilter('all');
                  setOnlyDue(false);
                }}
              >
                {dict.common.reset}
              </button>
            }
          />
        ) : (
          <div className="stack lg-enter lg-enter-1" style={{ gap: 18 }}>
            <StarterPacksCard />
            <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={openAddEntryModal}
              >
                {dict.library.addEntryButton}
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setRoute('import-export')}
              >
                <FileUp size={15} />
                <span>{dict.common.goToImport}</span>
              </button>
            </div>
          </div>
        )
      ) : (
        <div className="stack lg-enter lg-enter-2" style={{ gap: 14 }}>
          <section className="lg-inset-group">
            {entries.map((entry) => {
              const primaryTranslation =
                settings.translationLanguage === 'uk'
                  ? entry.translations.uk.join('; ') || entry.translations.ru.join('; ')
                  : settings.translationLanguage === 'ru'
                  ? entry.translations.ru.join('; ') || entry.translations.uk.join('; ')
                  : [entry.translations.ru[0], entry.translations.uk[0]].filter(Boolean).join(' · ') ||
                    entry.translations.ru.join('; ') ||
                    entry.translations.uk.join('; ');
              const ipa =
                settings.accent === 'us'
                  ? entry.ipa.us ?? entry.ipa.uk ?? entry.ipa.general
                  : entry.ipa.uk ?? entry.ipa.us ?? entry.ipa.general;
              const hasDetails =
                entry.examples.length > 0 ||
                entry.synonyms.length > 0 ||
                entry.collocations.length > 0 ||
                Boolean(entry.notes);

              return (
                <details key={entry.id} className="lg-word-details">
                  <summary className="lg-word-summary">
                    <div className="lg-row-text" style={{ flex: 1 }}>
                      <div className="row" style={{ gap: 8, flexWrap: 'wrap', alignItems: 'baseline' }}>
                        <strong className="lg-word-headword">{entry.english}</strong>
                        {settings.showIpa && ipa && (
                          <span className="lg-word-ipa">/{ipa.replace(/^\/|\/$/g, '')}/</span>
                        )}
                      </div>
                      {primaryTranslation && (
                        <div className="lg-row-sub" style={{ fontSize: '0.88rem' }}>
                          {primaryTranslation}
                        </div>
                      )}
                    </div>

                    <div
                      className="row"
                      style={{ gap: 4, flexShrink: 0 }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label={entry.english}
                        onClick={() =>
                          void speakEnglish(
                            entry.english,
                            settings.accent,
                            settings.accent === 'us' ? entry.audio?.usUrl : entry.audio?.ukUrl
                          )
                        }
                      >
                        <Volume2 size={16} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        title={dict.common.edit}
                        aria-label={dict.common.edit}
                        onClick={() => openEditEntryModal(entry)}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        title={dict.common.delete}
                        aria-label={dict.common.delete}
                        onClick={() => void handleDeleteEntry(entry.id)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </summary>

                  <div className="lg-word-expanded">
                    <div className="meta-inline">
                      <span style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>
                        {dict.library.kinds[entry.kind]}
                      </span>
                      <span>·</span>
                      <span>{dict.library.statuses[entry.srs.status]}</span>
                      {entry.cefr && (
                        <>
                          <span>·</span>
                          <span>{entry.cefr}</span>
                        </>
                      )}
                    </div>

                    {entry.translations.ru.length > 0 && entry.translations.uk.length > 0 && (
                      <div className="meta-inline">
                        RU: {entry.translations.ru.join('; ')} · UK: {entry.translations.uk.join('; ')}
                      </div>
                    )}

                    {hasDetails && (
                      <>
                        {entry.examples[0] && (
                          <div className="lg-word-example">
                            <div>{entry.examples[0].english}</div>
                            {(entry.examples[0].translationRu || entry.examples[0].translationUk) && (
                              <div className="meta-inline" style={{ marginTop: 2 }}>
                                {entry.examples[0].translationRu ?? entry.examples[0].translationUk}
                              </div>
                            )}
                          </div>
                        )}
                        {(entry.synonyms.length > 0 || entry.collocations.length > 0 || entry.notes) && (
                          <div className="meta-inline" style={{ fontSize: '0.8rem' }}>
                            {entry.synonyms.length > 0
                              ? `${dict.library.detailsSynonyms}: ${entry.synonyms.join(', ')}`
                              : ''}
                            {entry.synonyms.length > 0 && entry.collocations.length > 0 ? ' · ' : ''}
                            {entry.collocations.length > 0
                              ? `${dict.library.detailsCollocations}: ${entry.collocations.join(', ')}`
                              : ''}
                            {entry.notes ? ` · ${entry.notes}` : ''}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </details>
              );
            })}
          </section>

          {entries.length < totalFiltered && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ alignSelf: 'center' }}
              onClick={() => setLimit((prev) => prev + PAGE_SIZE)}
            >
              {dict.common.loadMore} ({totalFiltered - entries.length})
            </button>
          )}

          <details className="lg-disclosure">
            <summary>
              <span>
                {dict.nav.library === 'Library'
                  ? 'More built-in packs'
                  : dict.nav.library === 'Словник'
                  ? 'Ще готові набори'
                  : 'Ещё готовые наборы'}
              </span>
            </summary>
            <div className="lg-disclosure-body">
              <StarterPacksCard compact />
            </div>
          </details>
        </div>
      )}

      {isEntryModalOpen ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <form className="modal-card" onSubmit={(e) => void handleSaveEntry(e)}>
            <div className="modal-header">
              <h2>
                {editingEntry ? dict.library.formTitleEdit : dict.library.formTitleAdd}
              </h2>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setIsEntryModalOpen(false)}
                aria-label={dict.common.close}
              >
                <X size={18} />
              </button>
            </div>

            {!storageReady ? (
              <div className="notice-banner warning">{dict.library.saveBlockedNotice}</div>
            ) : null}

            {decks.length > 0 ? (
              <div className="field-group">
                <label className="field-label">{dict.library.formDeck}</label>
                <select
                  className="select"
                  value={formDeckId}
                  onChange={(e) => setFormDeckId(e.target.value)}
                >
                  {decks.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.title}
                    </option>
                  ))}
                </select>
              </div>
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
                <label className="field-label">{dict.library.formExampleRu}</label>
                <input
                  className="input"
                  value={formExampleRu}
                  onChange={(e) => setFormExampleRu(e.target.value)}
                />
              </div>
              <div className="field-group">
                <label className="field-label">{dict.library.formExampleUk}</label>
                <input
                  className="input"
                  value={formExampleUk}
                  onChange={(e) => setFormExampleUk(e.target.value)}
                />
              </div>
            </div>

            <div className="grid-2">
              <div className="field-group">
                <label className="field-label">{dict.library.formSynonyms}</label>
                <input
                  className="input"
                  value={formSynonyms}
                  onChange={(e) => setFormSynonyms(e.target.value)}
                />
              </div>
              <div className="field-group">
                <label className="field-label">{dict.library.formCollocations}</label>
                <input
                  className="input"
                  value={formCollocations}
                  onChange={(e) => setFormCollocations(e.target.value)}
                />
              </div>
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
                onClick={() => setIsEntryModalOpen(false)}
              >
                {dict.common.cancel}
              </button>
              <button type="submit" className="btn btn-primary" disabled={!storageReady}>
                {dict.common.save}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {isDeckModalOpen ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-header">
              <h2>{dict.library.manageDecksButton}</h2>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setIsDeckModalOpen(false)}
                aria-label={dict.common.close}
              >
                <X size={18} />
              </button>
            </div>

            {decks.length > 0 ? (
              <div className="stack" style={{ gap: '8px' }}>
                {decks.map((d) => (
                  <div
                    key={d.id}
                    className="row-between"
                    style={{
                      padding: '10px 12px',
                      borderRadius: '10px',
                      background: 'var(--bg-surface-alt)',
                    }}
                  >
                    <div>
                      <strong>{d.title}</strong>
                      {d.description ? <div className="muted">{d.description}</div> : null}
                    </div>
                    <button
                      type="button"
                      className="btn btn-sm btn-danger"
                      onClick={() => void handleDeleteDeck(d.id)}
                    >
                      <Trash2 size={14} />
                      <span>{dict.common.delete}</span>
                    </button>
                  </div>
                ))}
              </div>
            ) : null}

            <form className="stack" onSubmit={(e) => void handleCreateDeck(e)}>
              <div className="field-group">
                <label className="field-label">{dict.library.deckTitleLabel}</label>
                <input
                  className="input"
                  required
                  value={deckTitle}
                  onChange={(e) => setDeckTitle(e.target.value)}
                />
              </div>
              <div className="field-group">
                <label className="field-label">{dict.library.deckDescriptionLabel}</label>
                <input
                  className="input"
                  value={deckDescription}
                  onChange={(e) => setDeckDescription(e.target.value)}
                />
              </div>
              <label className="row" style={{ cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={deckIsNmt}
                  onChange={(e) => setDeckIsNmt(e.target.checked)}
                />
                <span>{dict.library.deckIsNmtLabel}</span>
              </label>
              <div className="row" style={{ justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setIsDeckModalOpen(false)}
                >
                  {dict.common.close}
                </button>
                <button type="submit" className="btn btn-primary">
                  {dict.library.addDeckButton}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
      <ConfirmSheet
        open={confirmTarget !== null}
        title={dict.common.delete}
        description={
          confirmTarget?.kind === 'deck'
            ? dict.library.deleteDeckConfirm
            : dict.library.deleteEntryConfirm
        }
        confirmLabel={dict.common.delete}
        cancelLabel={dict.common.cancel}
        tone="danger"
        onCancel={() => setConfirmTarget(null)}
        onConfirm={() => void executeConfirmedDelete()}
      />
    </div>
  );
}
