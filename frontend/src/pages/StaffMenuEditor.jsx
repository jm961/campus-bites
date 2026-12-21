import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import MenuItemForm from '../features/admin/MenuItemForm.jsx';
import ModifierGroupsEditor from '../features/admin/ModifierGroupsEditor.jsx';
import NutritionEditor from '../features/admin/NutritionEditor.jsx';
import { useAuth } from '../features/auth/AuthProvider.jsx';
import { useOrderingFlow } from '../features/ordering/OrderingProvider.jsx';
import { useMenu } from '../features/ordering/useMenu.js';
import { apiRequest } from '../lib/api.js';
import { isItemId } from '../lib/cart.js';
import { nutritionUpdate } from '../lib/nutrition.js';
import PageUnavailable from './PageUnavailable.jsx';

function ItemEditor({ item, categories, photos }) {
  const [recipe, setRecipe] = useState(null);
  const [groups, setGroups] = useState(item.modifierGroups ?? []);
  const navigate = useNavigate();
  const { retrySession } = useAuth();
  const { menu } = useOrderingFlow();

  async function save(input) {
    const body = { ...input, modifierGroups: groups };
    if (recipe) body.nutrition = nutritionUpdate(recipe);
    try {
      const { item: saved } = await apiRequest(`/api/admin/menu/${encodeURIComponent(item.id)}`, {
        method: 'PATCH', body,
      });
      menu.refresh();
      navigate('/admin', { state: { menuNotice: `${saved.name} saved.` } });
    } catch (problem) {
      if (problem.status === 401) void retrySession();
      throw problem;
    }
  }

  return (
    <MenuItemForm item={item} categories={categories} photos={photos} labelledBy="staff-editor-heading"
      onSave={save} onCancel={() => navigate('/admin')}>
      <NutritionEditor original={item.nutrition} draft={recipe} onChange={setRecipe} />
      <ModifierGroupsEditor groups={groups} onChange={setGroups} />
    </MenuItemForm>
  );
}

export default function StaffMenuEditor() {
  const { itemId } = useParams();
  const catalog = useMenu();
  const item = catalog.items.find(({ id }) => id === itemId);
  if (!isItemId(itemId) || (!item && catalog.status === 'ready')) return <PageUnavailable />;

  return (
    <section className="site-container content-page">
      <div className="mx-auto max-w-3xl">
        <Link className="text-link mb-4 min-h-11" to="/admin"><ArrowLeft size={17} aria-hidden="true" /> Back to staff</Link>
        <h1 className="page-title" id="staff-editor-heading">Edit menu item</h1>
        {item && <ItemEditor key={item.id} item={item} categories={catalog.categories} photos={catalog.photos} />}
        {!item && catalog.error && <p className="text-sm text-brand" role="alert">{catalog.error} <button type="button" className="text-link" onClick={catalog.refresh}>Retry menu</button></p>}
        {!item && catalog.status === 'loading' && <p className="text-muted" role="status">Loading menu item…</p>}
      </div>
    </section>
  );
}
