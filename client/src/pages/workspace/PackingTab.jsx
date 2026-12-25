import { useEffect, useState } from 'react';
import { Check, Loader2, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { api } from '../../services/api';
import { useToast } from '../../context/ToastContext';

export function PackingTab({ trip }) {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [completionPercent, setCompletionPercent] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [customLabel, setCustomLabel] = useState('');
  const [customCategory, setCustomCategory] = useState('Custom');

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getPacking(trip.id)
      .then((res) => {
        if (!active) return;
        setItems(res.packingList?.items || []);
        setCompletionPercent(res.packingList?.completionPercent || 0);
      })
      .catch((err) => showToast(err.message || 'Could not load packing checklist.', 'error'))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [trip.id]);

  const persist = async (nextItems) => {
    setItems(nextItems);
    const done = nextItems.filter((i) => i.checked).length;
    setCompletionPercent(nextItems.length ? Math.round((done / nextItems.length) * 100) : 0);
    setSaving(true);
    try {
      const res = await api.updatePacking(trip.id, nextItems);
      setCompletionPercent(res.packingList?.completionPercent || 0);
    } catch (err) {
      showToast(err.message || 'Could not save packing state.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleItem = (id) => {
    const next = items.map((i) => (i.id === id ? { ...i, checked: !i.checked } : i));
    persist(next);
  };

  const removeItem = (id) => {
    persist(items.filter((i) => i.id !== id));
  };

  const addCustom = (e) => {
    e.preventDefault();
    if (!customLabel.trim()) return;
    const next = [
      {
        id: `pack_${Date.now()}`,
        label: customLabel.trim(),
        category: customCategory,
        reason: 'Added by traveller',
        essential: false,
        checked: false,
      },
      ...items,
    ];
    setCustomLabel('');
    persist(next);
    showToast('Added item to checklist.', 'success');
  };

  const handleRegenerate = async () => {
    setLoading(true);
    try {
      const res = await api.regeneratePacking(trip.id);
      setItems(res.packingList?.items || []);
      setCompletionPercent(res.packingList?.completionPercent || 0);
      showToast('Refreshed packing list for your latest itinerary & weather.', 'success');
    } catch (err) {
      showToast(err.message || 'Could not regenerate list.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const grouped = items.reduce((acc, item) => {
    const cat = item.category || 'Essentials';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(item);
    return acc;
  }, {});

  if (loading) {
    return (
      <div className="py-16 flex flex-col items-center gap-3 text-slate-500">
        <Loader2 className="h-7 w-7 animate-spin text-tealbrand-600" />
        <p className="text-sm">Building your smart packing checklist...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Progress card */}
      <div className="bg-white rounded-2xl border border-sand-200 shadow-soft p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex-1 space-y-2">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-bold text-navy-900">
              Smart Packing Checklist · {trip.destination}
            </h2>
            <span className="text-sm font-bold text-tealbrand-700">
              {completionPercent}% packed
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-sand-200 overflow-hidden">
            <div
              className="h-full rounded-full bg-tealbrand-600 transition-all duration-300"
              style={{ width: `${completionPercent}%` }}
            />
          </div>
          <p className="text-xs text-slate-500">
            Tailored for {trip.durationDays} days, {trip.travelStyle.toLowerCase()} style, and{' '}
            {(trip.interests || []).join(', ') || 'general travel'}.{' '}
            {saving && <span className="text-tealbrand-700 font-medium">Saving...</span>}
          </p>
        </div>
        <button
          type="button"
          onClick={handleRegenerate}
          className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-navy-900 bg-sand-100 hover:bg-sand-200 px-4 py-2.5 rounded-xl transition shrink-0"
        >
          <RefreshCw className="h-3.5 w-3.5 text-tealbrand-600" />
          Regenerate
        </button>
      </div>

      {/* Add custom item */}
      <form
        onSubmit={addCustom}
        className="bg-white rounded-2xl border border-sand-200 shadow-soft p-4 flex flex-col sm:flex-row gap-3"
      >
        <input
          type="text"
          value={customLabel}
          onChange={(e) => setCustomLabel(e.target.value)}
          placeholder="Add a custom item (e.g. DSLR camera, sunglasses)..."
          className="flex-1 px-3.5 py-2.5 rounded-xl border border-sand-200 text-sm focus:outline-none focus:ring-2 focus:ring-tealbrand-500/40"
        />
        <select
          value={customCategory}
          onChange={(e) => setCustomCategory(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl border border-sand-200 bg-white text-sm"
        >
          <option value="Custom">Custom</option>
          <option value="Documents">Documents</option>
          <option value="Clothing">Clothing</option>
          <option value="Tech">Tech</option>
          <option value="Toiletries">Toiletries</option>
        </select>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 bg-tealbrand-600 hover:bg-tealbrand-700 text-white font-semibold text-sm px-5 py-2.5 rounded-xl transition"
        >
          <Plus className="h-4 w-4" />
          Add Item
        </button>
      </form>

      {/* Category lists */}
      <div className="grid md:grid-cols-2 gap-5">
        {Object.entries(grouped).map(([category, list]) => (
          <section
            key={category}
            className="bg-white rounded-2xl border border-sand-200 shadow-soft overflow-hidden"
          >
            <div className="px-5 py-3.5 bg-sand-50 border-b border-sand-200 flex items-center justify-between">
              <h3 className="font-bold text-sm text-navy-900">{category}</h3>
              <span className="text-xs text-slate-500 font-medium">
                {list.filter((i) => i.checked).length}/{list.length}
              </span>
            </div>
            <ul className="divide-y divide-sand-200">
              {list.map((item) => (
                <li
                  key={item.id}
                  className="px-5 py-3 flex items-start gap-3 hover:bg-sand-50/70 transition"
                >
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={item.checked}
                    onClick={() => toggleItem(item.id)}
                    className={`mt-0.5 h-5 w-5 rounded-md border flex items-center justify-center shrink-0 transition ${
                      item.checked
                        ? 'bg-tealbrand-600 border-tealbrand-600 text-white'
                        : 'border-slate-300 bg-white hover:border-tealbrand-500'
                    }`}
                  >
                    {item.checked && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => toggleItem(item.id)}
                      className={`text-left text-sm font-medium block ${
                        item.checked ? 'line-through text-slate-400' : 'text-navy-900'
                      }`}
                    >
                      {item.label}
                      {item.essential && !item.checked && (
                        <span className="ml-2 text-[10px] font-semibold uppercase tracking-wide bg-navy-50 text-navy-700 px-1.5 py-0.5 rounded">
                          Essential
                        </span>
                      )}
                    </button>
                    {item.reason && (
                      <span className="text-xs text-slate-500 block mt-0.5">{item.reason}</span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    aria-label={`Remove ${item.label}`}
                    className="p-1 text-slate-300 hover:text-red-500 transition"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
