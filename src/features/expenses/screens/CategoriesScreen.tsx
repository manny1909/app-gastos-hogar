import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  ActivityIndicator,
  Button,
  Card,
  Dialog,
  Icon,
  IconButton,
  Portal,
  Text,
  TextInput,
  useTheme,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import { StateCard } from '@features/expenses/components';
import { useCategories } from '@features/expenses/hooks';

type CategoryItem = {
  id: number;
  name: string;
};

const categoryIcons: Record<string, string> = {
  Alimentación: 'silverware-fork-knife',
  Vivienda: 'home-outline',
  Transporte: 'bus',
  Servicios: 'lightning-bolt-outline',
  Salud: 'medical-bag',
  Otros: 'dots-horizontal-circle-outline',
};

export function CategoriesScreen() {
  const theme = useTheme();
  const {
    categories,
    error,
    loadCategories,
    loading,
    removeCategory,
    saveCategory,
    saving,
  } = useCategories();
  const [dialogVisible, setDialogVisible] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState<CategoryItem | null>(
    null,
  );
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState('');

  useFocusEffect(
    useCallback(() => {
      void loadCategories();
    }, [loadCategories]),
  );

  const openCreate = () => {
    setEditingId(null);
    setName('');
    setDialogVisible(true);
  };

  const openEdit = (category: CategoryItem) => {
    setEditingId(category.id);
    setName(category.name);
    setDialogVisible(true);
  };

  const handleSave = async () => {
    const saved = await saveCategory(editingId, name);

    if (saved) {
      setDialogVisible(false);
    }
  };

  const handleDelete = async () => {
    if (!categoryToDelete) {
      return;
    }

    const removed = await removeCategory(categoryToDelete.id);

    if (removed) {
      setCategoryToDelete(null);
    }
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.heading}>
          <View style={styles.headingText}>
            <Text variant="headlineMedium" style={styles.title}>
              Categorías
            </Text>
            <Text
              variant="bodyMedium"
              style={{ color: theme.colors.onSurfaceVariant }}
            >
              Organiza tus gastos con nombres fáciles de reconocer.
            </Text>
          </View>
          <Button icon="plus" mode="contained" onPress={openCreate}>
            Agregar
          </Button>
        </View>

        {error ? (
          <StateCard
            variant="error"
            icon="alert-circle-outline"
            title="No se pudo completar la acción"
            message={error}
            actionIcon="refresh"
            actionLabel="Volver a cargar"
            onAction={() => void loadCategories()}
          />
        ) : null}

        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator />
            <Text variant="bodyMedium">Cargando categorías...</Text>
          </View>
        ) : categories.length === 0 ? (
          <StateCard
            icon="shape-outline"
            title="Aún no hay categorías"
            message="Agrega una para clasificar tus gastos."
            actionIcon="plus"
            actionLabel="Agregar categoría"
            onAction={openCreate}
            actionMode="contained"
          />
        ) : (
          <View style={styles.list}>
            {categories.map((category) => (
              <Card key={category.id} mode="outlined" style={styles.card}>
                <Card.Content style={styles.row}>
                  <View
                    style={[
                      styles.categoryIcon,
                      { backgroundColor: theme.colors.primaryContainer },
                    ]}
                  >
                    <Icon
                      source={categoryIcons[category.name] ?? 'tag-outline'}
                      size={24}
                      color={theme.colors.primary}
                    />
                  </View>
                  <Text variant="titleMedium" style={styles.categoryName}>
                    {category.name}
                  </Text>
                  <IconButton
                    accessibilityLabel={`Editar ${category.name}`}
                    icon="pencil-outline"
                    size={22}
                    onPress={() => openEdit(category)}
                  />
                  <IconButton
                    accessibilityLabel={`Eliminar ${category.name}`}
                    icon="trash-can-outline"
                    iconColor={theme.colors.error}
                    onPress={() => setCategoryToDelete(category)}
                  />
                </Card.Content>
              </Card>
            ))}
          </View>
        )}
      </ScrollView>

      <Portal>
        <Dialog
          visible={dialogVisible}
          onDismiss={() => setDialogVisible(false)}
        >
          <Dialog.Title>
            {editingId === null ? 'Nueva categoría' : 'Editar categoría'}
          </Dialog.Title>
          <Dialog.Content>
            <TextInput
              autoFocus
              label="Nombre"
              mode="outlined"
              maxLength={40}
              value={name}
              onChangeText={setName}
              onSubmitEditing={() => void handleSave()}
              returnKeyType="done"
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button
              mode="outlined"
              disabled={saving}
              onPress={() => setDialogVisible(false)}
            >
              Cancelar
            </Button>
            <Button
              mode="contained"
              loading={saving}
              disabled={saving || !name.trim()}
              onPress={() => void handleSave()}
            >
              Guardar
            </Button>
          </Dialog.Actions>
        </Dialog>

        <Dialog
          visible={categoryToDelete !== null}
          onDismiss={() => setCategoryToDelete(null)}
        >
          <Dialog.Title>Eliminar categoría</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">
              ¿Quieres eliminar “{categoryToDelete?.name}”? Si tiene gastos
              asociados, primero tendrás que cambiarles la categoría.
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button
              mode="outlined"
              disabled={saving}
              onPress={() => setCategoryToDelete(null)}
            >
              Cancelar
            </Button>
            <Button
              mode="contained"
              buttonColor={theme.colors.error}
              textColor={theme.colors.onError}
              loading={saving}
              disabled={saving}
              onPress={() => void handleDelete()}
            >
              Eliminar
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  content: {
    gap: 20,
    padding: 24,
    paddingBottom: 40,
  },
  heading: {
    alignItems: 'flex-start',
    gap: 12,
  },
  headingText: {
    flex: 1,
    gap: 6,
  },
  title: {
    fontWeight: '700',
  },
  list: {
    gap: 12,
  },
  card: {
    borderRadius: 12,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 12,
  },
  categoryIcon: {
    alignItems: 'center',
    borderRadius: 24,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  categoryName: {
    flex: 1,
  },
  loading: {
    alignItems: 'center',
    gap: 12,
    minHeight: 140,
    justifyContent: 'center',
  },
});
