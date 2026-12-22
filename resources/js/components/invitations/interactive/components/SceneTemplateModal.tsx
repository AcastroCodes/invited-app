import { useState } from 'react';
import {
  BedDouble,
  CalendarHeart,
  Clock,
  Film,
  Gift,
  Hash,
  Heart,
  HelpCircle,
  Images,
  ListChecks,
  MailOpen,
  Map as MapIcon,
  MapPin,
  Music,
  Plus,
  Shirt,
  Sparkles,
  Square,
  Type,
  Users,
  X,
} from 'lucide-react';
import {
  SCENE_TEMPLATES,
  SCENE_TEMPLATE_CATEGORIES,
  type SceneTemplateCategory,
  type SceneTemplateDefinition,
} from '../data/sceneTemplates';

interface SceneTemplateModalProps {
  insertHint?: string;
  onClose: () => void;
  onSelectTemplate: (template: SceneTemplateDefinition) => void;
}

function getTemplateIcon(id: string) {
  switch (id) {
    case 'monogram':
      return <Sparkles className="w-4 h-4" />;
    case 'cover':
      return <Type className="w-4 h-4" />;
    case 'invitation':
      return <MailOpen className="w-4 h-4" />;
    case 'ceremony':
      return <CalendarHeart className="w-4 h-4" />;
    case 'reception':
      return <MapPin className="w-4 h-4" />;
    case 'rsvp':
      return <Users className="w-4 h-4" />;
    case 'blank':
      return <Square className="w-4 h-4" />;
    case 'video':
      return <Film className="w-4 h-4" />;
    case 'gallery':
      return <Images className="w-4 h-4" />;
    case 'countdown':
      return <Clock className="w-4 h-4" />;
    case 'our-story':
      return <Heart className="w-4 h-4" />;
    case 'parents-court':
      return <Users className="w-4 h-4" />;
    case 'itinerary':
      return <ListChecks className="w-4 h-4" />;
    case 'dress-code':
      return <Shirt className="w-4 h-4" />;
    case 'gift-registry':
      return <Gift className="w-4 h-4" />;
    case 'lodging':
      return <BedDouble className="w-4 h-4" />;
    case 'faq':
      return <HelpCircle className="w-4 h-4" />;
    case 'playlist':
      return <Music className="w-4 h-4" />;
    case 'hashtag-album':
      return <Hash className="w-4 h-4" />;
    case 'location-map':
      return <MapIcon className="w-4 h-4" />;
    default:
      return <Plus className="w-4 h-4" />;
  }
}

export function SceneTemplateModal({
  insertHint,
  onClose,
  onSelectTemplate,
}: SceneTemplateModalProps) {
  const [activeCategory, setActiveCategory] = useState<'todas' | SceneTemplateCategory>('todas');

  const visibleCategories =
    activeCategory === 'todas'
      ? SCENE_TEMPLATE_CATEGORIES
      : SCENE_TEMPLATE_CATEGORIES.filter((c) => c.id === activeCategory);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[85vh] rounded-xl border border-[#d9c078]/30 bg-[#101916] text-[#f4efe2] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#d9c078]/16 flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 className="text-base font-medium text-[#f3e3b0]">Agregar escena</h2>
            <p className="text-xs text-[#92a59e] mt-0.5">
              {insertHint
                ? `${insertHint}.`
                : 'Elige una escena clásica o una nueva sección lista para personalizar.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar catálogo de escenas"
            className="w-8 h-8 rounded-md flex items-center justify-center text-[#9eb0a9] hover:text-[#f4efe2] hover:bg-white/5 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filter Bar */}
        <div className="px-6 py-2.5 border-b border-[#d9c078]/12 bg-[#0d1412] flex items-center gap-1.5 overflow-x-auto shrink-0">
          {(
            [
              { id: 'todas', label: `Todas (${SCENE_TEMPLATES.length})` },
              ...SCENE_TEMPLATE_CATEGORIES.map((c) => ({
                id: c.id,
                label: c.label,
              })),
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveCategory(tab.id)}
              className={`h-7 px-3 rounded text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                activeCategory === tab.id
                  ? 'bg-[#d9c078] text-[#10241e]'
                  : 'text-[#9eb0a9] hover:text-[#f4efe2] hover:bg-white/[0.04]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Catalog Grid */}
        <div className="flex-1 overflow-y-auto studio-scroll p-6 space-y-6">
          {visibleCategories.map((cat) => {
            const list = SCENE_TEMPLATES.filter((t) => t.category === cat.id);
            return (
              <section key={cat.id} className="space-y-3">
                <div className="flex items-baseline justify-between gap-2 border-b border-[#d9c078]/12 pb-1.5">
                  <h3 className="text-xs font-medium text-[#d9c078]">{cat.label}</h3>
                  <span className="text-[11px] text-[#7f938c]">{cat.description}</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {list.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => onSelectTemplate(tpl)}
                      className="group p-3.5 rounded-lg border border-[#d9c078]/16 bg-[#131e1a] hover:border-[#d9c078]/60 hover:bg-[#192823] text-left transition-colors flex flex-col gap-2 cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="w-8 h-8 rounded-md bg-[#d9c078]/12 border border-[#d9c078]/25 flex items-center justify-center text-[#ebd798] group-hover:bg-[#d9c078]/20 transition-colors">
                          {getTemplateIcon(tpl.id)}
                        </div>
                        {tpl.badge && (
                          <span className="text-[10px] font-medium text-[#ebd798] tracking-wide">
                            {tpl.badge}
                          </span>
                        )}
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs font-medium text-[#f4efe2] group-hover:text-[#f5e7b8]">
                          {tpl.label}
                        </p>
                        <p className="text-[11px] text-[#8fa29b] leading-snug line-clamp-2">
                          {tpl.description}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
