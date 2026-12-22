import { KitapIndir } from './KitapIndir';
import { YazimPaneli } from './wiki/YazimPaneli';
import { TYPE_LABELS } from './wiki/wikiSchema';
import React, { useState, useMemo } from 'react';
import { BeklemeliMetin } from './kabuk/BeklemeliMetin';
import { anilanKimlikler, buildLinkIndex } from './wiki/autoLink';
import { FileText, Trash2, Compass, ListTodo, RefreshCw, Play, ExternalLink, Plus, AlertTriangle } from 'lucide-react';
import { anahtariOku } from '../lib/oyunAyarlari';
import { onerileriOku, kararlariOku, ajanAnahtari } from '../lib/ajanOnerileri';
import {
  anaKitabiSec, kitabinBolumleri, sayimSorunlari, sahipsizBolumler, oykuTaslaklari, masaSatirlari,
  sonBolumuOku, sonBolumuYaz, devamBolumu, kelimeSayisi, type OykuTaslagi
} from '../lib/kitapRafi';
import { Item, ItemType } from '../types';
import { getCachedAccessToken } from '../lib/firebase';
import { createGoogleDoc } from '../lib/googleApi';
import SharedEditor from './SharedEditor';
import { YaziEditorunuGonder } from './YaziEditorunuGonder';

interface KitapProps {
  items: Item[];
  activeItemId?: string | null;
  onSelectItem: (itemId: string | null) => void;
  onUpdateItem: (item: Item) => Promise<void>;
  onDeleteItem: (itemId: string) => Promise<void>;
  onAddItem: (item: Omit<Item, 'id' | 'createdAt' | 'updatedAt' | 'userId'> & { id?: string }) => Promise<void>;
  /** Yazım panelinden maddeyi vikide açar (7. gece) */
  onMaddeAc?: (id: string) => void;
  /** Ajans → Onay bekleyenler'i açar (kayda girmemiş öykü taslakları için) */
  onOnay?: (anahtar?: string) => void;
}

export default function Kitap({
  items,
  activeItemId,
  onSelectItem,
  onUpdateItem,
  onDeleteItem,
  onAddItem,
  onMaddeAc,
  onOnay
}: KitapProps) {
  const [activeTab, setActiveTab] = useState<'home' | 'bölüm_editör'>(
    () => (activeItemId && items.some(i => i.id === activeItemId && i.type === 'kitap_bolum') ? 'bölüm_editör' : 'home'));
  // Başka sayfadan bir bölüme basılınca bölümün kendisi açılsın (30 Eylül)
  React.useEffect(() => {
    if (activeItemId && items.some(i => i.id === activeItemId && i.type === 'kitap_bolum')) setActiveTab('bölüm_editör');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeItemId]);
  
  // Selection and editing states
  const [selectedBookId, setSelectedBookId] = useState<string>('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [showCreateBook, setShowCreateBook] = useState(false);
  const [showCreateChapter, setShowCreateChapter] = useState(false);
  const [newBookTitle, setNewBookTitle] = useState('');
  const [newChapterTitle, setNewChapterTitle] = useState('');
  
  // Manual TODO state
  const [newTodoText, setNewTodoText] = useState('');

  // AI responses

  // Connected entities selection
  const [selectedEntityId, setSelectedEntityId] = useState('');

  // Google Doc Export state
  const [isExportingDoc, setIsExportingDoc] = useState(false);

  const handleExportChapterToDoc = async () => {
    if (!activeChapter) return;
    const token = getCachedAccessToken();
    if (!token) {
      alert("Google Workspace bağlantısı aktif değil. Lütfen sol taraftaki 'Google Workspace' sekmesinden bağlantınızı kurun.");
      return;
    }
    
    setIsExportingDoc(true);
    try {
      await createGoogleDoc(activeChapter.title, activeChapter.notes || '');
      alert(`"${activeChapter.title}" başarıyla Google Dokümanı olarak aktarıldı! Google Drive klasörünüzde bulabilirsiniz.`);
    } catch (err: any) {
      console.error(err);
      alert(err.message || "Google Dokümanı oluşturulurken hata oluştu.");
    } finally {
      setIsExportingDoc(false);
    }
  };

  // Book and chapters selector
  const books = useMemo(() => items.filter(i => i.area === 'kitap' && i.type === 'kitap_proje' && !i.archived), [items]);
  const chapters = useMemo(() => items.filter(i => i.area === 'kitap' && i.type === 'kitap_bolum' && !i.archived), [items]);
  const entities = useMemo(() => items.filter(i => i.area === 'duzada' && !i.archived && !i.isProposal), [items]);
  const linkIndex = useMemo(() => buildLinkIndex(entities), [entities]);

  // Handle active chapter
  const activeChapter = useMemo(() => {
    if (!activeItemId) return null;
    return chapters.find(c => c.id === activeItemId) || null;
  }, [activeItemId, chapters]);

  // Compute mentioned or linked entities for the active chapter
  const mentionedOrLinkedIds = useMemo(() => {
    if (!activeChapter) return [];
    const links = activeChapter.links || [];
    const text = activeChapter.notes || '';
    const resultIds = new Set<string>(links);
    
    // Strip markdown-style bracket links [Name] or [Name](id)
    const strippedText = text.replace(/\[[^\]]+\](?:\([^)]+\))?/g, ' ');
    
    const dismissed = activeChapter.metadata?.dismissedSuggestions || [];
    const isDismissed = (name: string) => {
      return dismissed.some((dn: string) => dn.toLowerCase() === name.toLowerCase());
    };

    // Metinde tanıma (4. gece): başlık ve takma adlarla, viki bağlantı kurallarıyla
    for (const id of anilanKimlikler(strippedText + ' ' + text, linkIndex)) {
      const ent = entities.find(e => e.id === id);
      if (ent && (links.includes(ent.id) || !isDismissed(ent.title))) resultIds.add(ent.id);
    }
    return Array.from(resultIds);
  }, [activeChapter?.notes, activeChapter?.links, activeChapter?.metadata?.dismissedSuggestions, entities, linkIndex]);

  /*
   * Okuma masası ve raf (KKM gezisi 19. not, Kemal 2 Aralık): ana kitap
   * ("Yarınlara Umut Bağlayanlar Serisi", Kemal 2 Aralık) masada açık durur; rafta seçilen kitap masaya gelir.
   * Seçim yalnız bu ekranda tutulur, kayda yazılmaz.
   */
  const anaKitap = useMemo(() => anaKitabiSec(books, chapters), [books, chapters]);
  const activeBook = useMemo(
    () => books.find(b => b.id === selectedBookId) || anaKitap,
    [books, selectedBookId, anaKitap]);

  // Masadaki kitabın bölümleri (sırasına göre)
  const currentChapters = useMemo(
    () => (activeBook ? kitabinBolumleri(chapters, activeBook.id) : []),
    [chapters, activeBook]);

  // Son açılan bölüm yalnız bu tarayıcının belleğinde (kayda yazılmaz)
  const [sonBolumId, setSonBolumId] = useState(() => sonBolumuOku());
  React.useEffect(() => {
    if (activeChapter && activeChapter.id !== sonBolumId) { sonBolumuYaz(activeChapter.id); setSonBolumId(activeChapter.id); }
  }, [activeChapter, sonBolumId]);
  const devam = useMemo(() => devamBolumu(chapters, sonBolumId), [chapters, sonBolumId]);

  // Ajansın Onay bekleyenler'deki öykü taslakları (yalnız okunur; ana kitaba aittir)
  const [taslaklar, setTaslaklar] = useState<OykuTaslagi[]>([]);
  React.useEffect(() => {
    const anahtar = anahtariOku();
    if (!anahtar) return;
    let iptal = false;
    Promise.all([onerileriOku(anahtar), kararlariOku(anahtar)])
      .then(([o, k]) => { if (!iptal) setTaslaklar(oykuTaslaklari(o, k)); })
      .catch(() => { /* ajansa ulaşılamazsa yalnız kayıttaki bölümler görünür */ });
    return () => { iptal = true; };
  }, []);
  const anaKitapAcik = !!activeBook && activeBook.id === anaKitap?.id;
  const satirlar = useMemo(
    () => masaSatirlari(currentChapters, anaKitapAcik ? taslaklar : []),
    [currentChapters, anaKitapAcik, taslaklar]);
  const sorunlar = useMemo(() => sayimSorunlari(currentChapters), [currentChapters]);
  const sahipsiz = useMemo(() => sahipsizBolumler(chapters, books), [chapters, books]);

  const bolumAc = (id: string) => { onSelectItem(id); setActiveTab('bölüm_editör'); };

  // % per chapter helper
  const getChapterPercent = (status: string) => {
    switch (status) {
      case 'düzeltildi': return 100;
      case 'yazıldı': return 70;
      case 'taslak': return 20;
      default: return 20;
    }
  };

  // Overall book % (average of chapters)
  const bookProgressPercent = useMemo(() => {
    if (currentChapters.length === 0) return 0;
    const sum = currentChapters.reduce((acc, ch) => acc + getChapterPercent(ch.status), 0);
    return Math.round(sum / currentChapters.length);
  }, [currentChapters]);

  // Create Book project
  const handleCreateBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBookTitle.trim()) return;

    const id = `book_${Date.now()}`;
    await onAddItem({
      id,
      title: newBookTitle,
      area: 'kitap',
      type: 'kitap_proje',
      status: 'Planlandı',
      priority: 'orta',
      tags: ['roman', 'kitap-projesi'],
      links: [],
      notes: 'Yeni kitap kurgusu notları...',
      images: [],
      isProposal: false,
      archived: false,
      metadata: {}
    });

    setNewBookTitle('');
    setShowCreateBook(false);
    setSelectedBookId(id);
  };

  // Create chapter
  const handleCreateChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChapterTitle.trim() || !activeBook) return;

    const nextIndex = Math.max(currentChapters.length, ...currentChapters.map(c => Number(c.metadata?.chapterIndex) || 0)) + 1;
    const id = `chapter_${Date.now()}`;
    
    await onAddItem({
      id,
      title: `Bölüm ${nextIndex}: ${newChapterTitle}`,
      area: 'kitap',
      type: 'kitap_bolum',
      status: 'taslak',
      priority: 'orta',
      tags: ['bölüm', 'kitap-bölümü'],
      links: [activeBook.id],
      notes: 'Bölüm yazı satırları buraya gelecek...',
      images: [],
      isProposal: false,
      archived: false,
      metadata: {
        bookId: activeBook.id,
        chapterIndex: nextIndex,
        chapterTodos: []
      }
    });

    setNewChapterTitle('');
    setShowCreateChapter(false);
    onSelectItem(id);
    setActiveTab('bölüm_editör');
  };

  // Add Manual Chapter Todo Task
  const handleAddTodo = async () => {
    if (!activeChapter || !newTodoText.trim()) return;
    const currentTodos = activeChapter.metadata?.chapterTodos || [];
    
    await onUpdateItem({
      ...activeChapter,
      metadata: {
        ...activeChapter.metadata,
        chapterTodos: [...currentTodos, `[ ] ${newTodoText}`] // Custom checkbox representation
      }
    });

    setNewTodoText('');
  };

  const handleToggleTodo = async (idx: number) => {
    if (!activeChapter) return;
    const currentTodos = [...(activeChapter.metadata?.chapterTodos || [])];
    const todo = currentTodos[idx];
    
    if (todo.startsWith('[ ] ')) {
      currentTodos[idx] = todo.replace('[ ] ', '[x] ');
    } else {
      currentTodos[idx] = todo.replace('[x] ', '[ ] ');
    }

    await onUpdateItem({
      ...activeChapter,
      metadata: {
        ...activeChapter.metadata,
        chapterTodos: currentTodos
      }
    });
  };

  const handleDeleteTodo = async (idx: number) => {
    if (!activeChapter) return;
    const currentTodos = (activeChapter.metadata?.chapterTodos || []).filter((_, i) => i !== idx);

    await onUpdateItem({
      ...activeChapter,
      metadata: {
        ...activeChapter.metadata,
        chapterTodos: currentTodos
      }
    });
  };

  const handleLinkEntity = async () => {
    if (!activeChapter || !selectedEntityId) return;
    const currentLinks = activeChapter.links || [];
    if (currentLinks.includes(selectedEntityId)) return;

    const ent = entities.find(e => e.id === selectedEntityId);
    const dismissed = activeChapter.metadata?.dismissedSuggestions || [];
    const newDismissed = ent ? dismissed.filter((n: string) => n.toLowerCase() !== ent.title.toLowerCase()) : dismissed;

    await onUpdateItem({
      ...activeChapter,
      links: [...currentLinks, selectedEntityId],
      metadata: {
        ...(activeChapter.metadata || {}),
        dismissedSuggestions: newDismissed
      }
    });
    setSelectedEntityId('');
  };

  const handleUnlinkEntity = async (entityId: string) => {
    if (!activeChapter) return;
    const currentLinks = activeChapter.links || [];
    await onUpdateItem({
      ...activeChapter,
      links: currentLinks.filter(id => id !== entityId)
    });
  };

  /** "Bölüm 2: Öykü 2" → "Öykü 2" (numara satırın başında ayrıca yazılı) */
  const bolumAdi = (t: string) => (t || '').replace(/^\s*bölüm\s+\d+\s*[:.\-–—]\s*/i, '').trim() || t;
  const neZaman = (ms: number) => {
    const gun = Math.floor((Date.now() - ms) / 86_400_000);
    return gun <= 0 ? 'bugün' : gun === 1 ? 'dün' : `${gun} gün önce`;
  };
  const toplamKelime = currentChapters.reduce((n, c) => n + kelimeSayisi(c.notes), 0);
  const kayittaOlmayanTaslak = satirlar.filter(x => x.taslak && !x.bolum).length;
  const rafKitaplari = books.filter(b => b.id !== activeBook?.id);
  const yeniKitapDugmesi = 'w-24 sm:w-28 aspect-[2/3] rounded-lg border-2 border-dashed border-[#CFC5B4] dark:border-[#3A3A3A] text-[#6A5E4C] dark:text-[#B8B6B2] hover:border-[#F26B6F] hover:text-[#F26B6F] flex flex-col items-center justify-center gap-1 text-[11px] font-semibold cursor-pointer transition-colors';

  return (
    <div className="space-y-6">

      {/* Daktilodan rafa dönüş (rafta "Devam et" tek düğme; eski "Masaüstü Daktilo" sekmesi kalktı) */}
      {activeTab === 'bölüm_editör' && (
        <button
          type="button"
          onClick={() => { setActiveTab('home'); onSelectItem(null); }}
          className="px-4 py-2 rounded-lg cursor-pointer text-xs font-semibold bg-[#F3EFE8] dark:bg-[#262626] border border-[#CFC5B4] dark:border-[#3A3A3A] text-[#0E1C4F] dark:text-[#ECECEA] hover:border-[#F26B6F]"
        >
          ← Kitap rafı
        </button>
      )}

      {/* RAF VE OKUMA MASASI (KKM gezisi 19. not, Kemal 2 Aralık) */}
      {activeTab === 'home' && (
        <div className="space-y-6 animate-in fade-in duration-200">

          {!activeBook ? (
            <div className="rounded-2xl bg-[#0E1C4F] dark:bg-[#262626] dark:border dark:border-[#3A3A3A] text-[#F3EFE8] p-5 flex flex-wrap items-center gap-4">
              <p className="flex-1 min-w-[220px] text-[15px] font-semibold">Henüz kitap yok. Önce kitabı aç; adını sen koyarsın.</p>
              <button type="button" onClick={() => setShowCreateBook(true)} className="px-4 py-2.5 rounded-xl bg-[#F26B6F] text-white dark:text-[#1C1C1C] text-[13px] font-semibold hover:opacity-90 cursor-pointer">Kitabı aç</button>
            </div>
          ) : (
            <section className="rounded-2xl bg-[#0E1C4F] dark:bg-[#262626] dark:border dark:border-[#3A3A3A] text-[#F3EFE8] p-5 lg:p-7 space-y-5">
              {/* Masanın başı: kitap, sayılar, tek "Devam et" */}
              <div className="flex flex-wrap items-start gap-4">
                <div className="flex-1 min-w-[220px] space-y-1">
                  <div className="text-[10px] font-mono font-bold uppercase tracking-[0.18em] text-[#A6B0C9] dark:text-[#B8B6B2]">
                    {anaKitapAcik ? 'Ana kitap · okuma masası' : 'Okuma masası'}
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-2xl lg:text-3xl font-bold tracking-tight">{activeBook.title}</h2>
                    <KitapIndir kitap={activeBook} bolumler={currentChapters} onUpdateItem={onUpdateItem} koyuZemin />
                    <button
                      type="button"
                      onClick={async () => {
                        if (deleteConfirmId === activeBook.id) {
                          for (const ch of currentChapters) await onDeleteItem(ch.id);
                          await onDeleteItem(activeBook.id);
                          setSelectedBookId('');
                          setDeleteConfirmId(null);
                        } else {
                          setDeleteConfirmId(activeBook.id);
                          setTimeout(() => setDeleteConfirmId(prev => prev === activeBook.id ? null : prev), 4000);
                        }
                      }}
                      className={`p-1 rounded transition-colors flex items-center gap-1 text-[10px] font-mono cursor-pointer ${deleteConfirmId === activeBook.id ? 'bg-red-600 text-white animate-pulse' : 'text-[#A6B0C9] dark:text-[#B8B6B2] hover:text-[#F26B6F]'}`}
                      title="Kitabı ve bölümlerini sil"
                    >
                      <Trash2 className="w-4 h-4" />
                      {deleteConfirmId === activeBook.id && 'Kitabı sil?'}
                    </button>
                  </div>
                  <p className="text-[12px] text-[#C9D0E3] dark:text-[#D0CEC9]">
                    {currentChapters.length} bölüm kayıtta
                    {kayittaOlmayanTaslak > 0 && <> · {kayittaOlmayanTaslak} taslak Onay bekleyenler'de</>}
                    {' · '}{toplamKelime} kelime · %{bookProgressPercent}
                  </p>
                  {!anaKitapAcik && anaKitap && (
                    <button type="button" onClick={() => setSelectedBookId(anaKitap.id)} className="text-[11px] underline text-[#C9D0E3] dark:text-[#D0CEC9] hover:text-white cursor-pointer">
                      Ana kitaba dön: {anaKitap.title}
                    </button>
                  )}
                </div>
                {devam ? (
                  <div className="flex flex-col items-start sm:items-end gap-1 min-w-0">
                    <button type="button" onClick={() => bolumAc(devam.id)} className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F26B6F] text-white dark:text-[#1C1C1C] text-[14px] font-semibold hover:opacity-90 cursor-pointer">
                      <Play className="w-4 h-4" /> Devam et
                    </button>
                    <span className="text-[11px] text-[#C9D0E3] dark:text-[#D0CEC9] max-w-[260px] truncate">
                      Kaldığın yer: {bolumAdi(devam.title)} · {neZaman(devam.updatedAt)}
                    </span>
                  </div>
                ) : (
                  <button type="button" onClick={() => setShowCreateChapter(true)} className="px-5 py-2.5 rounded-xl bg-[#F26B6F] text-white dark:text-[#1C1C1C] text-[14px] font-semibold hover:opacity-90 cursor-pointer">
                    İlk bölümü aç
                  </button>
                )}
              </div>

              {/* Bölüm sayısı tutmuyorsa (yalnız uyarı; kayda dokunulmaz) */}
              {sorunlar.length > 0 && (
                <div className="rounded-lg bg-[#F26B6F]/15 border border-[#F26B6F]/40 px-3 py-2 text-[12px] space-y-0.5">
                  <div className="flex items-center gap-1.5 font-semibold"><AlertTriangle className="w-3.5 h-3.5 text-[#F26B6F]" /> Bölüm sıraları tutmuyor</div>
                  {sorunlar.map(x => <div key={x} className="text-[#C9D0E3] dark:text-[#D0CEC9]">{x}</div>)}
                </div>
              )}

              {/* Bölümler (öyküler) */}
              <ol className="divide-y divide-white/10 rounded-xl bg-white/5 dark:bg-[#2F2F2F]/5 overflow-hidden">
                {satirlar.map((x, i) => (
                  <li key={x.bolum?.id || x.taslak?.oneriId || i} className="flex items-center gap-3 px-3 sm:px-4 py-3">
                    <span className="w-8 h-8 shrink-0 rounded-full bg-[#F3EFE8] text-[#0E1C4F] dark:text-[#1C1C1C] text-[13px] font-bold flex items-center justify-center">
                      {x.sira ?? '–'}
                    </span>
                    {x.taslak ? (
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[14px] font-semibold truncate">{x.bolum ? bolumAdi(x.bolum.title) : `${x.taslak.oyku}. öykü`}</span>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#F26B6F] text-white dark:text-[#1C1C1C]">{x.taslak.surum}. sürüm · taslak</span>
                        </div>
                        <div className="flex items-center gap-3 flex-wrap text-[11px] text-[#C9D0E3] dark:text-[#D0CEC9]">
                          {onOnay ? (
                            <button type="button" onClick={() => onOnay(ajanAnahtari(x.taslak!.oneriId))} className="underline hover:text-white cursor-pointer">Onay bekleyenler'de oku</button>
                          ) : <span>Onay bekleyenler'de</span>}
                          {x.bolum ? (
                            <button type="button" onClick={() => bolumAc(x.bolum!.id)} className="underline hover:text-white cursor-pointer">önceki sürüm (kayıttaki)</button>
                          ) : x.taslak.onceki ? (
                            <a href={x.taslak.onceki} target="_blank" rel="noreferrer" className="underline hover:text-white inline-flex items-center gap-1">önceki sürüm <ExternalLink className="w-3 h-3" /></a>
                          ) : null}
                        </div>
                      </div>
                    ) : x.bolum && (
                      <button type="button" onClick={() => bolumAc(x.bolum!.id)} className="flex-1 min-w-0 text-left cursor-pointer group">
                        <div className="text-[14px] font-semibold truncate group-hover:text-[#F26B6F]">{bolumAdi(x.bolum.title)}</div>
                        <div className="text-[11px] text-[#C9D0E3] dark:text-[#D0CEC9]">
                          {x.bolum.status} · {kelimeSayisi(x.bolum.notes)} kelime · {neZaman(x.bolum.updatedAt)}
                          {x.bolum.metadata?.surum ? ` · ${x.bolum.metadata.surum}. sürüm` : ''}
                        </div>
                      </button>
                    )}
                    {x.bolum && (
                      <button
                        type="button"
                        onClick={() => {
                          const id = x.bolum!.id;
                          if (deleteConfirmId === id) { onDeleteItem(id); setDeleteConfirmId(null); }
                          else { setDeleteConfirmId(id); setTimeout(() => setDeleteConfirmId(prev => prev === id ? null : prev), 4000); }
                        }}
                        className={`shrink-0 p-1 rounded flex items-center gap-1 text-[10px] font-mono cursor-pointer ${deleteConfirmId === x.bolum.id ? 'bg-red-600 text-white animate-pulse' : 'text-[#A6B0C9] dark:text-[#B8B6B2] hover:text-[#F26B6F]'}`}
                        title="Bölümü sil"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        {deleteConfirmId === x.bolum.id && 'Sil?'}
                      </button>
                    )}
                  </li>
                ))}
                {satirlar.length === 0 && (
                  <li className="px-4 py-3 text-[12px] text-[#C9D0E3] dark:text-[#D0CEC9]">Bu kitapta henüz bölüm yok.</li>
                )}
              </ol>

              {showCreateChapter ? (
                <form onSubmit={handleCreateChapter} className="flex flex-wrap gap-2 items-center">
                  <input
                    type="text"
                    required
                    autoFocus
                    placeholder="Bölümün adı"
                    value={newChapterTitle}
                    onChange={(e) => setNewChapterTitle(e.target.value)}
                    className="flex-1 min-w-[180px] text-[13px] bg-white dark:bg-[#2F2F2F] text-[#0E1C4F] dark:text-[#ECECEA] rounded-lg px-3 py-2"
                  />
                  <button type="button" onClick={() => setShowCreateChapter(false)} className="px-3 py-2 text-[12px] rounded-lg border border-white/30 cursor-pointer">Vazgeç</button>
                  <button type="submit" className="px-3 py-2 text-[12px] rounded-lg bg-[#F26B6F] text-white dark:text-[#1C1C1C] font-semibold cursor-pointer">Ekle</button>
                </form>
              ) : (
                <button type="button" onClick={() => setShowCreateChapter(true)} className="flex items-center gap-1.5 text-[12px] text-[#C9D0E3] dark:text-[#D0CEC9] hover:text-white cursor-pointer">
                  <Plus className="w-3.5 h-3.5" /> Yeni bölüm
                </button>
              )}
            </section>
          )}

          {/* RAF: öbür kitaplar küçük kapaklar; basınca masaya gelir */}
          <section className="space-y-3">
            <h3 className="text-[10px] font-mono font-bold uppercase tracking-[0.18em] text-[#6A5E4C] dark:text-[#B8B6B2]">Raf</h3>
            <div className="flex flex-wrap gap-3">
              {rafKitaplari.map(b => {
                const sayi = chapters.filter(c => c.metadata?.bookId === b.id).length;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setSelectedBookId(b.id)}
                    title={`${b.title} · masaya al`}
                    className="w-24 sm:w-28 aspect-[2/3] rounded-lg bg-[#F3EFE8] dark:bg-[#262626] border border-[#CFC5B4] dark:border-[#3A3A3A] hover:border-[#F26B6F] shadow-sm flex overflow-hidden text-left cursor-pointer transition-colors"
                  >
                    <span className="w-2 shrink-0 bg-[#0E1C4F] dark:bg-[#F26B6F]" />
                    <span className="flex-1 min-w-0 p-2 flex flex-col justify-between">
                      <span className="text-[12px] font-semibold leading-snug text-[#0E1C4F] dark:text-[#ECECEA] line-clamp-5 break-words">{b.title}</span>
                      <span className="text-[10px] font-mono text-[#6A5E4C] dark:text-[#B8B6B2]">
                        {sayi} bölüm{b.id === anaKitap?.id ? ' · ana' : ''}
                      </span>
                    </span>
                  </button>
                );
              })}
              <button type="button" onClick={() => setShowCreateBook(true)} className={yeniKitapDugmesi}>
                <Plus className="w-4 h-4" /> Kitap ekle
              </button>
            </div>

            {showCreateBook && (
              <form onSubmit={handleCreateBook} className="bg-[#F3EFE8] dark:bg-[#262626] border border-[#CFC5B4] dark:border-[#3A3A3A] p-4 rounded-xl max-w-sm space-y-3">
                <h4 className="font-bold text-[#0E1C4F] dark:text-[#ECECEA] tracking-tight text-sm">Yeni kitap</h4>
                <input
                  type="text"
                  required
                  autoFocus
                  placeholder="Kitabın adı"
                  value={newBookTitle}
                  onChange={(e) => setNewBookTitle(e.target.value)}
                  className="w-full text-xs bg-white dark:bg-[#2F2F2F] text-[#0E1C4F] dark:text-[#ECECEA] border border-[#CFC5B4] dark:border-[#3A3A3A] rounded p-2"
                />
                <div className="flex justify-end gap-2 text-xs">
                  <button type="button" onClick={() => setShowCreateBook(false)} className="px-2 py-1 border rounded cursor-pointer">Vazgeç</button>
                  <button type="submit" className="px-3 py-1 bg-[#F26B6F] text-white dark:text-[#1C1C1C] rounded cursor-pointer">Ekle</button>
                </div>
              </form>
            )}

            {sahipsiz.length > 0 && (
              <p className="text-[11px] text-[#6A5E4C] dark:text-[#B8B6B2]">
                Kitabı kayıtta olmayan {sahipsiz.length} bölüm rafta görünmüyor: {sahipsiz.slice(0, 5).map(b => `"${b.title}"`).join(', ')}{sahipsiz.length > 5 ? '…' : ''}
              </p>
            )}
          </section>
        </div>
      )}

      {/* VIEW 2: MASAÜSTÜ DAKTİLO (Story writer workspace) */}
      {activeTab === 'bölüm_editör' && activeChapter && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in zoom-in-95 duration-200">
          
          {/* LEFT: Massive editorial letter on paper */}
          <div className="lg:col-span-2 bg-[#F6F1E7] dark:bg-[#262626] border-2 border-[#CFC5B4] dark:border-[#3A3A3A] rounded-xl p-6 md:p-10 paper-grain archive-shadow space-y-6 flex flex-col min-h-[600px]">
            
            {/* Header edit info */}
            <div className="flex flex-col 2xl:flex-row 2xl:items-start justify-between gap-4 pb-4 border-b border-[#CFC5B4]/50 dark:border-[#3A3A3A]">
              <div className="space-y-1 flex-1 min-w-0">
                <span className="text-xs font-mono uppercase text-[#C23B40] dark:text-[#F26B6F] font-bold">
                  BÖLÜM YAZIM MASASI
                </span>
                
                <BeklemeliMetin
                  cokSatir
                  rows={2}
                  deger={activeChapter.title}
                  onKaydet={t => onUpdateItem({ ...activeChapter, title: t })}
                  className="font-serif font-bold text-xl md:text-2xl text-[#0E1C4F] dark:text-[#ECECEA] italic bg-transparent focus:outline-hidden border-b border-transparent focus:border-[#CFC5B4] dark:focus:border-[#3A3A3A] w-full resize-none leading-tight py-1 overflow-hidden"
                  placeholder="Bölüm Başlığı"
                />
              </div>

              {/* Status Chapter selector */}
              <div className="shrink-0 flex items-center gap-2 font-mono flex-wrap">
                <YaziEditorunuGonder yazi={activeChapter} onUpdateItem={onUpdateItem} />

                <button
                  type="button"
                  onClick={handleExportChapterToDoc}
                  disabled={isExportingDoc}
                  className="px-3 py-1.5 bg-[#FAF7F2] hover:bg-[#FAF6EE] dark:hover:bg-[#2F2F2F] dark:bg-stone-900 border border-[#CFC5B4] dark:border-[#3A3A3A] text-stone-700 dark:text-[#B8B6B2] hover:text-[#F26B6F] text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                  title="Google Dokümanı Olarak Dışa Aktar"
                >
                  {isExportingDoc ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5" />}
                  <span>Docs'a Aktar</span>
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    const nextStatus = activeChapter.status === 'Yayında' ? 'taslak' : 'Yayında';
                    await onUpdateItem({ ...activeChapter, status: nextStatus });
                  }}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer shadow-xs ${
                    activeChapter.status === 'Yayında'
                      ? 'bg-emerald-700 hover:bg-emerald-800 text-white border border-emerald-500'
                      : 'bg-[#F26B6F] hover:bg-[#b04046] dark:hover:bg-[#F58A8D] text-white dark:text-[#1C1C1C] border border-[#c43b42] animate-pulse'
                  }`}
                  title={activeChapter.status === 'Yayında' ? "Bölümü taslak durumuna geri çek" : "Bölümü evrene bağla ve Düzada'da yayınla!"}
                >
                  {activeChapter.status === 'Yayında' ? '✨ Evrene Bağlandı (Yayında)' : '📖 Evrene Yayınla'}
                </button>

                <select
                  value={activeChapter.status}
                  onChange={async (e) => await onUpdateItem({ ...activeChapter, status: e.target.value })}
                  className="bg-white dark:bg-[#2F2F2F] text-xs border border-[#CFC5B4] dark:border-[#3A3A3A] rounded p-1.5 focus:outline-hidden text-[#0E1C4F] dark:text-[#ECECEA] font-bold"
                >
                  <option value="taslak">Taslak</option>
                  <option value="yazıldı">Yazıldı</option>
                  <option value="düzeltildi">Düzeltildi</option>
                  <option value="Yayında">Yayında (Evrene Bağla)</option>
                </select>
              </div>
            </div>

            {/* Editor Text area */}
            <div className="flex-1 flex flex-col">
              <SharedEditor
                key={activeChapter.id}
                initialValue={activeChapter.notes || ''}
                onSave={async (val) => {
                  await onUpdateItem({ ...activeChapter, notes: val });
                }}
                placeholder="Can, Küçükçetmi köyünün ulu çınarına doğru ağır adımlarla yaklaşıyordu..."
                entities={entities}
                linkedEntityIds={activeChapter.links || []}
                onLinkEntity={async (entId) => {
                  const currentLinks = activeChapter.links || [];
                  if (!currentLinks.includes(entId)) {
                    await onUpdateItem({
                      ...activeChapter,
                      links: [...currentLinks, entId]
                    });
                  }
                }}
                onUnlinkEntity={async (entId) => {
                  const currentLinks = activeChapter.links || [];
                  await onUpdateItem({
                    ...activeChapter,
                    links: currentLinks.filter(id => id !== entId)
                  });
                }}
                onAddEntityProposal={async (name, type) => {
                  const proposalId = `duzada_proposal_${Date.now()}`;
                  let tags = ['kitap_oneri'];
                  let notes = `"${activeChapter.title}" bölümünde geçen ve otomatik olarak önerilen yeni bir varlık.`;
                  if (type === 'kisi') {
                    tags.push('karakter');
                    notes = `"${activeChapter.title}" bölümünde geçen ve otomatik olarak önerilen yeni bir karakter.`;
                  } else if (type === 'mekan') {
                    tags.push('mekan');
                    notes = `"${activeChapter.title}" bölümünde geçen ve otomatik olarak önerilen yeni bir mekan.`;
                  } else if (type === 'marka') {
                    tags.push('marka');
                    notes = `"${activeChapter.title}" bölümünde geçen ve otomatik olarak önerilen yeni bir marka.`;
                  }

                  await onAddItem({
                    id: proposalId,
                    title: name,
                    area: 'duzada',
                    type: type,
                    status: 'Fikir',
                    priority: 'orta',
                    tags: tags,
                    links: [activeChapter.id],
                    notes: notes,
                    images: [],
                    isProposal: true,
                    archived: false,
                    metadata: {}
                  } as any);

                  const currentLinks = activeChapter.links || [];
                  await onUpdateItem({
                    ...activeChapter,
                    links: [...currentLinks, proposalId]
                  });
                }}
                dismissedNames={activeChapter.metadata?.dismissedSuggestions || []}
                onDismissName={async (name) => {
                  const dismissed = activeChapter.metadata?.dismissedSuggestions || [];
                  if (!dismissed.includes(name)) {
                    await onUpdateItem({
                      ...activeChapter,
                      metadata: {
                        ...(activeChapter.metadata || {}),
                        dismissedSuggestions: [...dismissed, name]
                      }
                    });
                  }
                }}
              />
            </div>

            {/* Auto list of entities appearing in this chapter */}
            <div className="pt-4 border-t border-[#CFC5B4]/50 dark:border-[#3A3A3A] space-y-2">
              <span className="block text-xs font-mono uppercase text-[#6A5E4C] dark:text-[#B8B6B2] tracking-wider">
                Bu bölümde geçenler (Varlık Kancaları)
              </span>
              <div className="flex flex-wrap gap-2">
                {entities.filter(e => mentionedOrLinkedIds.includes(e.id)).map(e => {
                  const isExplicitlyLinked = (activeChapter.links || []).includes(e.id);
                  return (
                    <span 
                      key={e.id}
                      onClick={() => onSelectItem(e.id)}
                      className={`group flex items-center gap-1.5 text-xs px-3 py-1 rounded-full font-mono cursor-pointer transition-all duration-200 border ${
                        isExplicitlyLinked 
                          ? 'bg-[#0E1C4F] dark:bg-[#525252] text-white border-transparent hover:bg-[#F26B6F]' 
                          : 'bg-white hover:bg-[#F3EFE8] dark:bg-stone-900 dark:hover:bg-[#2F2F2F] text-stone-700 dark:text-[#B8B6B2] border-[#CFC5B4] dark:border-[#3A3A3A] hover:border-[#F26B6F]'
                      }`}
                      title={isExplicitlyLinked ? "Varlık sayfasına gitmek için tıklayın (Doğrudan kancalanmış)" : "Metinde tespit edildi. Kancalamak veya detayını görmek için tıklayın."}
                    >
                      <Compass className="w-3 h-3 text-[#F26B6F] group-hover:animate-spin" />
                      <span>{e.title}</span>
                      <span className="text-[9px] opacity-75">
                        ({TYPE_LABELS[e.type as ItemType] || e.type})
                      </span>
                      {isExplicitlyLinked ? (
                        <button 
                          onClick={(evt) => {
                            evt.stopPropagation();
                            handleUnlinkEntity(e.id);
                          }}
                          className="hover:text-red-300 font-bold ml-1 text-xs"
                          title="Bağlantıyı Kaldır"
                        >
                          ×
                        </button>
                      ) : (
                        <button
                          onClick={async (event) => {
                            event.stopPropagation();
                            const currentLinks = activeChapter.links || [];
                            if (!currentLinks.includes(e.id)) {
                              await onUpdateItem({
                                ...activeChapter,
                                links: [...currentLinks, e.id]
                              });
                            }
                          }}
                          className="hover:text-[#F26B6F] font-mono text-[9px] border border-[#CFC5B4] dark:border-[#3A3A3A] px-1 rounded hover:bg-[#0E1C4F] dark:hover:bg-[#525252] dark:bg-[#525252] hover:text-white ml-1 transition-all font-bold"
                          title="Resmi olarak bölüme kancala"
                        >
                          + Kancala
                        </button>
                      )}
                    </span>
                  );
                })}
              </div>
            </div>

          </div>

          {/* RIGHT PANEL: Manual Todos & AI checkouts */}
          <div className="space-y-6">

            {/* Kanon: bölümde geçen maddeler ve tarih uyarıları (29 Eylül) */}
            <YazimPaneli metin={activeChapter.notes || ''} items={items} onMaddeAc={onMaddeAc} onAddItem={onAddItem} kaynakId={activeChapter.id} />
            
            {/* MANUAL TODOS - Kalan işler */}
            <div className="bg-[#F3EFE8] dark:bg-[#262626] border border-[#CFC5B4] dark:border-[#3A3A3A] p-5 rounded-xl paper-grain space-y-4">
              <div className="flex items-center gap-2 border-b border-[#CFC5B4]/50 dark:border-[#3A3A3A] pb-2">
                <ListTodo className="w-5 h-5 text-[#F26B6F]" />
                <h4 className="font-sans font-bold text-base text-[#0E1C4F] dark:text-[#ECECEA] tracking-tight">
                  Kalan İşler / Yapılacaklar
                </h4>
              </div>

              <div className="space-y-2 max-h-[160px] overflow-y-auto">
                {(activeChapter.metadata?.chapterTodos || []).map((todo, idx) => {
                  const isChecked = todo.startsWith('[x] ');
                  const text = todo.replace('[ ] ', '').replace('[x] ', '');
                  
                  return (
                    <div key={idx} className="flex items-center justify-between text-xs p-1">
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleTodo(idx)}
                          className="rounded border-[#CFC5B4] dark:border-[#3A3A3A] text-[#F26B6F] focus:ring-[#F26B6F]"
                        />
                        <span className={`text-stone-700 dark:text-[#ECECEA] ${isChecked ? 'line-through opacity-55' : ''}`}>
                          {text}
                        </span>
                      </div>
                      <button onClick={() => handleDeleteTodo(idx)} className="text-red-500 dark:text-[#F7A3A6] hover:underline">
                        Sil
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="flex gap-1.5 pt-1">
                <input
                  type="text"
                  placeholder="Görev satırı..."
                  value={newTodoText}
                  onChange={(e) => setNewTodoText(e.target.value)}
                  className="flex-1 text-xs bg-white dark:bg-[#2F2F2F] border border-[#CFC5B4] dark:border-[#3A3A3A] rounded p-1.5"
                  onKeyDown={(e) => { if (e.key === 'Enter') handleAddTodo(); }}
                />
                <button
                  onClick={handleAddTodo}
                  className="px-3 bg-[#0E1C4F] dark:bg-[#525252] text-white text-xs rounded hover:opacity-90"
                >
                  Ekle
                </button>
              </div>
            </div>

            {/* Link varlık kancası */}
            <div className="bg-[#F3EFE8] dark:bg-[#262626] border border-[#CFC5B4] dark:border-[#3A3A3A] p-5 rounded-xl space-y-3 w-full overflow-hidden box-border">
              <h4 className="font-sans font-bold text-sm text-[#0E1C4F] dark:text-[#ECECEA] truncate tracking-tight">
                Bölüme Karakter/Yer Kancala
              </h4>
              <div className="flex flex-col sm:flex-row gap-2 w-full">
                <select
                  value={selectedEntityId}
                  onChange={(e) => setSelectedEntityId(e.target.value)}
                  className="flex-1 text-xs bg-white dark:bg-[#2F2F2F] text-[#0E1C4F] dark:text-[#ECECEA] border border-[#CFC5B4] dark:border-[#3A3A3A] rounded p-2 min-w-0 max-w-full truncate"
                >
                  <option value="">Varlık Seçin...</option>
                  {entities.filter(e => !(activeChapter.links || []).includes(e.id)).map(e => (
                    <option key={e.id} value={e.id}>
                      {e.title} ({TYPE_LABELS[e.type as ItemType] || e.type})
                    </option>
                  ))}
                </select>
                <button
                  onClick={handleLinkEntity}
                  disabled={!selectedEntityId}
                  className="px-3.5 py-2 bg-[#0E1C4F] hover:bg-slate-800 dark:bg-[#F26B6F] dark:hover:bg-[#b04046] text-white dark:text-[#1C1C1C] text-xs font-bold rounded-lg cursor-pointer transition-colors shrink-0"
                >
                  Kancala
                </button>
              </div>

              {/* Dismissed list for un-dismissing */}
              {activeChapter.metadata?.dismissedSuggestions?.length > 0 && (
                <div className="pt-2.5 border-t border-[#CFC5B4]/40 dark:border-[#3A3A3A] space-y-1">
                  <span className="text-[10px] font-mono text-[#C23B40] dark:text-[#F26B6F] uppercase font-bold tracking-wider block">Yoksayılan Öneriler:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {activeChapter.metadata.dismissedSuggestions.map((name: string) => (
                      <span 
                        key={name}
                        className="inline-flex items-center gap-1.5 text-[10px] bg-white dark:bg-stone-900 text-[#0E1C4F] dark:text-[#B8B6B2] border border-[#CFC5B4]/50 dark:border-stone-800 px-2 py-0.5 rounded-md shadow-3xs"
                      >
                        <span>{name}</span>
                        <button
                          type="button"
                          onClick={async () => {
                            const dismissed = activeChapter.metadata?.dismissedSuggestions || [];
                            await onUpdateItem({
                              ...activeChapter,
                              metadata: {
                                ...activeChapter.metadata,
                                dismissedSuggestions: dismissed.filter((n: string) => n !== name)
                              }
                            });
                          }}
                          className="text-stone-500 dark:text-stone-400 hover:text-red-500 dark:hover:text-[#F7A3A6] font-bold ml-1 transition-colors cursor-pointer text-xs"
                          title="Öneriyi Geri Al (Yoksaymayı Kaldır)"
                        >
                          ✕
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

          </div>

        </div>
      )}

    </div>
  );
}
