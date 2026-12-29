import { useCallback, useState } from 'react';

import { CategoryRepository } from '@database/repositories';
import type { CreateCategoryInput } from '@database/repositories';
import type { Category } from '@features/expenses/types';

export function useCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      setCategories(await CategoryRepository.findAll());
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'No se pudieron cargar las categorías.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const saveCategory = useCallback(
    async (id: number | null, input: CreateCategoryInput) => {
      setSaving(true);
      setError(null);

      try {
        if (id === null) {
          await CategoryRepository.create(input);
        } else {
          await CategoryRepository.update(id, input);
        }
        await loadCategories();
        return true;
      } catch (saveError) {
        setError(
          saveError instanceof Error
            ? saveError.message
            : 'No se pudo guardar la categoría.',
        );
        return false;
      } finally {
        setSaving(false);
      }
    },
    [loadCategories],
  );

  const removeCategory = useCallback(
    async (id: number) => {
      setSaving(true);
      setError(null);

      try {
        await CategoryRepository.remove(id);
        await loadCategories();
        return true;
      } catch (removeError) {
        setError(
          removeError instanceof Error
            ? removeError.message
            : 'No se pudo eliminar la categoría.',
        );
        return false;
      } finally {
        setSaving(false);
      }
    },
    [loadCategories],
  );

  return {
    categories,
    error,
    loadCategories,
    loading,
    removeCategory,
    saveCategory,
    saving,
  };
}
