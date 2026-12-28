import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Edit3,
  Trash2,
  Copy,
  Layers,
  ArrowLeft,
  Mail,
  Search,
  X,
  Loader2,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import api from '../../lib/api';
import {
  CardBuilderModal,
  type CardConfigData,
} from '../../components/invitations/interactive/components/CardBuilderModal';
import { THEME_PRESETS } from '../../components/invitations/interactive/data/defaultInvitation';

interface SavedCard {
  id: number;
  name: string;
  config: CardConfigData;
  updated_at?: string;
}

export default function CardsManager() {
  const navigate = useNavigate();
  const { cardId } = useParams<{ cardId?: string }>();
  const [searchParams] = useSearchParams();
  const returnTo = searchParams.get('returnTo');

  const [cards, setCards] = useState<SavedCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [editingCard, setEditingCard] = useState<SavedCard | null>(null);
  const [showBuilder, setShowBuilder] = useState(false);

  const loadCards = async () => {
    setLoading(true);
    try {
      const res = await api.get('/invitation-cards');
      const list: SavedCard[] = res.data?.data || res.data || [];
      setCards(list);
      if (cardId) {
        if (cardId === 'new') {
          setEditingCard(null);
          setShowBuilder(true);
        } else {
          const found = list.find((c) => String(c.id) === String(cardId)) || null;
          setEditingCard(found);
          setShowBuilder(true);
        }
      } else {
        setShowBuilder(false);
        setEditingCard(null);
      }
    } catch {
      setCards([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCards();
  }, [cardId]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return cards;
    return cards.filter((c) => c.name.toLowerCase().includes(q));
  }, [cards, search]);

  const totalCards = cards.length;
  const animatedCards = cards.filter((c) =>
    (c.config?.layers || []).some((l) => (l.actions?.length || 0) > 0 || (l.keyframes?.length || 0) > 0),
  ).length;
  const totalLayers = cards.reduce((acc, c) => acc + (c.config?.layers?.length || 0), 0);

  const handleDelete = async (id: number) => {
    if (!confirm('¿Eliminar esta tarjeta?')) return;
    try {
      await api.delete(`/invitation-cards/${id}`);
      setCards((prev) => prev.filter((c) => c.id !== id));
    } catch {
      // ignore
    }
  };

  const handleDuplicate = async (card: SavedCard) => {
    try {
      const res = await api.post('/invitation-cards', {
        name: `${card.name} (copia)`,
        config: card.config,
      });
      const saved = res.data?.data;
      if (saved) setCards((prev) => [...prev, saved]);
    } catch {
      // ignore
    }
  };

  if (showBuilder) {
    return (
      <CardBuilderModal
        embedded
        initialTheme={
          (THEME_PRESETS[0] as any)?.theme ||
          (THEME_PRESETS[0] as any) || {
            backgroundColor: '#1e293b',
            accentColor: '#d9c078',
            textPrimary: '#f4efe2',
          }
        }
        initialName={editingCard?.name || ''}
        initialConfig={editingCard?.config}
        onClose={() => {
          setShowBuilder(false);
          setEditingCard(null);
          navigate(returnTo || '/cards');
        }}
        onSave={async (name, config) => {
          if (editingCard) {
            const res = await api.put(`/invitation-cards/${editingCard.id}`, { name, config });
            const saved = res.data?.data || { id: editingCard.id, name, config };
            setCards((prev) => prev.map((c) => (c.id === editingCard.id ? saved : c)));
            setEditingCard(saved);
          } else {
            const res = await api.post('/invitation-cards', { name, config });
            const saved = res.data?.data;
            if (saved) {
              setCards((prev) => [...prev, saved]);
              setEditingCard(saved);
            }
          }
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* HEADER IGUAL A APPMOVILLIST */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          {returnTo && (
            <button
              type="button"
              onClick={() => navigate(returnTo)}
              className="px-3 py-2 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-color)',
                color: 'var(--text-main)',
              }}
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Volver a la invitación
            </button>
          )}
          <div>
            <h1 className="text-2xl font-bold leading-tight" style={{ color: 'var(--text-main)' }}>
              Tarjetas de Apertura
            </h1>
            <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              Gestión de Tarjetas
            </p>
          </div>
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2"
            style={{ color: 'var(--text-muted)' }}
          />
          <input
            type="text"
            placeholder="Buscar tarjetas..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg py-2.5 pl-10 pr-4 text-sm outline-none transition-colors"
            style={{
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-main)',
            }}
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 hover:opacity-70"
              style={{ color: 'var(--text-muted)' }}
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* ESTADÍSTICAS SUPERIORES IGUALES A APPMOVILLIST */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div
          className="rounded-xl p-4"
          style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)' }}
        >
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-lg"
              style={{ backgroundColor: 'var(--primary-accent-light)', color: 'var(--primary-accent)' }}
            >
              <Mail size={20} />
            </div>
            <div>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Total Tarjetas
              </p>
              <p className="text-xl font-bold" style={{ color: 'var(--text-main)' }}>
                {totalCards}
              </p>
            </div>
          </div>
        </div>

        <div
          className="rounded-xl p-4"
          style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)' }}
        >
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-lg"
              style={{ backgroundColor: 'rgba(82,183,136,0.15)', color: 'var(--success)' }}
            >
              <CheckCircle2 size={20} />
            </div>
            <div>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Con Animación
              </p>
              <p className="text-xl font-bold" style={{ color: 'var(--text-main)' }}>
                {animatedCards}
              </p>
            </div>
          </div>
        </div>

        <div
          className="rounded-xl p-4"
          style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)' }}
        >
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-lg"
              style={{ backgroundColor: 'rgba(217,192,120,0.15)', color: 'var(--primary-accent)' }}
            >
              <Layers size={20} />
            </div>
            <div>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Capas Totales
              </p>
              <p className="text-xl font-bold" style={{ color: 'var(--text-main)' }}>
                {totalLayers}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* LISTADO / CUADRÍCULA CON ESTILO IDÉNTICO A APPMOVILLIST */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <Loader2 size={32} className="animate-spin" style={{ color: 'var(--primary-accent)' }} />
          <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            Cargando tarjetas de apertura...
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Mail size={64} className="mb-4 opacity-40" style={{ color: 'var(--text-muted)' }} />
          <h3 className="text-lg font-semibold" style={{ color: 'var(--text-main)' }}>
            {cards.length === 0 ? 'No tienes tarjetas aún' : 'No hay resultados'}
          </h3>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
            {cards.length === 0 ? 'Crea tu primera tarjeta para empezar' : 'Intenta ajustar la búsqueda'}
          </p>
          {cards.length === 0 && (
            <button
              onClick={() => {
                setEditingCard(null);
                setShowBuilder(true);
              }}
              className="mt-5 inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium text-white transition-opacity hover:opacity-90 cursor-pointer"
              style={{ backgroundColor: 'var(--primary-accent)' }}
            >
              <Plus size={18} />
              Agregar Tarjeta
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {/* PRIMER ITEM: TARJETA CON BORDE DASHED PARA AGREGAR TARJETA */}
          <button
            onClick={() => navigate('/cards/new/designer')}
            className="flex min-h-[120px] flex-col items-center justify-center gap-3 p-4 transition-opacity hover:opacity-80 cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderTop: '2px solid var(--primary-accent)',
              borderBottom: '2px solid var(--primary-accent)',
              borderLeft: '1px dashed var(--border-color)',
              borderRight: '1px dashed var(--border-color)',
            }}
          >
            <div
              className="flex h-10 w-10 items-center justify-center rounded-full"
              style={{ backgroundColor: 'var(--primary-accent-light)', color: 'var(--primary-accent)' }}
            >
              <Plus size={22} />
            </div>
            <span className="text-sm font-semibold" style={{ color: 'var(--primary-accent)' }}>
              Agregar Tarjeta
            </span>
          </button>

          {filtered.map((card) => (
            <div
              key={card.id}
              className="rounded-xl p-4 flex flex-col justify-between gap-4"
              style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)' }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-sm font-bold truncate" style={{ color: 'var(--text-main)' }}>
                    {card.name}
                  </h3>
                  <p className="text-xs mt-0.5 flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
                    <Sparkles size={12} />
                    {card.config?.layers?.length || 0} capas configuradas
                  </p>
                </div>
              </div>

              <div
                className="flex items-center justify-between gap-2 pt-3 border-t"
                style={{ borderColor: 'var(--border-color)' }}
              >
                <button
                  type="button"
                  onClick={() => navigate(`/cards/${card.id}/designer`)}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
                  style={{ backgroundColor: 'var(--primary-accent)' }}
                >
                  <Edit3 className="w-3.5 h-3.5" /> Diseñar
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleDuplicate(card)}
                    className="p-1.5 rounded-lg border hover:bg-white/5 cursor-pointer"
                    style={{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }}
                    title="Duplicar"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(card.id)}
                    className="p-1.5 rounded-lg border hover:text-rose-400 cursor-pointer"
                    style={{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }}
                    title="Eliminar"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
