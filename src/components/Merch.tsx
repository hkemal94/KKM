import React, { useState, useMemo } from 'react';
import { ShoppingBag, Sparkles, FolderDot, ChevronRight, ChevronLeft, ChevronDown, Image, Plus, Layers, Check, Trash2, Edit3 } from 'lucide-react';
import { Item, ItemType, AreaType } from '../types';
import { hazirFotosuz, merchYedekGorseli } from '../lib/gorselSecimi';
import { useGorselSurumu } from '../lib/gorselOnbellek';
import { compressImageBase64 } from '../lib/imageCompressor';
import { SayfaBasi } from './kabuk/SayfaBasi';
import { DropKunyesi } from './DropKunyesi';
import { SayfaRayi, type RayBolumu } from './SayfaRayi';
import { markaYapisi, KURUM_ALANI } from '../lib/markaYapisi';
import { KurumOzeti } from './marka/KurumOzeti';
import { MerchPano } from './merch/MerchPano';
import { AsamaYapilacaklari } from './merch/AsamaYapilacaklari';
import { DropKarti } from './merch/DropKarti';
import { CANVA_ALANI, canvaBaglantisi } from '../lib/dropAsamasi';
import { dropTarihi } from '../lib/takvim';


/** Merch ekranının bölümleri — bunlar sekme, kaydırma değil */
// Arşiv kalır (Kemal, 1 Ekim): işi biten droplar arşive geçer, bir gün
// devamı gelebilir. Temizlik kartı arşivdeki drop / ürünü silmez.
// Genel bakış kalktı (2 Aralık, Kemal): açılış droplar; her drop bir kart.
const RAY_BOLUMLERI: RayBolumu[] = [
  { id: 'droplar', label: 'Droplar' },
  { id: 'pano', label: 'Pano' },
  { id: 'urunler', label: 'Ürünler' },
  { id: 'arsiv', label: 'Arşiv' }
];

interface MerchProps {
  items: Item[];
  activeItemId?: string | null;
  onSelectItem: (itemId: string | null) => void;
  onUpdateItem: (item: Item) => Promise<void>;
  onDeleteItem: (itemId: string) => Promise<void>;
  onAddItem: (item: Omit<Item, 'id' | 'createdAt' | 'updatedAt' | 'userId'>) => Promise<void>;
  /** Kurumun viki sayfasına gitmek için (kanon kutusu) */
  onSelectArea?: (area: AreaType, itemId?: string) => void;
}

/** "Son eklenenler" satırındaki tür etiketi (2 Aralık: ham "[merch_urun]" yerine) */
const MERCH_TUR_ADI: Partial<Record<string, string>> = { drop: 'Drop', merch_urun: 'Ürün' };

export default function Merch({
  items: hamItems,
  activeItemId,
  onSelectItem,
  onUpdateItem,
  onDeleteItem,
  onAddItem,
  onSelectArea
}: MerchProps) {
  useGorselSurumu(); // galeri görselleri çözülünce yenilenir (21 Ekim)
  // Hazır internet fotoğrafları gösterilmez (29 Eylül); görseli olmayan
  // drop/ürüne kurumun arması konur (merchYedekGorseli).
  const items = useMemo(() => hamItems.map(hazirFotosuz), [hamItems]);
  const kapak = (i: Item) => (i.images && i.images[0]) || merchYedekGorseli(i, items);
  const [activeTab, setActiveTab] = useState<'pano' | 'droplar' | 'urunler' | 'arsiv'>('droplar');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [archiveConfirmId, setArchiveConfirmId] = useState<string | null>(null);
  
  const [isAiOneriOpen, setIsAiOneriOpen] = useState(true);

  // Creation State
  const [showCreateForm, setShowCreateForm] = useState<ItemType | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [selectedParentId, setSelectedParentId] = useState(''); // themeId for drops, dropId for products
  const [newVariantColor, setNewVariantColor] = useState('');
  const [newCategory, setNewCategory] = useState('giyim');
  const [createFormBrandId, setCreateFormBrandId] = useState('');
  /** Drop'un evrendeki kurumu (isteğe bağlı) — bkz. markaYapisi.dropBaglari */
  const [createFormKurumId, setCreateFormKurumId] = useState('');

  // Local State for active item inputs to prevent re-render cursor jumping
  const [localNotes, setLocalNotes] = useState('');
  const [localEditionNotes, setLocalEditionNotes] = useState('');
  const [localVariantColor, setLocalVariantColor] = useState('');
  const [localCategory, setLocalCategory] = useState('');

  // Gallery Active Image Index state
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  // Active workspace detail tab & fullscreen lookbook presentation mode
  const [activeDetailTab, setActiveDetailTab] = useState<'vitrin' | 'editor'>('vitrin');
  const [isFullScreenBrochure, setIsFullScreenBrochure] = useState(false);

  // Collapsed states for drop categories under catalog
  const [collapsedDrops, setCollapsedDrops] = useState<Record<string, boolean>>({});

  // Editing State
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editBrandId, setEditBrandId] = useState('');
  const [editKurumId, setEditKurumId] = useState('');
  const [editParentId, setEditParentId] = useState(''); // themeId for drops, dropId for products
  const [editNotes, setEditNotes] = useState('');
  const [editVariantColor, setEditVariantColor] = useState('');
  const [editCategory, setEditCategory] = useState('giyim');
  const [editPriority, setEditPriority] = useState('orta');
  const [editStatus, setEditStatus] = useState('');
  /** Canva tahtası / dosya bağlantısı (metadata.canvaTasarim; yalnız Kaydet'le yazılır) */
  const [editCanva, setEditCanva] = useState('');

  const startEditing = () => {
    if (!activeItem) return;
    setActiveDetailTab('editor');
    setEditTitle(activeItem.title);
    setEditBrandId(activeItem.metadata?.brandId || '');
    setEditKurumId((activeItem.metadata as any)?.[KURUM_ALANI] || '');
    setEditParentId(activeItem.type === 'drop' ? (activeItem.metadata?.themeId || '') : (activeItem.metadata?.dropId || ''));
    setEditNotes(activeItem.notes || '');
    setEditVariantColor(activeItem.metadata?.variantColor || '');
    setEditCategory(activeItem.metadata?.category || 'giyim');
    setEditPriority(activeItem.priority || 'orta');
    setEditStatus(activeItem.status || '');
    setEditCanva(canvaBaglantisi(activeItem));
    setIsEditing(true);
  };

  const handleSaveEdit = async () => {
    if (!activeItem) return;
    
    // Prepare updated activeItem metadata
    const updatedMetadata = { 
      ...(activeItem.metadata || {}),
      brandId: editBrandId,
      notes: editNotes,
    };
    // Canva bağlantısı: boşsa anahtar silinir (undefined yazılmaz)
    if (editCanva.trim()) (updatedMetadata as any)[CANVA_ALANI] = editCanva.trim();
    else delete (updatedMetadata as any)[CANVA_ALANI];
    
    if (activeItem.type === 'drop') {
      // Kurum bağı: seçilmediyse anahtar silinir (undefined yazılmaz)
      if (editKurumId) (updatedMetadata as any)[KURUM_ALANI] = editKurumId;
      else delete (updatedMetadata as any)[KURUM_ALANI];
      updatedMetadata.themeId = editParentId;
      const parentTheme = items.find(t => t.id === editParentId);
      if (parentTheme) {
        updatedMetadata.brandId = parentTheme.metadata?.brandId || editBrandId;
      }
    } else if (activeItem.type === 'merch_urun') {
      updatedMetadata.dropId = editParentId;
      updatedMetadata.variantColor = editVariantColor;
      updatedMetadata.category = editCategory;
      const parentDrop = items.find(d => d.id === editParentId);
      if (parentDrop) {
        updatedMetadata.brandId = parentDrop.metadata?.brandId || editBrandId;
      }
    }
    
    const updatedItem = {
      ...activeItem,
      title: editTitle,
      notes: editNotes,
      priority: editPriority,
      status: editStatus,
      metadata: updatedMetadata
    };
    
    // Save activeItem
    await onUpdateItem(updatedItem);
    
    // Cascade if Drop
    if (activeItem.type === 'drop') {
      const childProducts = items.filter(p => p.area === 'merch' && p.type === 'merch_urun' && p.metadata?.dropId === activeItem.id);
      for (const p of childProducts) {
        await onUpdateItem({
          ...p,
          metadata: { ...p.metadata, brandId: updatedMetadata.brandId }
        });
      }
    }
    
    // Sync local states to match
    setLocalNotes(editNotes);
    setLocalEditionNotes(updatedMetadata.editionNotes || '');
    setLocalVariantColor(updatedMetadata.variantColor || '');
    setLocalCategory(updatedMetadata.category || 'giyim');
    
    setIsEditing(false);
  };

  // AI Merchandise Recommendation states

  /*
   * Marka yapısı (7. madde, adım 3).
   *
   * Satan tek marka var: Kems Company. Eskiden buradaki "Marka" süzgeci
   * kulüpleri de marka sayıyordu. Artık:
   *   - `brands`   → yalnız gerçek marka(lar). Drop'un brandId'si buradan.
   *   - `kurumlar` → kurgu içi kurumlar. Drop'un kurumId'si buradan.
   *   - Üstteki süzgeç kuruma göre: Tümü / Kurumsuz / her kurum.
   * Ürün kurumunu kendi drop'undan alır.
   */
  const yapi = useMemo(() => markaYapisi(items), [items]);
  const brands = useMemo(
    () => [yapi.anaMarka, ...yapi.digerMarkalar].filter((b): b is Item => !!b),
    [yapi]
  );
  const kurumlar = yapi.kurumlar;
  const KURUMSUZ = '__kurumsuz';
  const [seciliKurum, setSeciliKurum] = useState<string>('all');

  /** Kaydın kurumu: drop'ta kendi alanı, üründe drop'unun alanı */
  const kurumuNe = (i: Item): string => {
    const m = i.metadata as any;
    if (i.type === 'drop') return m?.[KURUM_ALANI] || '';
    const drop = items.find(d => d.id === m?.dropId);
    return (drop?.metadata as any)?.[KURUM_ALANI] || '';
  };
  const kurumaUyar = (i: Item) => {
    if (seciliKurum === 'all') return true;
    const k = kurumuNe(i);
    return seciliKurum === KURUMSUZ ? !k : k === seciliKurum;
  };

  React.useEffect(() => {
    if (showCreateForm) {
      setCreateFormBrandId(brands[0]?.id || '');
      setCreateFormKurumId(seciliKurum !== 'all' && seciliKurum !== KURUMSUZ ? seciliKurum : '');
    } else {
      setCreateFormBrandId('');
      setCreateFormKurumId('');
    }
  }, [showCreateForm, seciliKurum, brands]);

  // Synchronize local edit states with currently selected active item
  React.useEffect(() => {
    setIsEditing(false);
    setDeleteConfirmId(null);
    setArchiveConfirmId(null);
    setActiveImageIdx(0);
    setActiveDetailTab('vitrin');
    setIsFullScreenBrochure(false);
    
    const activeObj = items.find(i => i.id === activeItemId);
    if (activeObj) {
      setLocalNotes(activeObj.notes || '');
      setLocalEditionNotes(activeObj.metadata?.editionNotes || '');
      setLocalVariantColor(activeObj.metadata?.variantColor || '');
      setLocalCategory(activeObj.metadata?.category || 'giyim');
    } else {
      setLocalNotes('');
      setLocalEditionNotes('');
      setLocalVariantColor('');
      setLocalCategory('');
    }
  }, [activeItemId]);

  // Compute local changes state for activeItem details
  const hasLocalChanges = useMemo(() => {
    const activeObj = items.find(i => i.id === activeItemId);
    if (!activeObj) return false;
    return localNotes !== (activeObj.notes || '') ||
           localEditionNotes !== (activeObj.metadata?.editionNotes || '') ||
           localVariantColor !== (activeObj.metadata?.variantColor || '') ||
           localCategory !== (activeObj.metadata?.category || 'giyim');
  }, [activeItemId, items, localNotes, localEditionNotes, localVariantColor, localCategory]);

  const handleSaveLocalChanges = async () => {
    const activeObj = items.find(i => i.id === activeItemId);
    if (!activeObj) return;
    
    const updatedMetadata = {
      ...(activeObj.metadata || {}),
      editionNotes: localEditionNotes,
      variantColor: localVariantColor,
      category: localCategory
    };
    
    const updatedItem = {
      ...activeObj,
      notes: localNotes,
      metadata: updatedMetadata
    };
    
    await onUpdateItem(updatedItem);
  };

  // Mapping duplicate drop IDs to primary drop IDs for seamless product and progress merging
  const dropIdMapping = useMemo(() => {
    const rawDrops = items.filter(i => i.area === 'merch' && i.type === 'drop');
    const mapping: Record<string, string> = {};
    const titleToPrimaryId: Record<string, string> = {};

    rawDrops.forEach(drop => {
      const key = drop.title.trim().toLowerCase();
      if (!titleToPrimaryId[key]) {
        titleToPrimaryId[key] = drop.id;
      }
    });

    rawDrops.forEach(drop => {
      const key = drop.title.trim().toLowerCase();
      mapping[drop.id] = titleToPrimaryId[key];
    });

    return mapping;
  }, [items]);

  // Sub-items computation with automatic deduplication by lowercased title to enforce exactly 1 drop = 1 unique record
  const activeDrops = useMemo(() => {
    const rawDrops = items.filter(i => i.area === 'merch' && i.type === 'drop' && !i.archived);
    const uniqueMap = new Map<string, Item>();
    rawDrops.forEach(drop => {
      const key = drop.title.trim().toLowerCase();
      if (!uniqueMap.has(key)) {
        uniqueMap.set(key, drop);
      } else {
        const existing = uniqueMap.get(key)!;
        if (existing.isProposal && !drop.isProposal) {
          uniqueMap.set(key, drop);
        }
      }
    });
    const uniqueList = Array.from(uniqueMap.values());
    return uniqueList.filter(kurumaUyar);
  }, [items, seciliKurum]);

  const archivedDrops = useMemo(() => {
    const rawDrops = items.filter(i => i.area === 'merch' && i.type === 'drop' && i.archived);
    const uniqueMap = new Map<string, Item>();
    rawDrops.forEach(drop => {
      const key = drop.title.trim().toLowerCase();
      if (!uniqueMap.has(key)) {
        uniqueMap.set(key, drop);
      }
    });
    const uniqueList = Array.from(uniqueMap.values());
    return uniqueList.filter(kurumaUyar);
  }, [items, seciliKurum]);

  const products = useMemo(() => {
    const rawProducts = items.filter(i => i.area === 'merch' && i.type === 'merch_urun' && !i.archived);
    const mapped = rawProducts.map(p => {
      const originalDropId = p.metadata?.dropId || '';
      const primaryDropId = dropIdMapping[originalDropId] || originalDropId;
      return {
        ...p,
        metadata: {
          ...p.metadata,
          dropId: primaryDropId
        }
      };
    });
    return mapped.filter(kurumaUyar);
  }, [items, dropIdMapping, seciliKurum]);

  const activeItem = useMemo(() => {
    if (!activeItemId) return null;
    return items.find(i => i.id === activeItemId) || null;
  }, [activeItemId, items]);

  // Auto-flip drop status to "Satışta" and archive if all products are Satışta
  const triggerDropAutoArchiving = async (dropId: string) => {
    const drop = items.find(i => i.id === dropId);
    if (!drop || drop.archived) return;

    const primaryDropId = dropIdMapping[dropId] || dropId;
    const dropProducts = products.filter(p => p.metadata?.dropId === primaryDropId);
    if (dropProducts.length > 0 && dropProducts.every(p => p.status === 'Satışta')) {
      // Auto-flip and Archive drop
      await onUpdateItem({
        ...drop,
        status: 'Satışta',
        archived: true
      });
    }
  };

  // Create Tema, Drop, or Ürün
  const handleCreateMerch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !showCreateForm) return;

    const id = `merch_${Date.now()}`;
    // Zincir artık Marka → Drop → Ürün; drop'un ebeveyni doğrudan marka.
    const parentDrop = showCreateForm === 'merch_urun' ? items.find(d => d.id === selectedParentId) : null;
    const resolvedBrandId = createFormBrandId
      || (showCreateForm === 'drop'
        ? (brands[0]?.id || '')
        : (parentDrop?.metadata?.brandId || ''));

    const itemData: Omit<Item, 'id' | 'createdAt' | 'updatedAt' | 'userId'> = {
      title: newTitle,
      area: 'merch',
      type: showCreateForm,
      status: showCreateForm === 'drop' || showCreateForm === 'merch_urun' ? 'Konsept' : 'Çalışılıyor',
      priority: 'orta',
      tags: ['merch', showCreateForm],
      links: selectedParentId ? [selectedParentId] : [],
      notes: newNotes,
      images: showCreateForm === 'drop'
        ? [] 
        : showCreateForm === 'merch_urun'
        ? []
        : [],
      isProposal: false,
      archived: false,
      metadata: {
        brandId: resolvedBrandId,
        // Kurum yalnız drop'ta tutulur; boşsa anahtar hiç yazılmaz (Firestore)
        ...(showCreateForm === 'drop' && createFormKurumId ? { [KURUM_ALANI]: createFormKurumId } : {}),
        ...(showCreateForm === 'drop' ? {
          editionCount: 1,
          editionNotes: "1. Edisyon başlangıcı."
        } : {}),
        ...(showCreateForm === 'merch_urun' ? {
          dropId: selectedParentId,
          variantColor: newVariantColor,
          category: newCategory
        } : {})
      }
    };

    await onAddItem(itemData);
    setNewTitle('');
    setNewNotes('');
    setSelectedParentId('');
    setNewVariantColor('');
    setShowCreateForm(null);
    onSelectItem(id);
  };

  const handleUpdateProductStatus = async (p: Item, status: string) => {
    await onUpdateItem({ ...p, status });
    if (p.metadata?.dropId) {
      // check if all products are sold -> archives drop
      await triggerDropAutoArchiving(p.metadata.dropId);
    }
  };

  return (
    <div className="space-y-6">
      
      <SayfaRayi
        baslik="Merch"
        bolumler={RAY_BOLUMLERI}
        aktifId={activeTab}
        onSec={id => { setActiveTab(id as typeof activeTab); onSelectItem(null); }}
      />

      {/* Sade başlık (1 Ekim, K-2) */}
      <SayfaBasi baslik="Merch">
          {/* Brand select filter (Rule 4) */}
          <div className="flex items-center bg-[#F3EFE8] dark:bg-[#262626] border border-[#CFC5B4] dark:border-[#3A3A3A] rounded-lg p-1.5">
            <span className="text-[11px] font-mono font-bold uppercase text-[#6A5E4C] dark:text-[#B8B6B2] px-2">Kurum:</span>
            <select
              value={seciliKurum}
              onChange={(e) => setSeciliKurum(e.target.value)}
              className="bg-transparent text-xs font-serif font-bold py-0.5 outline-hidden border-none text-[#0E1C4F] dark:text-[#ECECEA] cursor-pointer"
              title="Satan her zaman Kems Company. Burada ürünün evrende hangi kurumdan geldiğine göre süzülür."
            >
              <option value="all" className="bg-[#F3EFE8] dark:bg-[#262626] text-[#0E1C4F] dark:text-white">Tümü</option>
              <option value={KURUMSUZ} className="bg-[#F3EFE8] dark:bg-[#262626] text-[#0E1C4F] dark:text-white">Kurumsuz ({brands[0]?.title || 'marka'})</option>
              {kurumlar.map(k => (
                <option key={k.id} value={k.id} className="bg-[#F3EFE8] dark:bg-[#262626] text-[#0E1C4F] dark:text-white">{k.title}</option>
              ))}
            </select>
          </div>

          {/* Sekmeler sayfa rayında (masaüstünde solda, telefonda üstte) — burada tekrar edilmez */}
      </SayfaBasi>

      {/* PANO (Paket 5): Konsept → Tasarım → Üretim → Satışta */}
      {activeTab === 'pano' && !activeItem && (
        <MerchPano
          urunler={products.filter(kurumaUyar)}
          items={items}
          kapak={kapak}
          onUpdateItem={onUpdateItem}
          onAddItem={onAddItem}
          onAc={id => { onSelectItem(id); setActiveTab('urunler'); }}
        />
      )}

      {/* DROPLAR: her drop bir kart (2 Aralık, Kemal; KKM gezisi 22. not) */}
      {activeTab === 'droplar' && !activeItem && (
        <div className="space-y-3 animate-in fade-in duration-200">
          <div className="flex flex-wrap justify-between items-center gap-2">
            <p className="text-[11px] text-[#6A5E4C] dark:text-[#B8B6B2] leading-snug">
              {activeDrops.length} drop · aşama kayıttaki durumdan okunur: Konsept = Fikir, Tasarım = Teknik çizim, Üretim = Fotoğraf, Satışta = Numune
            </p>
            <button
              onClick={() => setShowCreateForm('drop')}
              className="text-xs bg-[#0E1C4F] dark:bg-[#525252] text-[#F3EFE8] px-3 py-1.5 rounded-lg hover:opacity-90 transition-all cursor-pointer"
            >
              + Yeni drop
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 items-start">
            {activeDrops.map(d => (
              <DropKarti
                key={d.id}
                drop={d}
                kurumAdi={kurumlar.find(k => k.id === kurumuNe(d))?.title || ''}
                urunler={products.filter(p => p.metadata?.dropId === d.id)}
                onAc={onSelectItem}
                onUrunEkle={() => { setShowCreateForm('merch_urun'); setSelectedParentId(d.id); }}
              />
            ))}
          </div>
          {activeDrops.length === 0 && (
            <p className="text-xs text-[#6A5E4C] dark:text-[#B8B6B2] italic">Bu süzgeçte drop yok.</p>
          )}
        </div>
      )}

      {/* VIEW 4: ÜRÜNLER TAB */}
      {activeTab === 'urunler' && !activeItem && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="flex justify-between items-center pb-2 border-b border-[#CFC5B4]/50 dark:border-[#3A3A3A]">
            <h3 className="font-sans font-bold text-lg text-[#0E1C4F] dark:text-[#ECECEA] tracking-tight">
              Bütün ürünler ({products.length})
            </h3>
            <button
              onClick={() => setShowCreateForm('merch_urun')}
              className="text-xs font-mono bg-[#0E1C4F] dark:bg-[#525252] text-[#F3EFE8] px-3 py-1.5 rounded-lg hover:opacity-90 transition-all cursor-pointer"
            >
              + Ürün ekle
            </button>
          </div>

          {/* Categorized by Drops */}
          <div className="space-y-8">
            {activeDrops.map(drop => {
              const dropProducts = products.filter(p => p.metadata?.dropId === drop.id);
              if (dropProducts.length === 0) return null; // Only show drops that have products
              const isCollapsed = collapsedDrops[drop.id];
              return (
                <div key={drop.id} className="bg-[#FAF8F5]/60 dark:bg-[#2F2F2F]/20 border border-[#CFC5B4] dark:border-[#3A3A3A] rounded-xl p-5 space-y-4 shadow-xs">
                  <div className="flex justify-between items-center pb-2 border-b border-[#CFC5B4]/30 dark:border-[#3A3A3A]">
                    <div 
                      className="flex items-center gap-2 cursor-pointer select-none group"
                      onClick={() => {
                        setCollapsedDrops(prev => ({
                          ...prev,
                          [drop.id]: !prev[drop.id]
                        }));
                      }}
                    >
                      {isCollapsed ? (
                        <ChevronRight className="w-4 h-4 text-[#F26B6F] transition-transform" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-[#F26B6F] transition-transform" />
                      )}
                      <FolderDot className="w-4 h-4 text-[#F26B6F]" />
                      <h4 className="font-sans font-bold text-base text-[#0E1C4F] dark:text-[#ECECEA] group-hover:text-[#F26B6F] transition-colors tracking-tight">
                        {drop.title}
                      </h4>
                      <span className="text-[10px] font-mono bg-[#F26B6F]/10 text-[#C23B40] dark:text-[#F26B6F] px-2 py-0.5 rounded-sm font-bold">
                        {dropProducts.length} Ürün
                      </span>
                    </div>
                    <button
                      onClick={() => { setShowCreateForm('merch_urun'); setSelectedParentId(drop.id); }}
                      className="text-xs font-mono text-[#C23B40] dark:text-[#F26B6F] hover:underline cursor-pointer"
                    >
                      + Bu drop'a ürün ekle
                    </button>
                  </div>
                  
                  {!isCollapsed && (
                    <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4 animate-in fade-in duration-200">
                      {dropProducts.map(p => (
                        <div 
                          key={p.id}
                          onClick={() => onSelectItem(p.id)}
                          className="group bg-[#F3EFE8] dark:bg-[#262626] border border-[#CFC5B4] dark:border-[#3A3A3A] rounded-xl overflow-hidden cursor-pointer hover:border-[#F26B6F] transition-all archive-shadow p-3.5 space-y-3"
                        >
                          <div className="h-32 bg-stone-100 rounded-lg overflow-hidden relative">
                            {kapak(p) ? (
                              <img src={kapak(p)} alt={p.title} className="w-full h-full object-contain p-2" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center bg-stone-200 dark:bg-[#3A3A3A]">
                                <ShoppingBag className="w-8 h-8 text-stone-500 dark:text-stone-400" />
                              </div>
                            )}
                            <span className="absolute top-2 right-2 text-[11px] font-mono bg-[#0E1C4F] dark:bg-[#525252] text-white px-1.5 py-0.5 rounded capitalize">
                              {p.metadata?.category || 'Ürün'}
                            </span>
                          </div>

                          <div className="space-y-1">
                            <div className="flex justify-between items-center text-[10px] font-mono">
                              <span className="uppercase text-[#C23B40] dark:text-[#F26B6F] font-bold">
                                {p.status}
                              </span>
                              {p.isProposal && (
                                <span className="bg-red-600 text-white px-1 py-0.5 rounded text-[8px] uppercase font-bold animate-pulse shrink-0">
                                  Öneri
                                </span>
                              )}
                            </div>
                            <div className="flex justify-between items-center gap-1.5">
                              <h4 className="font-sans font-bold text-sm text-[#0E1C4F] dark:text-[#ECECEA] line-clamp-1 group-hover:text-[#F26B6F] flex-1 tracking-tight">
                                {p.title}
                              </h4>
                              <button 
                                onClick={(e) => { e.stopPropagation(); onSelectItem(p.id); setTimeout(() => startEditing(), 100); }}
                                className="text-[#6A5E4C] dark:text-[#B8B6B2] hover:text-[#F26B6F] p-0.5 rounded transition-colors cursor-pointer shrink-0"
                                title="Düzenle"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            {p.metadata?.variantColor && (
                              <span className="text-[10px] font-mono text-[#6A5E4C] dark:text-[#B8B6B2]">
                                Renk: {p.metadata.variantColor}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Unassigned / Other Products */}
            {products.filter(p => !p.metadata?.dropId).length > 0 && (
              <div className="bg-[#FAF8F5]/60 dark:bg-[#2F2F2F]/20 border border-[#CFC5B4] dark:border-[#3A3A3A] rounded-xl p-5 space-y-4 shadow-xs">
                <div className="flex justify-between items-center pb-2 border-b border-[#CFC5B4]/30 dark:border-[#3A3A3A]">
                  <div 
                    className="flex items-center gap-2 cursor-pointer select-none group"
                    onClick={() => {
                      setCollapsedDrops(prev => ({
                        ...prev,
                        unassigned: !prev.unassigned
                      }));
                    }}
                  >
                    {collapsedDrops['unassigned'] ? (
                      <ChevronRight className="w-4 h-4 text-stone-500 dark:text-stone-400 transition-transform" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-stone-500 dark:text-stone-400 transition-transform" />
                    )}
                    <FolderDot className="w-4 h-4 text-stone-500 dark:text-stone-400" />
                    <h4 className="font-sans font-bold text-base text-[#0E1C4F] dark:text-[#ECECEA] group-hover:text-[#F26B6F] transition-colors tracking-tight">
                      Drop'a bağlı olmayan ürünler
                    </h4>
                    <span className="text-[10px] font-mono bg-stone-200 dark:bg-[#3A3A3A] text-stone-700 dark:text-[#ECECEA] px-2 py-0.5 rounded-sm font-bold">
                      {products.filter(p => !p.metadata?.dropId).length} Ürün
                    </span>
                  </div>
                </div>
                
                {!collapsedDrops['unassigned'] && (
                  <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4 animate-in fade-in duration-200">
                    {products.filter(p => !p.metadata?.dropId).map(p => (
                      <div 
                        key={p.id}
                        onClick={() => onSelectItem(p.id)}
                        className="group bg-[#F3EFE8] dark:bg-[#262626] border border-[#CFC5B4] dark:border-[#3A3A3A] rounded-xl overflow-hidden cursor-pointer hover:border-[#F26B6F] transition-all archive-shadow p-3.5 space-y-3"
                      >
                        <div className="h-32 bg-stone-100 rounded-lg overflow-hidden relative">
                          {kapak(p) ? (
                            <img src={kapak(p)} alt={p.title} className="w-full h-full object-contain p-2" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-stone-200 dark:bg-[#3A3A3A]">
                              <ShoppingBag className="w-8 h-8 text-stone-500 dark:text-stone-400" />
                            </div>
                          )}
                          <span className="absolute top-2 right-2 text-[11px] font-mono bg-[#0E1C4F] dark:bg-[#525252] text-white px-1.5 py-0.5 rounded capitalize">
                            {p.metadata?.category || 'Ürün'}
                          </span>
                        </div>

                        <div className="space-y-1">
                          <div className="flex justify-between items-center text-[10px] font-mono">
                            <span className="uppercase text-[#C23B40] dark:text-[#F26B6F] font-bold">
                              {p.status}
                            </span>
                          </div>
                          <div className="flex justify-between items-center gap-1.5">
                            <h4 className="font-sans font-bold text-sm text-[#0E1C4F] dark:text-[#ECECEA] line-clamp-1 group-hover:text-[#F26B6F] flex-1 tracking-tight">
                              {p.title}
                            </h4>
                            <button 
                              onClick={(e) => { e.stopPropagation(); onSelectItem(p.id); setTimeout(() => startEditing(), 100); }}
                              className="text-[#6A5E4C] dark:text-[#B8B6B2] hover:text-[#F26B6F] p-0.5 rounded transition-colors cursor-pointer shrink-0"
                              title="Düzenle"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          {p.metadata?.variantColor && (
                            <span className="text-[10px] font-mono text-[#6A5E4C] dark:text-[#B8B6B2]">
                              Renk: {p.metadata.variantColor}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
            
            {products.length === 0 && (
              <p className="text-xs text-[#6A5E4C] dark:text-[#B8B6B2] italic">Sistemde henüz kayıtlı ürün bulunmuyor.</p>
            )}
          </div>
        </div>
      )}

      {/* ARŞİV: işi biten droplar (Merch arşivi istisnası, 1 Ekim) */}
      {activeTab === 'arsiv' && !activeItem && (
        <div className="space-y-3 animate-in fade-in duration-200">
          <p className="text-[11px] text-[#6A5E4C] dark:text-[#B8B6B2]">
            Arşivdeki droplar ({archivedDrops.length}) · işi biten drop burada durur, devamı gelirse arşivden çıkar.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 items-start">
            {archivedDrops.map(d => (
              <DropKarti
                key={d.id}
                drop={d}
                kurumAdi={kurumlar.find(k => k.id === kurumuNe(d))?.title || ''}
                urunler={items.filter(p => p.area === 'merch' && p.type === 'merch_urun' && (dropIdMapping[p.metadata?.dropId || ''] || p.metadata?.dropId) === d.id)}
                onAc={onSelectItem}
                onArsivdenCikar={() => void onUpdateItem({ ...d, archived: false })}
              />
            ))}
          </div>
          {archivedDrops.length === 0 && (
            <p className="text-xs text-[#6A5E4C] dark:text-[#B8B6B2] italic">Arşivde drop yok.</p>
          )}
        </div>
      )}

      {/* Render Brochure/Showcase/Lookbook mode for Active Item */}
      {(() => {
        if (!activeItem) return null;
        const isDrop = activeItem.type === 'drop';
        const activeProducts = products.filter(p => p.metadata?.dropId === activeItem.id);
        const brandName = brands.find(b => b.id === activeItem.metadata?.brandId)?.title || "Kems Company";

        (globalThis as any).renderBrochureView = () => {
          return (
            <div className="space-y-8 animate-in fade-in duration-300">
              {/* A beautiful lookbook hero header */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                
                {/* Left: Beautiful large image with gallery controls */}
                <div className="lg:col-span-6 space-y-4">
                  <div className="aspect-square bg-stone-100 dark:bg-stone-900 rounded-2xl overflow-hidden relative border border-[#CFC5B4]/60 dark:border-[#3A3A3A] flex items-center justify-center group/showcase shadow-md">
                    {activeItem.images && activeItem.images.length > 0 ? (
                      <>
                        <img 
                          src={activeItem.images[Math.min(activeImageIdx, activeItem.images.length - 1)] || activeItem.images[0]} 
                          alt={activeItem.title} 
                          className="w-full h-full object-cover transition-all duration-300" 
                        />
                        
                        {/* Gallery Navigation overlay */}
                        {activeItem.images.length > 1 && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveImageIdx(prev => (prev - 1 + activeItem.images.length) % activeItem.images.length);
                              }}
                              className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/95 dark:bg-[#262626]/95 border border-[#CFC5B4] dark:border-[#3A3A3A] text-[#0E1C4F] dark:text-[#ECECEA] flex items-center justify-center hover:bg-[#F26B6F] hover:text-white dark:hover:text-[#1C1C1C] transition-all cursor-pointer opacity-100 lg:opacity-0 lg:group-hover/showcase:opacity-100 shadow-md z-10"
                              aria-label="Önceki Görsel"
                              title="Önceki Görsel"
                            >
                              <ChevronLeft className="w-5 h-5" />
                            </button>
                            
                            <button
                              type="button"
                              onClick={() => {
                                setActiveImageIdx(prev => (prev + 1) % activeItem.images.length);
                              }}
                              className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/95 dark:bg-[#262626]/95 border border-[#CFC5B4] dark:border-[#3A3A3A] text-[#0E1C4F] dark:text-[#ECECEA] flex items-center justify-center hover:bg-[#F26B6F] hover:text-white dark:hover:text-[#1C1C1C] transition-all cursor-pointer opacity-100 lg:opacity-0 lg:group-hover/showcase:opacity-100 shadow-md z-10"
                              aria-label="Sonraki Görsel"
                              title="Sonraki Görsel"
                            >
                              <ChevronRight className="w-5 h-5" />
                            </button>
                            
                            {/* Bottom pill indicator */}
                            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-[#0E1C4F]/80 dark:bg-stone-900/80 backdrop-blur-xs text-white font-mono text-[10px] px-3 py-1 rounded-full border border-white/10 shadow-sm">
                              {Math.min(activeImageIdx, activeItem.images.length - 1) + 1} / {activeItem.images.length}
                            </div>
                          </>
                        )}
                      </>
                    ) : (
                      kapak(activeItem) ? (
                        // Görsel yok: kurumun arması (Canva) — hazır fotoğraf değil
                        <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-10 bg-[#F3EFE8]">
                          <img src={kapak(activeItem)} alt="" className="max-h-[70%] object-contain" />
                          <p className="text-[11px] text-stone-500 dark:text-[#B8B6B2] font-mono">Bu drop'un kendi görseli yok · kurum arması gösteriliyor</p>
                        </div>
                      ) : (
                      <div className="text-center p-8 space-y-3">
                        <Image className="w-16 h-16 mx-auto text-stone-300 dark:text-[#908E8A]" />
                        <p className="text-sm text-stone-500 dark:text-stone-400 font-mono">Görsel yok.</p>
                      </div>
                      )
                    )}
                  </div>

                  {/* Thumbnails */}
                  {activeItem.images && activeItem.images.length > 1 && (
                    <div className="flex gap-2 overflow-x-auto py-1">
                      {activeItem.images.map((img, idx) => {
                        const isSelected = idx === Math.min(activeImageIdx, activeItem.images.length - 1);
                        return (
                          <button
                            type="button"
                            key={idx} 
                            onClick={() => setActiveImageIdx(idx)}
                            className={`relative w-20 h-20 border rounded-xl overflow-hidden shrink-0 cursor-pointer transition-all ${
                              isSelected 
                                ? 'border-[#F26B6F] ring-4 ring-[#F26B6F]/20 shadow-xs' 
                                : 'border-[#CFC5B4] dark:border-[#3A3A3A] hover:border-[#F26B6F]'
                            }`}
                          >
                            <img src={img} alt="thumbnail" className="w-full h-full object-cover" />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Right: Editorial Typography, Vision Block, and Collection Properties */}
                <div className="lg:col-span-6 space-y-6 text-left">
                  {/* Brand & Theme Header */}
                  <div className="border-b border-[#CFC5B4]/50 dark:border-[#3A3A3A] pb-4 space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono bg-[#F26B6F] text-white dark:text-[#1C1C1C] px-2.5 py-0.5 rounded font-bold uppercase tracking-wider">
                        {isDrop ? 'Drop' : 'Ürün'}
                      </span>
                      <span className="text-xs font-mono font-bold uppercase text-[#0E1C4F] dark:text-[#B8B6B2] bg-[#CFC5B4]/30 dark:bg-[#3A3A3A] px-2.5 py-0.5 rounded">
                        {activeItem.status}
                      </span>
                    </div>
                    <h1 className="font-sans font-bold text-3xl text-[#0E1C4F] dark:text-[#ECECEA] leading-tight tracking-tight">
                      {activeItem.title}
                    </h1>
                    <p className="text-xs font-mono text-[#6A5E4C] dark:text-[#B8B6B2]">
                      Marka: <span className="font-bold text-[#C23B40] dark:text-[#F26B6F]">{brandName}</span>
                      {canvaBaglantisi(activeItem) && (
                        <> · <a href={canvaBaglantisi(activeItem)} target="_blank" rel="noopener noreferrer" className="font-bold text-[#0E1C4F] dark:text-[#ECECEA] underline decoration-[#F26B6F]">Canva tahtası</a></>
                      )}
                    </p>
                  </div>

                  {/* Editorial Story Blockquote */}
                  <div className="bg-[#FAF8F5]/80 dark:bg-[#2F2F2F]/10 border-l-4 border-[#F26B6F] p-5 rounded-r-xl relative shadow-xs overflow-hidden">
                    <div className="absolute top-1 right-3 text-7xl font-serif text-[#CFC5B4]/15 pointer-events-none select-none">“</div>
                    <h4 className="font-mono text-[10px] uppercase text-[#C23B40] dark:text-[#F26B6F] font-bold tracking-widest mb-2">AÇIKLAMA</h4>
                    <p className="font-serif italic text-sm leading-relaxed text-[#0E1C4F] dark:text-[#ECECEA] relative z-10">
                      {localNotes || "Açıklama yazılmadı. Düzenle sekmesinden eklenir."}
                    </p>
                  </div>

                  {/* Edisyon Notu */}
                  {localEditionNotes && (
                    <div className="p-4 bg-[#BBA591]/10 border border-[#BBA591]/50 rounded-xl space-y-1.5">
                      <span className="block text-[10px] font-mono text-[#6A5E4C] dark:text-[#B8B6B2] uppercase font-bold tracking-wider">
                        EDİSYON NOTLARI
                      </span>
                      <p className="text-xs text-[#0E1C4F] dark:text-[#ECECEA] leading-relaxed">
                        {localEditionNotes}
                      </p>
                    </div>
                  )}

                  {/* Specification Grid */}
                  <div className="bg-[#FAF8F5]/40 dark:bg-[#2F2F2F]/5 border border-[#CFC5B4] dark:border-[#3A3A3A] rounded-xl p-5 space-y-3">
                    <h3 className="font-sans font-bold text-sm text-[#0E1C4F] dark:text-[#ECECEA] border-b border-[#CFC5B4]/30 dark:border-[#3A3A3A] pb-2 tracking-tight">
                      Bilgiler
                    </h3>
                    <div className="grid grid-cols-2 gap-4 text-xs">
                      <div className="space-y-0.5">
                        <span className="block text-[10px] font-mono uppercase text-[#6A5E4C] dark:text-[#B8B6B2]">Ad</span>
                        <span className="font-bold text-[#0E1C4F] dark:text-[#ECECEA]">{activeItem.title}</span>
                      </div>
                      <div className="space-y-0.5">
                        <span className="block text-[10px] font-mono uppercase text-[#6A5E4C] dark:text-[#B8B6B2]">Öncelik</span>
                        <span className="font-bold text-[#C23B40] dark:text-[#F26B6F] uppercase">{activeItem.priority}</span>
                      </div>
                      <div className="space-y-0.5">
                        <span className="block text-[10px] font-mono uppercase text-[#6A5E4C] dark:text-[#B8B6B2]">Durum</span>
                        <span className="font-bold text-[#0E1C4F] dark:text-[#ECECEA]">{activeItem.status}</span>
                      </div>
                      {!isDrop && (
                        <>
                          <div className="space-y-0.5">
                            <span className="block text-[10px] font-mono uppercase text-[#6A5E4C] dark:text-[#B8B6B2]">Varyant / Renk</span>
                            <span className="font-bold text-[#0E1C4F] dark:text-[#ECECEA]">{localVariantColor || '—'}</span>
                          </div>
                          <div className="space-y-0.5">
                            <span className="block text-[10px] font-mono uppercase text-[#6A5E4C] dark:text-[#B8B6B2]">Ürün Kategorisi</span>
                            <span className="font-bold text-[#0E1C4F] dark:text-[#ECECEA] capitalize">{localCategory || 'Diğer'}</span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* INTERACTIVE SHOWCASE SHOP WINDOW / PRODUCTS CATALOG INSIDE DROP */}
              {isDrop && (
                <div className="pt-6 border-t border-[#CFC5B4]/50 dark:border-[#3A3A3A] space-y-4 text-left">
                  <div className="flex justify-between items-center">
                    <div>
                      <h2 className="font-sans font-bold text-xl text-[#0E1C4F] dark:text-[#ECECEA] tracking-tight">
                        Bu drop'un ürünleri
                      </h2>
                      <p className="text-xs text-[#6A5E4C] dark:text-[#B8B6B2]">
                        Ürüne tıklayınca ürün sayfası açılır.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveDetailTab('editor');
                        setShowCreateForm('merch_urun');
                        setSelectedParentId(activeItem.id);
                      }}
                      className="px-3.5 py-1.5 bg-[#F26B6F] text-white dark:text-[#1C1C1C] hover:bg-[#B23A40] dark:hover:bg-[#F58A8D] text-xs font-mono font-bold rounded-lg transition-colors cursor-pointer shadow-xs flex items-center gap-1"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Ürün ekle</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                    {activeProducts.map(p => (
                      <div 
                        key={p.id}
                        onClick={() => onSelectItem(p.id)}
                        className="group bg-[#FAF8F5] dark:bg-[#262626] border border-[#CFC5B4] dark:border-[#3A3A3A] rounded-2xl overflow-hidden cursor-pointer hover:border-[#F26B6F] hover:shadow-lg transition-all duration-300 p-3 space-y-3 flex flex-col"
                      >
                        {/* Polaroid style image stage */}
                        <div className="aspect-square bg-stone-100 dark:bg-stone-950 rounded-xl overflow-hidden relative shadow-inner">
                          {p.images && p.images[0] ? (
                            <img 
                              src={p.images[0]} 
                              alt={p.title} 
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-stone-200 dark:bg-[#2F2F2F]">
                              <ShoppingBag className="w-10 h-10 text-stone-300 dark:text-[#908E8A]" />
                            </div>
                          )}
                          <span className="absolute top-2 right-2 text-[11px] font-mono bg-[#0E1C4F] dark:bg-[#525252]/90 backdrop-blur-xs text-white px-2 py-0.5 rounded capitalize">
                            {p.metadata?.category || 'Ürün'}
                          </span>
                        </div>

                        <div className="space-y-1.5 flex-1 flex flex-col justify-between">
                          <div className="space-y-0.5">
                            <span className="text-[11px] font-mono uppercase text-[#C23B40] dark:text-[#F26B6F] font-bold tracking-wider">
                              {p.status}
                            </span>
                            <h4 className="font-sans font-bold text-sm text-[#0E1C4F] dark:text-[#ECECEA] group-hover:text-[#F26B6F] transition-colors line-clamp-1 tracking-tight">
                              {p.title}
                            </h4>
                          </div>
                          
                          <div className="flex justify-between items-center pt-2 border-t border-[#CFC5B4]/30 dark:border-[#3A3A3A]">
                            <span className="text-[10px] font-mono text-[#6A5E4C] dark:text-[#B8B6B2]">
                              {p.metadata?.variantColor || 'Renk yazılmadı'}
                            </span>
                            <span className="text-[10px] text-[#C23B40] dark:text-[#F26B6F] font-mono font-bold group-hover:underline flex items-center gap-0.5">
                              Aç <ChevronRight className="w-3 h-3" />
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                    
                    {activeProducts.length === 0 && (
                      <div className="col-span-full py-8 text-center bg-white/20 dark:bg-stone-900/10 border border-dashed border-[#CFC5B4] dark:border-[#3A3A3A] rounded-2xl">
                        <ShoppingBag className="w-10 h-10 mx-auto text-[#6A5E4C] dark:text-[#B8B6B2] opacity-60 mb-2" />
                        <p className="text-xs text-[#6A5E4C] dark:text-[#B8B6B2] italic font-serif">
                          Bu drop'ta henüz ürün yok. Yukarıdaki düğmeyle eklenir.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        };
        return null;
      })()}

      {/* IN-DEPTH ACTIVE ITEM WORKSPACE VIEW (Section 4C) */}
      {activeItem && (
        <div className="bg-[#F3EFE8] dark:bg-[#262626] border-2 border-[#CFC5B4] dark:border-[#3A3A3A] rounded-xl overflow-hidden shadow-xl paper-grain space-y-6 animate-in zoom-in-95 duration-200">
          
          {/* Cover style panel */}
          <div className="h-44 bg-gradient-to-r from-[#F26B6F] to-[#B23A40] relative flex items-end p-6">
            {kapak(activeItem) && (
              <img 
                src={kapak(activeItem)} 
                alt={activeItem.title} 
                className="absolute inset-0 w-full h-full object-cover mix-blend-multiply opacity-50"
              />
            )}
            <div className="relative space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono bg-[#0E1C4F] dark:bg-[#525252] text-white px-2 py-0.5 rounded-sm uppercase font-bold tracking-widest">
                  {MERCH_TUR_ADI[activeItem.type] ?? 'Kayıt'}
                </span>
                <span className="text-xs font-mono text-[#F3EFE8] opacity-80">
                  {activeItem.status}
                </span>
              </div>
              <h2 className="font-sans font-bold text-2xl text-white tracking-tight">
                {activeItem.title}
              </h2>
            </div>
            
            {/* Archive or restore button */}
            <button
              onClick={() => onSelectItem(null)}
              className="absolute top-4 right-4 text-white hover:text-amber-200 text-xs font-mono bg-black/20 px-2.5 py-1 rounded"
            >
              ← Geri
            </button>
          </div>

          <div className="p-6 space-y-6">

            {/* MR1 · Drop künyesi — yıl, edisyon, beden seti, bakım etiketi */}
            {activeItem.type === 'drop' && (
              <DropKunyesi
                drop={activeItem}
                urunler={items.filter(
                  i => i.type === 'merch_urun' && !i.archived
                    && i.metadata?.dropId === activeItem.id
                )}
                onUpdateItem={onUpdateItem}
              />
            )}

            {/* Kanon: drop'un (ya da ürünün drop'unun) kurumu — 29 Eylül */}
            {(() => {
              const kurumId = kurumuNe(activeItem);
              const kurum = kurumId ? items.find(i => i.id === kurumId && !i.archived) : undefined;
              return kurum ? (
                <KurumOzeti item={kurum} items={items} onVikideAc={id => onSelectArea?.('duzada', id)} />
              ) : null;
            })()}

            {/* VIEW TAB SELECTOR - GÖSTERİM VE EDİTÖR SEKMELERİ */}
            <div className="flex border-b border-[#CFC5B4] dark:border-[#3A3A3A] pb-px justify-between items-center gap-4">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setActiveDetailTab('vitrin')}
                  className={`px-4 py-2.5 text-xs font-mono font-bold flex items-center gap-2 border-b-2 -mb-px transition-all cursor-pointer ${
                    activeDetailTab === 'vitrin'
                      ? 'border-[#F26B6F] text-[#C23B40] dark:text-[#F26B6F]'
                      : 'border-transparent text-[#6A5E4C] dark:text-[#B8B6B2] hover:text-[#F26B6F]'
                  }`}
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Vitrin</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveDetailTab('editor')}
                  className={`px-4 py-2.5 text-xs font-mono font-bold flex items-center gap-2 border-b-2 -mb-px transition-all cursor-pointer ${
                    activeDetailTab === 'editor'
                      ? 'border-[#F26B6F] text-[#C23B40] dark:text-[#F26B6F]'
                      : 'border-transparent text-[#6A5E4C] dark:text-[#B8B6B2] hover:text-[#F26B6F]'
                  }`}
                >
                  <Layers className="w-4 h-4" />
                  <span>Düzenle</span>
                </button>
              </div>

              {/* Tam Ekran Sunum Modu butonu */}
              {activeDetailTab === 'vitrin' && (
                <button
                  type="button"
                  onClick={() => setIsFullScreenBrochure(true)}
                  className="px-3 py-1.5 bg-[#0E1C4F]/10 hover:bg-[#F26B6F]/10 dark:bg-stone-800 text-[11px] font-mono text-[#0E1C4F] dark:text-[#ECECEA] rounded-md border border-[#CFC5B4] dark:border-[#3A3A3A] hover:border-[#F26B6F] transition-all cursor-pointer flex items-center gap-1 shadow-2xs"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#F26B6F]" />
                  <span>Tam ekran</span>
                </button>
              )}
            </div>

            {activeDetailTab === 'vitrin' ? (
              (globalThis as any).renderBrochureView ? (globalThis as any).renderBrochureView() : null
            ) : (
              <div className="space-y-6">
            
            {/* Yapay Zeka Önerisi Karar Paneli (G2 & Rule 2) */}
            {activeItem.isProposal && (
              <div className="bg-red-50 dark:bg-red-950/20 border-2 border-dashed border-[#F26B6F] p-5 rounded-xl space-y-3.5">
                <div 
                  className="flex items-center justify-between border-b border-[#F26B6F]/15 pb-2 cursor-pointer select-none group"
                  onClick={() => setIsAiOneriOpen(!isAiOneriOpen)}
                >
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-[#F26B6F] shrink-0" />
                    <div>
                      <h4 className="font-sans font-bold text-sm text-[#C23B40] dark:text-[#F26B6F] uppercase tracking-tight">
                        YAPAY ZEKÂ ÖNERİSİ
                      </h4>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-[#C23B40] dark:text-[#F26B6F] hover:underline bg-[#F26B6F]/10 px-2 py-0.5 rounded font-bold">
                    {isAiOneriOpen ? 'Gizle' : 'Göster'}
                  </span>
                </div>

                {isAiOneriOpen && (
                  <>
                    <p className="text-xs text-[#6A5E4C] dark:text-[#B8B6B2] mt-0.5">
                      Bu {activeItem.type === 'drop' ? 'drop koleksiyonu' : 'ürün tasarımı'} yapay zekâ tarafından üretilmiştir. Resmileştirmek için kabul edin veya kaldırın.
                    </p>
                    <div className="flex gap-2 font-mono text-xs">
                      <button
                        onClick={async () => {
                          await onUpdateItem({
                            ...activeItem,
                            title: activeItem.title.replace(/\s*\(Öneri\)/i, ''),
                            isProposal: false,
                            status: 'Konsept'
                          });
                        }}
                        className="px-4 py-2 bg-[#F26B6F] text-white dark:text-[#1C1C1C] font-bold rounded-lg hover:bg-[#b04046] dark:hover:bg-[#F58A8D] transition-colors cursor-pointer"
                      >
                        Kabul et
                      </button>
                      <button
                        onClick={async () => {
                          await onDeleteItem(activeItem.id);
                          onSelectItem(null);
                        }}
                        className="px-4 py-2 bg-stone-200 dark:bg-[#3A3A3A] text-[#0E1C4F] dark:text-[#ECECEA] rounded-lg hover:bg-stone-300 dark:hover:bg-[#525252] transition-colors cursor-pointer font-semibold"
                      >
                        Reddet ve sil
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
            
            {/* Status Stepper (Merch-specific stepper) */}
            <div className="space-y-3">
              <span className="block text-xs font-mono uppercase text-[#6A5E4C] dark:text-[#B8B6B2] tracking-wider">
                Aşama
              </span>
              
              {activeItem.type === 'drop' ? (
                <div className="grid grid-cols-4 gap-2 text-center text-xs font-mono">
                  {['Konsept', 'Tasarım', 'Üretim', 'Satışta'].map(st => {
                    const isActive = activeItem.status === st;
                    return (
                      <button
                        key={st}
                        onClick={async () => await onUpdateItem({ ...activeItem, status: st })}
                        className={`py-2 rounded-lg border cursor-pointer transition-colors ${isActive ? 'bg-[#F26B6F] text-white dark:text-[#1C1C1C] border-transparent font-bold' : 'bg-white dark:bg-[#2F2F2F] border-[#CFC5B4] dark:border-[#3A3A3A] text-[#6A5E4C] dark:text-[#B8B6B2]'}`}
                      >
                        {st}
                      </button>
                    );
                  })}
                </div>
              ) : activeItem.type === 'merch_urun' ? (
                <div className="grid grid-cols-4 gap-1.5 text-center text-[11px] font-mono">
                  {['Konsept', 'Tasarım', 'Üretim', 'Satışta'].map(st => {
                    const isActive = activeItem.status === st;
                    return (
                      <button
                        key={st}
                        onClick={() => handleUpdateProductStatus(activeItem, st)}
                        className={`py-2 rounded-md border cursor-pointer transition-colors ${isActive ? 'bg-[#F26B6F] text-white dark:text-[#1C1C1C] border-transparent font-bold' : 'bg-white dark:bg-[#2F2F2F] border-[#CFC5B4] dark:border-[#3A3A3A] text-[#6A5E4C] dark:text-[#B8B6B2]'}`}
                      >
                        {st}
                      </button>
                    );
                  })}
                </div>
              ) : null}
              {/* Drop'un çıkış tarihi (yapisal-4, 35): Takvim ve sosyal medya takviminde görünür */}
              {activeItem.type === 'drop' && (
                <label className="mt-3 flex items-center gap-2 text-[11px] font-mono text-[#6A5E4C] dark:text-[#B8B6B2]">
                  <span className="font-bold uppercase tracking-wider">Çıkış tarihi</span>
                  <input
                    type="date"
                    value={dropTarihi(activeItem)}
                    onChange={e => void onUpdateItem({ ...activeItem, metadata: { ...activeItem.metadata, cikisTarihi: e.target.value || '' }, updatedAt: Date.now() })}
                    className="dark:[color-scheme:dark] bg-white dark:bg-[#2F2F2F] border border-[#CFC5B4] dark:border-[#3A3A3A] rounded px-2 py-1 text-[#0E1C4F] dark:text-[#ECECEA]"
                  />
                  {!dropTarihi(activeItem) && <span className="text-[#6A5E4C] dark:text-[#9E9C98]">boş · takvimde görünmez</span>}
                </label>
              )}
              {activeItem.type === 'merch_urun' && <AsamaYapilacaklari urun={activeItem} onUpdateItem={onUpdateItem} />}
            </div>

            {/* Düzenle (Edit) Button Bar */}
            <div className="flex justify-between items-center bg-white/50 dark:bg-[#2F2F2F]/20 p-3.5 rounded-xl border border-[#CFC5B4]/30 dark:border-[#3A3A3A]">
              <div className="text-xs font-mono text-[#6A5E4C] dark:text-[#B8B6B2]">
                Marka: <span className="font-bold text-[#0E1C4F] dark:text-[#ECECEA]">{brands.find(b => b.id === activeItem.metadata?.brandId)?.title || "Marka seçilmedi"}</span>
                {kurumuNe(activeItem) && (
                  <> · Kurum: <span className="font-bold text-[#0E1C4F] dark:text-[#ECECEA]">{kurumlar.find(k => k.id === kurumuNe(activeItem))?.title || '—'}</span></>
                )}
                {' · '}
                {canvaBaglantisi(activeItem) ? (
                  <a href={canvaBaglantisi(activeItem)} target="_blank" rel="noopener noreferrer" className="font-bold text-[#0E1C4F] dark:text-[#ECECEA] underline decoration-[#F26B6F]">Canva tahtası</a>
                ) : (
                  <span className="text-[#6A5E4C] dark:text-[#9E9C98]">Canva bağlantısı yok</span>
                )}
              </div>
              <button
                onClick={() => {
                  if (isEditing) {
                    setIsEditing(false);
                  } else {
                    startEditing();
                  }
                }}
                className="px-3.5 py-1.5 bg-[#0E1C4F] dark:bg-[#525252] text-white hover:opacity-90 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer shadow-xs"
              >
                {isEditing ? 'Vazgeç' : 'Bilgileri düzenle'}
              </button>
            </div>

            {isEditing ? (
              <div className="bg-white/80 dark:bg-[#2F2F2F]/45 border border-[#CFC5B4]/50 dark:border-[#3A3A3A] p-5 rounded-xl space-y-4 animate-in fade-in duration-200 text-left">
                <h3 className="font-sans font-bold text-sm text-[#0E1C4F] dark:text-[#ECECEA] border-b border-[#CFC5B4]/30 dark:border-[#3A3A3A] pb-2 tracking-tight">
                  {MERCH_TUR_ADI[activeItem.type] ?? 'Kayıt'} bilgilerini düzenle
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono text-[#6A5E4C] dark:text-[#B8B6B2] mb-1 font-bold">Ad *</label>
                    <input
                      type="text"
                      required
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="w-full text-xs bg-[#F6F1E7] dark:bg-[#2F2F2F] text-[#0E1C4F] dark:text-[#ECECEA] border border-[#CFC5B4] dark:border-[#3A3A3A] rounded p-2 focus:outline-hidden focus:border-[#F26B6F]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-[#6A5E4C] dark:text-[#B8B6B2] mb-1 font-bold">Marka *</label>
                    <select
                      value={editBrandId}
                      onChange={(e) => setEditBrandId(e.target.value)}
                      className="w-full text-xs bg-[#F6F1E7] dark:bg-[#2F2F2F] text-[#0E1C4F] dark:text-[#ECECEA] border border-[#CFC5B4] dark:border-[#3A3A3A] rounded p-2"
                    >
                      <option value="">Seç</option>
                      {brands.map(b => (
                        <option key={b.id} value={b.id}>{b.title}</option>
                      ))}
                    </select>
                  </div>

                  {activeItem.type === 'drop' && (
                    <div>
                      <label className="block text-xs font-mono text-[#6A5E4C] dark:text-[#B8B6B2] mb-1 font-bold">Kurum (evrende)</label>
                      <select
                        value={editKurumId}
                        onChange={(e) => setEditKurumId(e.target.value)}
                        className="w-full text-xs bg-[#F6F1E7] dark:bg-[#2F2F2F] text-[#0E1C4F] dark:text-[#ECECEA] border border-[#CFC5B4] dark:border-[#3A3A3A] rounded p-2"
                      >
                        <option value="">Kurumsuz — doğrudan marka</option>
                        {kurumlar.map(k => (
                          <option key={k.id} value={k.id}>{k.title}</option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="md:col-span-2">
                    <label className="block text-xs font-mono text-[#6A5E4C] dark:text-[#B8B6B2] mb-1 font-bold">Canva tahtası / dosya bağlantısı</label>
                    <input
                      type="url"
                      value={editCanva}
                      onChange={(e) => setEditCanva(e.target.value)}
                      placeholder="https://www.canva.com/design/…"
                      className="w-full text-xs bg-[#F6F1E7] dark:bg-[#2F2F2F] text-[#0E1C4F] dark:text-[#ECECEA] border border-[#CFC5B4] dark:border-[#3A3A3A] rounded p-2 focus:outline-hidden focus:border-[#F26B6F]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-[#6A5E4C] dark:text-[#B8B6B2] mb-1 font-bold">Öncelik *</label>
                    <select
                      value={editPriority}
                      onChange={(e) => setEditPriority(e.target.value)}
                      className="w-full text-xs bg-[#F6F1E7] dark:bg-[#2F2F2F] text-[#0E1C4F] dark:text-[#ECECEA] border border-[#CFC5B4] dark:border-[#3A3A3A] rounded p-2"
                    >
                      <option value="düşük">Düşük</option>
                      <option value="orta">Orta</option>
                      <option value="yüksek">Yüksek</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-[#6A5E4C] dark:text-[#B8B6B2] mb-1 font-bold">Durum *</label>
                    {activeItem.type === 'drop' ? (
                      <select
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value)}
                        className="w-full text-xs bg-[#F6F1E7] dark:bg-[#2F2F2F] text-[#0E1C4F] dark:text-[#ECECEA] border border-[#CFC5B4] dark:border-[#3A3A3A] rounded p-2"
                      >
                        {['Konsept', 'Tasarım', 'Üretim', 'Satışta'].map(st => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    ) : activeItem.type === 'merch_urun' ? (
                      <select
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value)}
                        className="w-full text-xs bg-[#F6F1E7] dark:bg-[#2F2F2F] text-[#0E1C4F] dark:text-[#ECECEA] border border-[#CFC5B4] dark:border-[#3A3A3A] rounded p-2"
                      >
                        {['Konsept', 'Tasarım', 'Üretim', 'Satışta'].map(st => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value)}
                        className="w-full text-xs bg-[#F6F1E7] dark:bg-[#2F2F2F] text-[#0E1C4F] dark:text-[#ECECEA] border border-[#CFC5B4] dark:border-[#3A3A3A] rounded p-2 focus:outline-hidden"
                      />
                    )}
                  </div>

                  {activeItem.type === 'merch_urun' && (
                    <>
                      <div>
                        <label className="block text-xs font-mono text-[#6A5E4C] dark:text-[#B8B6B2] mb-1 font-bold">Drop</label>
                        <select
                          value={editParentId}
                          onChange={(e) => setEditParentId(e.target.value)}
                          className="w-full text-xs bg-[#F6F1E7] dark:bg-[#2F2F2F] text-[#0E1C4F] dark:text-[#ECECEA] border border-[#CFC5B4] dark:border-[#3A3A3A] rounded p-2"
                        >
                          <option value="">Seç</option>
                          {activeDrops.map(d => (
                            <option key={d.id} value={d.id}>{d.title}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-mono text-[#6A5E4C] dark:text-[#B8B6B2] mb-1 font-bold">Renk / Varyant</label>
                        <input
                          type="text"
                          value={editVariantColor}
                          onChange={(e) => setEditVariantColor(e.target.value)}
                          className="w-full text-xs bg-[#F6F1E7] dark:bg-[#2F2F2F] text-[#0E1C4F] dark:text-[#ECECEA] border border-[#CFC5B4] dark:border-[#3A3A3A] rounded p-2"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-mono text-[#6A5E4C] dark:text-[#B8B6B2] mb-1 font-bold">Kategori</label>
                        <select
                          value={editCategory}
                          onChange={(e) => setEditCategory(e.target.value)}
                          className="w-full text-xs bg-[#F6F1E7] dark:bg-[#2F2F2F] text-[#0E1C4F] dark:text-[#ECECEA] border border-[#CFC5B4] dark:border-[#3A3A3A] rounded p-2"
                        >
                          <option value="giyim">Giyim</option>
                          <option value="baskı">Baskı / Poster</option>
                          <option value="aksesuar">Aksesuar</option>
                          <option value="diğer">Diğer</option>
                        </select>
                      </div>
                    </>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-mono text-[#6A5E4C] dark:text-[#B8B6B2] mb-1 font-bold">Açıklama</label>
                  <textarea
                    rows={4}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    className="w-full text-xs bg-[#F6F1E7] dark:bg-[#2F2F2F] text-[#0E1C4F] dark:text-[#ECECEA] border border-[#CFC5B4] dark:border-[#3A3A3A] rounded p-2 focus:outline-hidden focus:border-[#F26B6F]"
                  />
                </div>

                <div className="flex justify-end gap-2 text-xs font-mono pt-2">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="px-3 py-1.5 border border-[#CFC5B4] dark:border-[#3A3A3A] text-[#6A5E4C] dark:text-[#B8B6B2] rounded hover:bg-stone-100 dark:hover:bg-[#2F2F2F] cursor-pointer font-bold"
                  >
                    Vazgeç
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveEdit}
                    className="px-4 py-1.5 bg-[#3E8E5E] dark:bg-[#336659] text-white rounded hover:opacity-95 cursor-pointer font-bold"
                  >
                    Kaydet
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                
                {/* Left Column: Rich Visuals & Gallery */}
                <div className="space-y-6">
                  <div className="bg-white/40 dark:bg-[#2F2F2F]/10 p-4 border border-[#CFC5B4] dark:border-[#3A3A3A] rounded-xl space-y-4">
                    <div className="flex justify-between items-center pb-2 border-b border-[#CFC5B4]/30 dark:border-[#3A3A3A]">
                      <span className="block text-xs font-mono uppercase text-[#6A5E4C] dark:text-[#B8B6B2] font-bold">
                        Görseller
                      </span>
                      {/* Quick visual upload when not in editing mode */}
                      <div className="flex items-center gap-2">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const reader = new FileReader();
                            reader.onload = async (evt) => {
                              if (evt.target?.result) {
                                const base64 = evt.target.result as string;
                                const compressed = await compressImageBase64(base64);
                                await onUpdateItem({
                                  ...activeItem,
                                  images: [...(activeItem.images || []), compressed]
                                });
                              }
                            };
                            reader.readAsDataURL(file);
                          }}
                          className="hidden"
                          id="showcase-file-upload-input"
                        />
                        <label
                          htmlFor="showcase-file-upload-input"
                          className="text-[10px] font-mono bg-[#F26B6F] text-white dark:text-[#1C1C1C] px-2 py-1 rounded cursor-pointer hover:bg-[#b04046] dark:hover:bg-[#F58A8D]"
                        >
                          + Görsel yükle
                        </label>
                      </div>
                    </div>

                    {/* Large active visual showcase */}
                    <div className={`aspect-square bg-stone-100 ${activeItem.images?.length ? '' : 'dark:bg-[#2F2F2F]'} rounded-lg overflow-hidden relative border border-[#CFC5B4]/30 dark:border-[#3A3A3A] flex items-center justify-center group/showcase`}>
                      {activeItem.images && activeItem.images.length > 0 ? (
                        <>
                          <img 
                            src={activeItem.images[Math.min(activeImageIdx, activeItem.images.length - 1)] || activeItem.images[0]} 
                            alt={activeItem.title} 
                            className="w-full h-full object-cover transition-all" 
                          />
                          
                          {/* Navigation buttons */}
                          {activeItem.images.length > 1 && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveImageIdx(prev => (prev - 1 + activeItem.images.length) % activeItem.images.length);
                                }}
                                className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 dark:bg-[#262626]/90 border border-[#CFC5B4] dark:border-[#3A3A3A] text-[#0E1C4F] dark:text-[#ECECEA] flex items-center justify-center hover:bg-[#F26B6F] hover:text-white dark:hover:text-[#1C1C1C] transition-all cursor-pointer opacity-0 group-hover/showcase:opacity-100 shadow-md z-10"
                                aria-label="Önceki Görsel"
                                title="Önceki Görsel"
                              >
                                <ChevronLeft className="w-5 h-5" />
                              </button>
                              
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveImageIdx(prev => (prev + 1) % activeItem.images.length);
                                }}
                                className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 dark:bg-[#262626]/90 border border-[#CFC5B4] dark:border-[#3A3A3A] text-[#0E1C4F] dark:text-[#ECECEA] flex items-center justify-center hover:bg-[#F26B6F] hover:text-white dark:hover:text-[#1C1C1C] transition-all cursor-pointer opacity-0 group-hover/showcase:opacity-100 shadow-md z-10"
                                aria-label="Sonraki Görsel"
                                title="Sonraki Görsel"
                              >
                                <ChevronRight className="w-5 h-5" />
                              </button>
                              
                              {/* Bottom pill indicator */}
                              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-[#0E1C4F]/80 dark:bg-stone-900/80 backdrop-blur-xs text-white font-mono text-[10px] px-2.5 py-1 rounded-full border border-white/10 shadow-xs">
                                {Math.min(activeImageIdx, activeItem.images.length - 1) + 1} / {activeItem.images.length}
                              </div>
                            </>
                          )}
                        </>
                      ) : (
                        <div className="text-center p-6 space-y-2">
                          <Image className="w-12 h-12 mx-auto text-stone-300 dark:text-[#908E8A]" />
                          <p className="text-xs text-[#6A5E4C] dark:text-[#B8B6B2] italic">Görsel yok.</p>
                        </div>
                      )}
                    </div>

                    {/* Small thumbnails */}
                    {activeItem.images && activeItem.images.length > 0 && (
                      <div className="flex gap-2 overflow-x-auto pt-1">
                        {activeItem.images.map((img, idx) => {
                          const isSelected = idx === Math.min(activeImageIdx, activeItem.images.length - 1);
                          return (
                            <div 
                              key={idx} 
                              onClick={() => setActiveImageIdx(idx)}
                              className={`relative w-16 h-16 border rounded-lg overflow-hidden shrink-0 cursor-pointer group transition-all ${
                                isSelected 
                                  ? 'border-[#F26B6F] ring-2 ring-[#F26B6F]/30' 
                                  : 'border-[#CFC5B4] dark:border-[#3A3A3A] hover:border-[#F26B6F]'
                              }`}
                            >
                              <img src={img} alt="mockup thumbnail" className="w-full h-full object-cover" />
                              <button
                                onClick={async (e) => {
                                  e.stopPropagation();
                                  const updatedImgs = activeItem.images.filter((_, i) => i !== idx);
                                  await onUpdateItem({ ...activeItem, images: updatedImgs });
                                  if (activeImageIdx >= updatedImgs.length) {
                                    setActiveImageIdx(Math.max(0, updatedImgs.length - 1));
                                  }
                                }}
                                className="absolute inset-0 bg-red-600/80 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                                title="Görseli sil"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  </div>

                {/* Right Column: Beautifully Spaced Metadata & Notes */}
                <div className="space-y-6 text-left">
                  {/* Local Unsaved Changes Banner */}
                  {hasLocalChanges && (
                    <div className="bg-[#3E8E5E]/10 dark:bg-[#336659]/10 border border-[#3E8E5E] p-3.5 rounded-lg flex justify-between items-center animate-in slide-in-from-top-2">
                      <span className="text-xs font-mono text-[#3E8E5E] dark:text-[#8FC4A8] font-bold">
                        Kaydedilmemiş değişiklik var
                      </span>
                      <button
                        onClick={handleSaveLocalChanges}
                        className="px-3 py-1 bg-[#3E8E5E] dark:bg-[#336659] text-white text-xs font-mono rounded-md hover:bg-emerald-600 dark:hover:bg-emerald-800 transition-colors font-bold cursor-pointer"
                      >
                        Şimdi Kaydet
                      </button>
                    </div>
                  )}

                  {/* Drop/Product Notes */}
                  <div className="space-y-2">
                    <label className="block text-xs font-mono uppercase text-[#6A5E4C] dark:text-[#B8B6B2] font-bold tracking-wider">
                      Açıklama
                    </label>
                    <div className="bg-white dark:bg-[#2F2F2F]/10 border border-[#CFC5B4] dark:border-[#3A3A3A] rounded-xl p-4 min-h-[120px] relative">
                      <textarea
                        rows={5}
                        value={localNotes}
                        onChange={(e) => setLocalNotes(e.target.value)}
                        className="w-full text-xs bg-transparent border-none focus:outline-hidden text-[#0E1C4F] dark:text-[#ECECEA] leading-relaxed font-serif italic"
                        placeholder="Açıklama"
                      />
                      <div className="absolute bottom-2 right-2 text-[10px] font-mono text-[#6A5E4C] dark:text-[#B8B6B2]">
                        {hasLocalChanges ? "Kaydet'e basınca yazılır." : ""}
                      </div>
                    </div>
                  </div>

                  {/* Edition Plan & Notes */}
                  {activeItem.type === 'drop' && (
                    <div className="p-4 bg-[#BBA591]/10 border border-[#BBA591] rounded-xl space-y-2">
                      <span className="block text-[11px] font-mono text-[#6A5E4C] dark:text-[#B8B6B2] uppercase font-bold">
                        Edisyon notları
                      </span>
                      <textarea
                        rows={3}
                        value={localEditionNotes}
                        onChange={(e) => setLocalEditionNotes(e.target.value)}
                        className="w-full text-xs bg-white dark:bg-[#2F2F2F]/25 border border-[#BBA591]/40 rounded p-2"
                        placeholder="Bu edisyona özel notlar ekleyin..."
                      />
                    </div>
                  )}

                  {/* Product Variant Details */}
                  {activeItem.type === 'merch_urun' && (
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-mono text-[#6A5E4C] dark:text-[#B8B6B2] font-bold">
                          Renk / Varyant
                        </label>
                        <input
                          type="text"
                          placeholder="Örn: Zeytin Yeşili, Ekru..."
                          value={localVariantColor}
                          onChange={(e) => setLocalVariantColor(e.target.value)}
                          className="w-full text-xs bg-white dark:bg-[#2F2F2F] text-[#0E1C4F] dark:text-[#ECECEA] border border-[#CFC5B4] dark:border-[#3A3A3A] rounded p-2"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-xs font-mono text-[#6A5E4C] dark:text-[#B8B6B2] font-bold">
                          Ürün Kategorisi
                        </label>
                        <select
                          value={localCategory}
                          onChange={(e) => setLocalCategory(e.target.value)}
                          className="w-full text-xs bg-white dark:bg-[#2F2F2F] text-[#0E1C4F] dark:text-[#ECECEA] border border-[#CFC5B4] dark:border-[#3A3A3A] rounded p-2"
                        >
                          <option value="giyim">Giyim</option>
                          <option value="baskı">Baskı / Poster</option>
                          <option value="aksesuar">Aksesuar</option>
                          <option value="diğer">Diğer</option>
                        </select>
                      </div>
                    </div>
                  )}

                  {/* Explicit Save button for outstanding reassurance */}
                  <div className="flex gap-2 pt-2 justify-end">
                    <button
                      onClick={handleSaveLocalChanges}
                      disabled={!hasLocalChanges}
                      className={`px-5 py-2.5 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 transition-all shadow-sm ${
                        hasLocalChanges
                          ? "bg-[#3E8E5E] dark:bg-[#336659] text-white cursor-pointer hover:bg-emerald-600 dark:hover:bg-emerald-800"
                          : "bg-stone-200 dark:bg-[#3A3A3A] text-stone-500 dark:text-stone-400 cursor-not-allowed"
                      }`}
                    >
                      <Check className="w-4 h-4" />
                      <span>Kaydet</span>
                    </button>
                  </div>

                </div>
              </div>
            )}

            {/* List products inside drop / Two way linkage */}
            {activeItem.type === 'drop' && (
              <div className="pt-4 border-t border-[#CFC5B4]/40 dark:border-[#3A3A3A] space-y-3">
                <div className="flex justify-between items-center">
                  <h4 className="font-sans font-bold text-base text-[#0E1C4F] dark:text-[#ECECEA] tracking-tight">
                    Bu drop'taki ürünler
                  </h4>
                  <button
                    onClick={() => { setShowCreateForm('merch_urun'); setSelectedParentId(activeItem.id); }}
                    className="text-xs font-mono text-[#C23B40] dark:text-[#F26B6F] hover:underline"
                  >
                    + Ürün ekle
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {products.filter(p => p.metadata?.dropId === activeItem.id).map(p => (
                    <div 
                      key={p.id}
                      onClick={() => onSelectItem(p.id)}
                      className="p-3 bg-white dark:bg-[#2F2F2F] border border-[#CFC5B4] dark:border-[#3A3A3A] hover:border-[#F26B6F] rounded-lg cursor-pointer flex justify-between items-center text-xs"
                    >
                      <div>
                        <h5 className="font-bold text-[#0E1C4F] dark:text-[#ECECEA]">{p.title}</h5>
                        <span className="text-[10px] text-[#6A5E4C] dark:text-[#B8B6B2] font-mono">{p.metadata?.variantColor || 'Renk yazılmadı'}</span>
                      </div>
                      <span className="text-[10px] font-mono font-bold uppercase text-[#C23B40] dark:text-[#F26B6F]">
                        {p.status}
                      </span>
                    </div>
                  ))}
                  {products.filter(p => p.metadata?.dropId === activeItem.id).length === 0 && (
                    <p className="text-xs text-[#6A5E4C] dark:text-[#B8B6B2] italic">Bu drop'a bağlı ürün yok.</p>
                  )}
                </div>
              </div>
            )}

            {/* Delete / Archive Drop Action */}
            <div className="pt-4 border-t border-[#CFC5B4]/30 dark:border-[#3A3A3A] flex justify-end gap-2 text-xs font-mono">
              <button
                type="button"
                onClick={async () => {
                  if (archiveConfirmId === activeItem.id) {
                    await onUpdateItem({ ...activeItem, archived: true });
                    onSelectItem(null);
                  } else {
                    setArchiveConfirmId(activeItem.id);
                    setDeleteConfirmId(null);
                  }
                }}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  archiveConfirmId === activeItem.id
                    ? "bg-amber-500 text-white dark:text-[#1C1C1C] font-bold hover:bg-amber-600"
                    : "bg-[#CFC5B4]/30 dark:bg-[#3A3A3A] text-[#6A5E4C] dark:text-[#B8B6B2] hover:bg-[#CFC5B4]/50 dark:hover:bg-[#3A3A3A]/50"
                }`}
              >
                {archiveConfirmId === activeItem.id ? "Emin misin? Bir daha bas" : "Arşivle"}
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (deleteConfirmId === activeItem.id) {
                    await onDeleteItem(activeItem.id);
                    onSelectItem(null);
                  } else {
                    setDeleteConfirmId(activeItem.id);
                    setArchiveConfirmId(null);
                  }
                }}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  deleteConfirmId === activeItem.id
                    ? "bg-red-600 text-white font-bold hover:bg-red-700"
                    : "bg-red-100 dark:bg-red-950/40 text-red-600 dark:text-[#F7A3A6] hover:bg-red-600 hover:text-white"
                }`}
              >
                {deleteConfirmId === activeItem.id ? "Emin misin? Bir daha bas" : "Sil"}
              </button>
            </div>

              </div>
            )}

            {/* FULL-SCREEN DIGITAL LOOKBOOK / BROCHURE MODAL OVERLAY */}
            {isFullScreenBrochure && (
              <div className="fixed inset-0 bg-stone-950/95 backdrop-blur-md z-50 flex items-center justify-center p-4 sm:p-8 overflow-y-auto">
                {/* Close button */}
                <button
                  type="button"
                  onClick={() => setIsFullScreenBrochure(false)}
                  className="absolute top-6 right-6 text-white hover:text-[#F26B6F] font-mono flex items-center gap-1.5 bg-white/10 dark:bg-[#2F2F2F]/10 hover:bg-white/20 px-4 py-2 rounded-full cursor-pointer transition-all z-50 shadow-md"
                >
                  <span>✕ Kapat</span>
                </button>

                {/* Book container */}
                <div className="max-w-6xl w-full bg-[#FAF8F5] dark:bg-[#262626] text-[#0E1C4F] dark:text-[#ECECEA] rounded-3xl overflow-hidden shadow-2xl flex flex-col lg:flex-row border border-[#CFC5B4]/60 dark:border-[#3A3A3A] paper-grain max-h-[90vh]">
                  
                  {/* Left page: Visual showcase */}
                  <div className="lg:w-1/2 bg-stone-100 dark:bg-[#1C1C1C] flex flex-col justify-between p-6 sm:p-8 border-b lg:border-b-0 lg:border-r border-[#CFC5B4]/40 dark:border-[#3A3A3A] overflow-y-auto">
                    <div className="flex-1 flex items-center justify-center min-h-[300px] relative group/modal-showcase">
                      {activeItem.images && activeItem.images.length > 0 ? (
                        <>
                          <img 
                            src={activeItem.images[Math.min(activeImageIdx, activeItem.images.length - 1)] || activeItem.images[0]} 
                            alt={activeItem.title} 
                            className="max-h-[50vh] object-contain rounded-2xl shadow-md dark:bg-[#F3EFE8]" 
                          />
                          
                          {activeItem.images.length > 1 && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveImageIdx(prev => (prev - 1 + activeItem.images.length) % activeItem.images.length);
                                }}
                                aria-label="Önceki görsel"
                                title="Önceki görsel"
                                className="absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/95 dark:bg-[#2F2F2F]/95 border border-[#CFC5B4] dark:border-[#3A3A3A] text-[#0E1C4F] dark:text-[#ECECEA] flex items-center justify-center hover:bg-[#F26B6F] hover:text-white dark:hover:text-[#1C1C1C] transition-all cursor-pointer shadow-md z-10"
                              >
                                <ChevronLeft className="w-6 h-6" />
                              </button>
                              
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveImageIdx(prev => (prev + 1) % activeItem.images.length);
                                }}
                                aria-label="Sonraki görsel"
                                title="Sonraki görsel"
                                className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/95 dark:bg-[#2F2F2F]/95 border border-[#CFC5B4] dark:border-[#3A3A3A] text-[#0E1C4F] dark:text-[#ECECEA] flex items-center justify-center hover:bg-[#F26B6F] hover:text-white dark:hover:text-[#1C1C1C] transition-all cursor-pointer shadow-md z-10"
                              >
                                <ChevronRight className="w-6 h-6" />
                              </button>
                            </>
                          )}
                        </>
                      ) : (
                        <div className="text-center p-8">
                          <Image className="w-16 h-16 mx-auto text-stone-300 dark:text-[#908E8A] mb-2" />
                          <p className="text-sm text-stone-500 dark:text-stone-400 font-mono">Görsel yok.</p>
                        </div>
                      )}
                    </div>

                    {/* Thumbnail carousel inside modal */}
                    {activeItem.images && activeItem.images.length > 1 && (
                      <div className="flex gap-2 overflow-x-auto justify-center pt-4">
                        {activeItem.images.map((img, idx) => (
                          <button
                            type="button"
                            key={idx}
                            onClick={() => setActiveImageIdx(idx)}
                            className={`relative w-14 h-14 border rounded-lg overflow-hidden shrink-0 cursor-pointer transition-all ${
                              idx === Math.min(activeImageIdx, activeItem.images.length - 1)
                                ? "border-[#F26B6F] ring-2 ring-[#F26B6F]/30"
                                : "border-[#CFC5B4]/50 dark:border-[#3A3A3A] hover:border-[#F26B6F]"
                            }`}
                          >
                            <img src={img} alt="thumbnail" className="w-full h-full object-cover" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Right page: Editorial content */}
                  <div className="lg:w-1/2 p-6 sm:p-10 flex flex-col justify-between overflow-y-auto max-h-[90vh]">
                    <div className="space-y-6 text-left">
                      {/* Brand and Series */}
                      <div className="border-b border-[#CFC5B4]/40 dark:border-[#3A3A3A] pb-4 space-y-2">
                        <div className="flex items-center gap-2 text-[10px] font-mono tracking-wider text-[#C23B40] dark:text-[#F26B6F] font-bold uppercase">
                          <span>Kems Company</span>
                          <span>•</span>
                          <span>{brands.find(b => b.id === activeItem.metadata?.brandId)?.title || "Genel Serisi"}</span>
                        </div>
                        <h2 className="font-sans font-bold text-3xl text-[#0E1C4F] dark:text-[#ECECEA] tracking-tight leading-tight">
                          {activeItem.title}
                        </h2>
                        <div className="inline-flex items-center gap-2 font-mono text-[10px] bg-stone-100 dark:bg-[#2F2F2F] px-2.5 py-1 rounded-sm text-[#0E1C4F] dark:text-[#ECECEA] border border-[#CFC5B4]/40 dark:border-[#3A3A3A] font-semibold">
                          DURUM: {activeItem.status}
                        </div>
                      </div>

                      {/* Editorial Vision Story */}
                      <div className="space-y-2">
                        <h4 className="text-[10px] font-mono font-bold tracking-widest text-[#C23B40] dark:text-[#F26B6F] uppercase">AÇIKLAMA</h4>
                        <p className="font-serif italic text-base leading-relaxed text-[#0E1C4F]/90 dark:text-[#ECECEA] bg-[#FAF8F5]/80 dark:bg-[#262626]/80 p-5 border-l-2 border-[#F26B6F] rounded-r-lg relative">
                          {localNotes || "Açıklama yazılmadı."}
                        </p>
                      </div>

                      {/* Edisyon Notları */}
                      {localEditionNotes && (
                        <div className="p-4 bg-[#BBA591]/10 border border-[#BBA591]/30 rounded-xl space-y-1 text-xs">
                          <span className="block font-mono text-[10px] font-bold uppercase text-[#6A5E4C] dark:text-[#B8B6B2]">EDİSYON NOTLARI</span>
                          <p className="leading-relaxed italic text-[#0E1C4F]/80 dark:text-[#ECECEA]">{localEditionNotes}</p>
                        </div>
                      )}

                      {/* Catalog pieces list inside fullscreen modal */}
                      {activeItem.type === 'drop' && (
                        <div className="space-y-3 pt-4 border-t border-[#CFC5B4]/30 dark:border-[#3A3A3A]">
                          <h4 className="font-sans font-bold text-sm text-[#0E1C4F] dark:text-[#ECECEA] tracking-tight">Ürünler ({products.filter(p => p.metadata?.dropId === activeItem.id).length})</h4>
                          <div className="grid grid-cols-2 gap-3 max-h-[220px] overflow-y-auto pr-1">
                            {products.filter(p => p.metadata?.dropId === activeItem.id).map(p => (
                              <div
                                key={p.id}
                                className="p-2.5 bg-white dark:bg-[#2F2F2F] border border-[#CFC5B4] dark:border-[#3A3A3A] rounded-xl flex gap-2.5 items-center text-left cursor-pointer hover:border-[#F26B6F] transition-all"
                                onClick={() => {
                                  setIsFullScreenBrochure(false);
                                  onSelectItem(p.id);
                                }}
                              >
                                <div className={`w-10 h-10 rounded-lg overflow-hidden bg-stone-100 ${p.images?.[0] ? '' : 'dark:bg-[#3A3A3A]'} shrink-0`}>
                                  {p.images && p.images[0] ? (
                                    <img src={p.images[0]} alt="" className="w-full h-full object-cover" />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center"><ShoppingBag className="w-4 h-4 text-stone-300 dark:text-[#908E8A]" /></div>
                                  )}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <h5 className="font-serif font-bold text-xs text-[#0E1C4F] dark:text-[#ECECEA] truncate">{p.title}</h5>
                                  <p className="text-[11px] font-mono text-[#6A5E4C] dark:text-[#B8B6B2] capitalize truncate">{p.metadata?.category || 'Ürün'} • {p.metadata?.variantColor || '—'}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Decorative footer stamp */}
                    <div className="pt-8 border-t border-[#CFC5B4]/20 dark:border-[#3A3A3A] flex justify-between items-center text-[11px] font-mono text-[#6A5E4C] dark:text-[#B8B6B2]">
                      <span>Kems Company</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

          </div>
        </div>
      )}

      {/* Creation form modal overlays (Tema, Drop, Urun) */}
      {showCreateForm && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <form onSubmit={handleCreateMerch} className="bg-[#F3EFE8] dark:bg-[#262626] border-2 border-[#CFC5B4] dark:border-[#3A3A3A] rounded-xl max-w-md w-full p-6 space-y-4 paper-grain animate-in zoom-in-95 duration-200">
            <h3 className="font-sans font-bold text-lg text-[#0E1C4F] dark:text-[#ECECEA] border-b border-[#CFC5B4]/50 dark:border-[#3A3A3A] pb-2 capitalize tracking-tight">
              Yeni {showCreateForm === 'drop' ? 'drop' : 'ürün'}
            </h3>

            <div>
              <label className="block text-xs font-mono text-[#6A5E4C] dark:text-[#B8B6B2] mb-1">
                Ad *
              </label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="w-full text-xs bg-[#F6F1E7] dark:bg-[#2F2F2F] text-[#0E1C4F] dark:text-[#ECECEA] border border-[#CFC5B4] dark:border-[#3A3A3A] rounded p-2 focus:outline-hidden focus:border-[#F26B6F]"
                placeholder="Kayıttaki adı"
              />
            </div>

            <div>
              <label className="block text-xs font-mono text-[#6A5E4C] dark:text-[#B8B6B2] mb-1">
                Marka *
              </label>
              <select
                required
                value={createFormBrandId}
                onChange={(e) => setCreateFormBrandId(e.target.value)}
                className="w-full text-xs bg-[#F6F1E7] dark:bg-[#2F2F2F] text-[#0E1C4F] dark:text-[#ECECEA] border border-[#CFC5B4] dark:border-[#3A3A3A] rounded p-2"
              >
                <option value="">Seç</option>
                {brands.map(b => (
                  <option key={b.id} value={b.id}>{b.title}</option>
                ))}
              </select>
            </div>

            {showCreateForm === 'drop' && kurumlar.length > 0 && (
              <div>
                <label className="block text-xs font-mono text-[#6A5E4C] dark:text-[#B8B6B2] mb-1">
                  Kurum (evrende) — isteğe bağlı
                </label>
                <select
                  value={createFormKurumId}
                  onChange={(e) => setCreateFormKurumId(e.target.value)}
                  className="w-full text-xs bg-[#F6F1E7] dark:bg-[#2F2F2F] text-[#0E1C4F] dark:text-[#ECECEA] border border-[#CFC5B4] dark:border-[#3A3A3A] rounded p-2"
                >
                  <option value="">Kurumsuz — doğrudan marka</option>
                  {kurumlar.map(k => (
                    <option key={k.id} value={k.id}>{k.title}</option>
                  ))}
                </select>
                <p className="mt-1 text-[10px] text-[#6A5E4C] dark:text-[#B8B6B2] leading-snug">
                  Satan yine marka. Kurum, serinin adada kimden çıktığı.
                </p>
              </div>
            )}

            {showCreateForm === 'merch_urun' && (
              <>
                <div>
                  <label className="block text-xs font-mono text-[#6A5E4C] dark:text-[#B8B6B2] mb-1">
                    Drop
                  </label>
                  <select
                    required
                    value={selectedParentId}
                    onChange={(e) => setSelectedParentId(e.target.value)}
                    className="w-full text-xs bg-[#F6F1E7] dark:bg-[#2F2F2F] text-[#0E1C4F] dark:text-[#ECECEA] border border-[#CFC5B4] dark:border-[#3A3A3A] rounded p-2"
                  >
                    <option value="">Drop seç</option>
                    {activeDrops.map(d => (
                      <option key={d.id} value={d.id}>{d.title}</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-mono text-[#6A5E4C] dark:text-[#B8B6B2] mb-1">
                      Renk / Varyant
                    </label>
                    <input
                      type="text"
                      value={newVariantColor}
                      onChange={(e) => setNewVariantColor(e.target.value)}
                      className="w-full text-xs bg-[#F6F1E7] dark:bg-[#2F2F2F] text-[#0E1C4F] dark:text-[#ECECEA] border border-[#CFC5B4] dark:border-[#3A3A3A] rounded p-2"
                      placeholder="Ekru, Lacivert vb."
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-mono text-[#6A5E4C] dark:text-[#B8B6B2] mb-1">
                      Kategori
                    </label>
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                      className="w-full text-xs bg-[#F6F1E7] dark:bg-[#2F2F2F] text-[#0E1C4F] dark:text-[#ECECEA] border border-[#CFC5B4] dark:border-[#3A3A3A] rounded p-2"
                    >
                      <option value="giyim">Giyim</option>
                      <option value="baskı">Baskı / Poster</option>
                      <option value="aksesuar">Aksesuar</option>
                      <option value="diğer">Diğer</option>
                    </select>
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-mono text-[#6A5E4C] dark:text-[#B8B6B2] mb-1">
                Açıklama
              </label>
              <textarea
                rows={3}
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                className="w-full text-xs bg-[#F6F1E7] dark:bg-[#2F2F2F] text-[#0E1C4F] dark:text-[#ECECEA] border border-[#CFC5B4] dark:border-[#3A3A3A] rounded p-2"
                placeholder="İsteğe bağlı"
              />
            </div>

            <div className="flex justify-end gap-2 text-xs font-mono">
              <button
                type="button"
                onClick={() => setShowCreateForm(null)}
                className="px-3 py-1.5 border border-[#CFC5B4] dark:border-[#3A3A3A] rounded hover:bg-stone-100 dark:hover:bg-[#3A3A3A]"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-[#F26B6F] text-white dark:text-[#1C1C1C] rounded hover:bg-[#B23A40] dark:hover:bg-[#F58A8D]"
              >
                Oluştur
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
}
