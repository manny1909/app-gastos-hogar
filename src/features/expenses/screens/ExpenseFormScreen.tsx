import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { type NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  ActivityIndicator,
  Button,
  Card,
  Dialog,
  HelperText,
  Menu,
  Portal,
  Text,
  TextInput,
  useTheme,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { RootStackParamList } from '@app/navigation/AppNavigator';
import { useExpenseForm } from '@features/expenses/hooks';

type Props = NativeStackScreenProps<RootStackParamList, 'ExpenseForm'>;

export function ExpenseFormScreen({ navigation, route }: Props) {
  const expenseId = route.params?.expenseId;
  const {
    categories,
    deleting,
    error,
    expense,
    fieldErrors,
    isEditing,
    loadError,
    loading,
    remove,
    save,
    saving,
    setField,
    values,
  } = useExpenseForm(expenseId);
  const [categoryMenuVisible, setCategoryMenuVisible] = useState(false);
  const [deleteDialogVisible, setDeleteDialogVisible] = useState(false);
  const theme = useTheme();

  useEffect(() => {
    navigation.setOptions({
      title: isEditing ? 'Editar gasto' : 'Nuevo gasto',
    });
  }, [isEditing, navigation]);

  const selectedCategory = categories.find(
    (category) => String(category.id) === values.categoryId,
  );
  const inlineMessage = error ?? loadError;

  const fatalLoadError = Boolean(loadError && !loading && isEditing && !expense);

  if (loading) {
    return (
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
      >
        <View style={styles.loadingState}>
          <ActivityIndicator />
          <Text variant="bodyMedium">Cargando formulario...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (fatalLoadError) {
    return (
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
      >
        <View style={styles.container}>
          <Card mode="outlined" style={styles.card}>
            <Card.Content style={styles.content}>
              <Text variant="headlineSmall">No se pudo cargar el gasto</Text>
              <Text
                variant="bodyMedium"
                style={{ color: theme.colors.error }}
              >
                {loadError}
              </Text>
              <Button mode="contained" onPress={() => navigation.goBack()}>
                Volver
              </Button>
            </Card.Content>
          </Card>
        </View>
      </SafeAreaView>
    );
  }

  const handleSave = async () => {
    const savedExpense = await save();

    if (savedExpense) {
      navigation.goBack();
    }
  };

  const handleDelete = async () => {
    const deleted = await remove();

    if (deleted) {
      navigation.goBack();
    }
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <Card mode="outlined" style={styles.card}>
          <Card.Content style={styles.content}>
            <Text variant="headlineSmall">
              {isEditing ? 'Editar gasto' : 'Nuevo gasto'}
            </Text>

            <TextInput
              testID="input-fecha"
              label="Fecha"
              mode="outlined"
              maxLength={10}
              value={values.date}
              onChangeText={(text) => setField('date', text)}
              placeholder="AAAA-MM-DD"
              error={Boolean(fieldErrors.date)}
            />
            <HelperText
              type={fieldErrors.date ? 'error' : 'info'}
              visible
            >
              {fieldErrors.date ?? 'Formato AAAA-MM-DD. Ejemplo: 2026-11-22.'}
            </HelperText>

            <TextInput
              testID="input-descripcion"
              label="Descripción"
              mode="outlined"
              multiline
              numberOfLines={3}
              value={values.description}
              onChangeText={(text) => setField('description', text)}
              error={Boolean(fieldErrors.description)}
            />
            <HelperText
              type={fieldErrors.description ? 'error' : 'info'}
              visible
            >
              {fieldErrors.description ?? 'Describe el gasto realizado.'}
            </HelperText>

            <TextInput
              testID="input-valor"
              label="Valor"
              mode="outlined"
              keyboardType="number-pad"
              value={values.amount}
              onChangeText={(text) => setField('amount', text)}
              error={Boolean(fieldErrors.amount)}
            />
            <HelperText
              type={fieldErrors.amount ? 'error' : 'info'}
              visible
            >
              {fieldErrors.amount ??
                (isEditing && expense && !Number.isInteger(expense.amount)
                  ? 'El importe fraccionario existente se conserva si no lo cambias.'
                  : 'Pesos colombianos sin decimales. Ejemplo: 12500.')}
            </HelperText>

            <Menu
              visible={categoryMenuVisible}
              onDismiss={() => setCategoryMenuVisible(false)}
              anchor={
                <Button
                  mode="outlined"
                  icon="shape-outline"
                  onPress={() => setCategoryMenuVisible(true)}
                  disabled={categories.length === 0}
                >
                  {selectedCategory ? selectedCategory.name : 'Sin categoría'}
                </Button>
              }
            >
              <Menu.Item
              testID="menu-sin-categoria"
              leadingIcon="close-circle-outline"
              title="Sin categoría"
              onPress={() => {
                setField('categoryId', '');
                setCategoryMenuVisible(false);
              }}
            />
              {categories.map((category) => (
                <Menu.Item
                  key={category.id}
                  title={category.name}
                  onPress={() => {
                    setField('categoryId', String(category.id));
                    setCategoryMenuVisible(false);
                  }}
                />
              ))}
            </Menu>

            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              {categories.length === 0
                ? 'No hay categorías registradas. El gasto se guardará sin categoría.'
                : 'Selecciona una categoría opcional para este gasto.'}
            </Text>

            {inlineMessage ? (
              <Text variant="bodyMedium" style={{ color: theme.colors.error }}>
                {inlineMessage}
              </Text>
            ) : null}

            <View style={styles.actions}>
              <Button
              testID="btn-submit"
              mode="contained"
              loading={saving}
              disabled={saving || deleting}
              onPress={handleSave}
            >
              {isEditing ? 'Actualizar gasto' : 'Guardar gasto'}
            </Button>

              {isEditing ? (
                <Button
              testID="btn-eliminar"
              mode="outlined"
              textColor={theme.colors.error}
              loading={deleting}
              disabled={saving || deleting}
              onPress={() => setDeleteDialogVisible(true)}
            >
              Eliminar gasto
            </Button>
              ) : null}
            </View>
          </Card.Content>
        </Card>
      </ScrollView>

      <Portal>
        <Dialog
          visible={deleteDialogVisible}
          onDismiss={() => setDeleteDialogVisible(false)}
        >
          <Dialog.Title>Eliminar gasto</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">
              Este gasto será eliminado de forma permanente.
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDeleteDialogVisible(false)}>
              Cancelar
            </Button>
            <Button
              textColor={theme.colors.error}
              onPress={async () => {
                setDeleteDialogVisible(false);
                await handleDelete();
              }}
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
  scrollContent: {
    padding: 24,
  },
  container: {
    flex: 1,
    padding: 24,
  },
  loadingState: {
    alignItems: 'center',
    flex: 1,
    gap: 12,
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    borderRadius: 8,
  },
  content: {
    gap: 4,
  },
  actions: {
    gap: 12,
    marginTop: 8,
  },
});
