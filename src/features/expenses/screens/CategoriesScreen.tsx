import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  ActivityIndicator,
  Button,
  Card,
  Dialog,
  HelperText,
  Icon,
  IconButton,
  Portal,
  RadioButton,
  SegmentedButtons,
  Switch,
  Text,
  TextInput,
  useTheme,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { CreateCategoryInput } from '@database/repositories';
import { StateCard } from '@features/expenses/components';
import { useCategories } from '@features/expenses/hooks';
import {
  HOUSEHOLD_COMPARISON_GROUPS,
  type Category,
  type CategoryIncomeOrigin,
  type ExpenseClassification,
  type HouseholdComparisonGroup,
  type IncomeBehavior,
} from '@features/expenses/types';
import {
  describeCategoryAttributes,
  getCategoryNatureLabel,
} from '@features/expenses/utils';

const categoryIcons: Record<string, string> = {
  Alimentación: 'silverware-fork-knife',
  Vivienda: 'home-outline',
  Transporte: 'bus',
  Servicios: 'lightning-bolt-outline',
  Salud: 'medical-bag',
  Otros: 'dots-horizontal-circle-outline',
  Salario: 'cash',
  'Aporte familiar': 'account-group',
  'Otros ingresos': 'cash-multiple',
  'Otros aportes familiares': 'account-multiple-plus-outline',
  'Préstamo realizado': 'hand-coin-outline',
  'Préstamo recibido': 'cash-fast',
  'Recuperación de préstamo': 'cash-refund',
  'Devolución de préstamo': 'cash-minus',
};

type CategoryFormState = {
  name: string;
  nature: 'expense' | 'income';
  classification: ExpenseClassification | '';
  comparisonGroup: HouseholdComparisonGroup | '';
  incomeOrigin: CategoryIncomeOrigin;
  behavior: IncomeBehavior;
  active: boolean;
};

function createEmptyForm(): CategoryFormState {
  return {
    name: '',
    nature: 'expense',
    classification: 'household',
    comparisonGroup: '',
    incomeOrigin: 'own',
    behavior: 'base',
    active: true,
  };
}

function formFromCategory(category: Category): CategoryFormState {
  const nature: 'expense' | 'income' =
    category.nature === 'income' ? 'income' : 'expense';
  const incomeOrigin: CategoryIncomeOrigin =
    category.incomeOrigin === 'family' ? 'family' : 'own';
  const rawBehavior =
    category.behavior === 'base' ||
    category.behavior === 'additional' ||
    category.behavior === 'family_contribution'
      ? category.behavior
      : null;
  const behavior: IncomeBehavior =
    rawBehavior &&
    !(incomeOrigin === 'own' && rawBehavior === 'family_contribution') &&
    !(incomeOrigin === 'family' && rawBehavior === 'base')
      ? rawBehavior
      : incomeOrigin === 'family'
        ? 'family_contribution'
        : 'base';

  return {
    name: category.name,
    nature,
    classification: category.classification ?? '',
    comparisonGroup: category.comparisonGroup ?? '',
    incomeOrigin,
    behavior,
    active: category.active,
  };
}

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
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(
    null,
  );
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [form, setForm] = useState<CategoryFormState>(createEmptyForm);

  useFocusEffect(
    useCallback(() => {
      void loadCategories();
    }, [loadCategories]),
  );

  const openCreate = () => {
    setEditingCategory(null);
    setForm(createEmptyForm());
    setDialogVisible(true);
  };

  const openEdit = (category: Category) => {
    if (category.nature === 'special') {
      return;
    }

    setEditingCategory(category);
    setForm(formFromCategory(category));
    setDialogVisible(true);
  };

  const updateForm = <K extends keyof CategoryFormState>(
    field: K,
    value: CategoryFormState[K],
  ) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleOriginChange = (value: string) => {
    if (value !== 'own' && value !== 'family') {
      return;
    }

    setForm((current) => {
      const nextBehavior: IncomeBehavior =
        value === 'family'
          ? current.behavior === 'additional'
            ? 'additional'
            : 'family_contribution'
          : current.behavior === 'additional'
            ? 'additional'
            : 'base';

      return {
        ...current,
        incomeOrigin: value,
        behavior: nextBehavior,
      };
    });
  };

  const handleSave = async () => {
    let input: CreateCategoryInput;

    if (form.nature === 'expense') {
      if (!form.classification) {
        return;
      }

      input = {
        name: form.name,
        nature: 'expense',
        classification: form.classification,
        comparisonGroup: form.comparisonGroup || null,
        active: form.active,
      };
    } else {
      input = {
        name: form.name,
        nature: 'income',
        incomeOrigin: form.incomeOrigin,
        behavior: form.behavior,
        active: form.active,
      };
    }

    const saved = await saveCategory(editingCategory?.id ?? null, input);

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

  const behaviorOptions: ReadonlyArray<{
    value: IncomeBehavior;
    label: string;
  }> =
    form.incomeOrigin === 'family'
      ? [
          {
            value: 'family_contribution',
            label: 'Aporte familiar (se suma a los flujos del hogar)',
          },
          { value: 'additional', label: 'Aporte adicional' },
        ]
      : [
          { value: 'base', label: 'Ingreso base' },
          { value: 'additional', label: 'Ingreso adicional' },
        ];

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
              Administra tus categorías de gastos e ingresos y las reglas que se
              aplican al registrar movimientos.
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
            message="Agrega una para clasificar tus gastos e ingresos."
            actionIcon="plus"
            actionLabel="Agregar categoría"
            onAction={openCreate}
            actionMode="contained"
          />
        ) : (
          <View style={styles.list}>
            {categories.map((category) => {
              const isSpecial = category.nature === 'special';
              const isSystem = category.isSystem || isSpecial;
              const badges = [
                getCategoryNatureLabel(category.nature),
                category.isSystem ? 'Sistema' : 'Personalizada',
                category.active ? null : 'Inactiva',
              ].filter(Boolean);

              return (
                <Card key={category.id} mode="outlined" style={styles.card}>
                  <Card.Content style={styles.row}>
                    <View
                      style={[
                        styles.categoryIcon,
                        { backgroundColor: theme.colors.primaryContainer },
                      ]}
                    >
                      <Icon
                        source={
                          categoryIcons[category.name] ??
                          (category.nature === 'income'
                            ? 'cash'
                            : isSpecial
                              ? 'hand-coin-outline'
                              : 'tag-outline')
                        }
                        size={24}
                        color={theme.colors.primary}
                      />
                    </View>
                    <View style={styles.categoryText}>
                      <Text variant="titleMedium">{category.name}</Text>
                      <Text
                        variant="bodySmall"
                        style={{ color: theme.colors.onSurfaceVariant }}
                      >
                        {badges.join(' · ')}
                      </Text>
                      <Text
                        variant="bodySmall"
                        style={{ color: theme.colors.onSurfaceVariant }}
                      >
                        {describeCategoryAttributes(category)}
                      </Text>
                    </View>
                    <IconButton
                      accessibilityLabel={
                        isSpecial
                          ? `${category.name}: categoría especial del sistema, no editable`
                          : `Editar ${category.name}`
                      }
                      icon="pencil-outline"
                      size={22}
                      disabled={isSpecial}
                      onPress={() => openEdit(category)}
                    />
                    {!isSystem ? (
                      <IconButton
                        accessibilityLabel={`Eliminar ${category.name}`}
                        icon="trash-can-outline"
                        iconColor={theme.colors.error}
                        onPress={() => setCategoryToDelete(category)}
                      />
                    ) : null}
                  </Card.Content>
                </Card>
              );
            })}
          </View>
        )}
      </ScrollView>

      <Portal>
        <Dialog
          visible={dialogVisible}
          onDismiss={() => {
            if (!saving) {
              setDialogVisible(false);
            }
          }}
          style={styles.dialog}
        >
          <Dialog.Title>
            {editingCategory ? 'Editar categoría' : 'Nueva categoría'}
          </Dialog.Title>
          <Dialog.Content>
            <ScrollView
              style={styles.dialogScroll}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.dialogContent}
            >
              <TextInput
                autoFocus
                testID="input-categoria-nombre"
                label="Nombre"
                mode="outlined"
                maxLength={40}
                value={form.name}
                onChangeText={(text) => updateForm('name', text)}
                onSubmitEditing={() => void handleSave()}
                returnKeyType="done"
              />

              {editingCategory?.isSystem ? (
                <View style={styles.fieldGroup}>
                  <Text variant="titleSmall">Naturaleza</Text>
                  <Text variant="bodyLarge">
                    {getCategoryNatureLabel(form.nature)}
                  </Text>
                  <HelperText type="info" visible style={styles.helperText}>
                    La naturaleza de una categoría del sistema no se puede
                    cambiar.
                  </HelperText>
                </View>
              ) : (
                <View style={styles.fieldGroup}>
                  <Text variant="titleSmall">Naturaleza *</Text>
                  <SegmentedButtons
                    value={form.nature}
                    onValueChange={(value) => {
                      if (value === 'expense' || value === 'income') {
                        updateForm('nature', value);
                      }
                    }}
                    buttons={[
                      { value: 'expense', label: 'Gasto' },
                      { value: 'income', label: 'Ingreso' },
                    ]}
                  />
                </View>
              )}

              {form.nature === 'expense' ? (
                <>
                  <View style={styles.fieldGroup}>
                    <Text variant="titleSmall">Clasificación *</Text>
                    <RadioButton.Group
                      value={form.classification}
                      onValueChange={(value) => {
                        if (value === 'personal' || value === 'household') {
                          updateForm('classification', value);
                        }
                      }}
                    >
                      <RadioButton.Item
                        label="Personal"
                        value="personal"
                        position="leading"
                        style={styles.radioItem}
                      />
                      <RadioButton.Item
                        label="Del hogar"
                        value="household"
                        position="leading"
                        style={styles.radioItem}
                      />
                    </RadioButton.Group>
                    <HelperText
                      type={form.classification ? 'info' : 'error'}
                      visible={!form.classification}
                      style={styles.helperText}
                    >
                      Selecciona si la categoría de gasto es Personal o Del
                      hogar.
                    </HelperText>
                  </View>

                  <View style={styles.fieldGroup}>
                    <Text variant="titleSmall">Grupo de comparación</Text>
                    <RadioButton.Group
                      value={form.comparisonGroup}
                      onValueChange={(value) => {
                        if (
                          value === '' ||
                          (HOUSEHOLD_COMPARISON_GROUPS as readonly string[]).includes(
                            value,
                          )
                        ) {
                          updateForm(
                            'comparisonGroup',
                            value as HouseholdComparisonGroup | '',
                          );
                        }
                      }}
                    >
                      <RadioButton.Item
                        label="Ninguno"
                        value=""
                        position="leading"
                        style={styles.radioItem}
                      />
                      {HOUSEHOLD_COMPARISON_GROUPS.map((group) => (
                        <RadioButton.Item
                          key={group}
                          label={group}
                          value={group}
                          position="leading"
                          style={styles.radioItem}
                        />
                      ))}
                    </RadioButton.Group>
                    <HelperText type="info" visible style={styles.helperText}>
                      Solo los gastos Del hogar con un grupo de comparación
                      suman al gasto real del hogar.
                    </HelperText>
                  </View>
                </>
              ) : (
                <>
                  <View style={styles.fieldGroup}>
                    <Text variant="titleSmall">Origen *</Text>
                    <RadioButton.Group
                      value={form.incomeOrigin}
                      onValueChange={handleOriginChange}
                    >
                      <RadioButton.Item
                        label="Propio"
                        value="own"
                        position="leading"
                        style={styles.radioItem}
                      />
                      <RadioButton.Item
                        label="Familiar"
                        value="family"
                        position="leading"
                        style={styles.radioItem}
                      />
                    </RadioButton.Group>
                  </View>

                  <View style={styles.fieldGroup}>
                    <Text variant="titleSmall">Comportamiento *</Text>
                    <RadioButton.Group
                      value={form.behavior}
                      onValueChange={(value) => {
                        if (
                          value === 'base' ||
                          value === 'additional' ||
                          value === 'family_contribution'
                        ) {
                          updateForm('behavior', value);
                        }
                      }}
                    >
                      {behaviorOptions.map((option) => (
                        <RadioButton.Item
                          key={option.value}
                          label={option.label}
                          value={option.value}
                          position="leading"
                          style={styles.radioItem}
                        />
                      ))}
                    </RadioButton.Group>
                  </View>
                </>
              )}

              <View style={styles.switchRow}>
                <Switch
                  accessibilityLabel="Categoría activa"
                  value={form.active}
                  onValueChange={(value) => updateForm('active', value)}
                />
                <View style={styles.switchText}>
                  <Text variant="bodyMedium">Activa</Text>
                  <Text
                    variant="bodySmall"
                    style={{ color: theme.colors.onSurfaceVariant }}
                  >
                    Si la desactivas, no aparecerá al registrar movimientos
                    nuevos, pero se conservarán los históricos.
                  </Text>
                </View>
              </View>

              {editingCategory ? (
                <HelperText type="info" visible style={styles.helperText}>
                  Los cambios de clasificación, origen, comportamiento o grupo
                  de comparación solo se aplican a los movimientos nuevos. Los
                  movimientos ya registrados conservan sus datos.
                </HelperText>
              ) : null}

              {error ? (
                <Text variant="bodyMedium" style={{ color: theme.colors.error }}>
                  {error}
                </Text>
              ) : null}
            </ScrollView>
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
              disabled={
                saving ||
                !form.name.trim() ||
                (form.nature === 'expense' && !form.classification)
              }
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
              ¿Quieres eliminar “{categoryToDelete?.name}”? Si tiene gastos o
              ingresos asociados, primero tendrás que cambiarles la categoría.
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
  categoryText: {
    flex: 1,
    gap: 2,
  },
  loading: {
    alignItems: 'center',
    gap: 12,
    minHeight: 140,
    justifyContent: 'center',
  },
  dialog: {
    maxHeight: '90%',
  },
  dialogScroll: {
    maxHeight: 460,
  },
  dialogContent: {
    gap: 12,
  },
  fieldGroup: {
    gap: 4,
  },
  radioItem: {
    minHeight: 48,
  },
  helperText: {
    fontSize: 14,
    lineHeight: 20,
  },
  switchRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 12,
  },
  switchText: {
    flex: 1,
    gap: 2,
  },
});
