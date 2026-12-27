import { useEffect, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { type NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  ActivityIndicator,
  Button,
  Card,
  Dialog,
  HelperText,
  Menu,
  Portal,
  RadioButton,
  Text,
  TextInput as PaperTextInput,
  useTheme,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { RootStackParamList } from '@app/navigation/AppNavigator';
import { StateCard } from '@features/expenses/components';
import { useIncomeForm } from '@features/incomes/hooks';

type Props = NativeStackScreenProps<RootStackParamList, 'IncomeForm'>;

type IncomeCategoryOption = {
  value: 'salary' | 'family_contribution' | 'other';
  label: string;
  icon: string;
};

const INCOME_CATEGORY_OPTIONS: IncomeCategoryOption[] = [
  { value: 'salary', label: 'Salario', icon: 'cash' },
  { value: 'family_contribution', label: 'Aporte familiar', icon: 'account-group' },
  { value: 'other', label: 'Otros ingresos', icon: 'cash-multiple' },
];

export function IncomeFormScreen({ navigation, route }: Props) {
  const incomeId = route.params?.incomeId;
  const {
    deleting,
    error,
    income,
    fieldErrors,
    isEditing,
    loadError,
    loading,
    remove,
    save,
    saving,
    setField,
    values,
  } = useIncomeForm(incomeId);
  const [deleteDialogVisible, setDeleteDialogVisible] = useState(false);
  const theme = useTheme();

  useEffect(() => {
    navigation.setOptions({
      title: isEditing ? 'Editar ingreso' : 'Nuevo ingreso',
    });
  }, [isEditing, navigation]);

  const inlineMessage = error ?? loadError;

  const fatalLoadError = Boolean(loadError && !loading && isEditing && !income);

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
          <StateCard
            variant="error"
            icon="alert-circle-outline"
            title="No se pudo cargar el ingreso"
            message={loadError ?? 'Inténtalo de nuevo.'}
            actionIcon="arrow-left"
            actionMode="contained"
            actionLabel="Volver"
            onAction={() => navigation.goBack()}
          />
        </View>
      </SafeAreaView>
    );
  }

  const handleSave = async () => {
    const savedIncome = await save();

    if (savedIncome) {
      navigation.goBack();
    }
  };

  const handleDelete = async () => {
    const deleted = await remove();

    if (deleted) {
      navigation.goBack();
    }
  };

  const selectedCategoryOption = INCOME_CATEGORY_OPTIONS.find(
    (option) => option.value === values.category,
  );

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
              {isEditing ? 'Editar ingreso' : 'Nuevo ingreso'}
            </Text>

            <PaperTextInput
              testID="input-fecha"
              label="Fecha"
              mode="outlined"
              editable={false}
              value={values.date}
              placeholder="AAAA-MM-DD"
              error={Boolean(fieldErrors.date)}
              style={styles.textInput}
              onPress={() => {}}
            />
            <HelperText
              type={fieldErrors.date ? 'error' : 'info'}
              visible
            >
              {fieldErrors.date ?? 'Fecha obligatoria.'}
            </HelperText>

            <PaperTextInput
              testID="input-descripcion"
              label="Descripción"
              mode="outlined"
              multiline
              numberOfLines={3}
              value={values.description}
              onChangeText={(text) => setField('description', text)}
              error={Boolean(fieldErrors.description)}
              style={styles.textInput}
            />
            <HelperText
              type={fieldErrors.description ? 'error' : 'info'}
              visible
            >
              {fieldErrors.description ?? 'Describe el ingreso recibido.'}
            </HelperText>

            <PaperTextInput
              testID="input-valor"
              label="Valor"
              mode="outlined"
              keyboardType="number-pad"
              value={values.amount}
              onChangeText={(text) => setField('amount', text)}
              error={Boolean(fieldErrors.amount)}
              style={styles.textInput}
            />
            <HelperText
              type={fieldErrors.amount ? 'error' : 'info'}
              visible
            >
              {fieldErrors.amount ??
                'Pesos colombianos sin decimales. Ejemplo: 12500.'}
            </HelperText>

            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              Origen *
            </Text>
            <RadioButton.Group
              value={values.origin as 'own' | 'family'}
              onValueChange={(value) => {
                setField('origin', value as 'own' | 'family');
              }}
            >
              <RadioButton.Item
                testID="origin-own"
                label="Ingreso propio"
                value="own"
                position="leading"
              />
              <RadioButton.Item
                testID="origin-family"
                label="Aporte familiar"
                value="family"
                position="leading"
              />
            </RadioButton.Group>
            <HelperText
              type={fieldErrors.origin ? 'error' : 'info'}
              visible
            >
              {fieldErrors.origin ??
                'Indica si el ingreso es propio o un aporte familiar.'}
            </HelperText>

            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              Categoría *
            </Text>
            <Menu
              visible={false}
              onDismiss={() => {}}
              anchor={
                <Button
                  mode="outlined"
                  icon="category"
                  onPress={() => {}}
                  disabled
                >
                  {selectedCategoryOption?.label ?? 'Otros ingresos'}
                </Button>
              }
            >
              {INCOME_CATEGORY_OPTIONS.map((option) => (
                <Menu.Item
                  key={option.value}
                  testID={`menu-${option.value}`}
                  leadingIcon={option.icon}
                  title={option.label}
                  onPress={() => {
                    setField('category', option.value);
                  }}
                />
              ))}
            </Menu>

            <PaperTextInput
              testID="input-observacion"
              label="Observación (opcional)"
              mode="outlined"
              multiline
              numberOfLines={2}
              value={values.observation}
              onChangeText={(text) => setField('observation', text)}
              style={styles.textInput}
            />
            <HelperText type="info" visible>
              Observación opcional para explicar el origen del ingreso.
            </HelperText>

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
                {isEditing ? 'Actualizar ingreso' : 'Guardar ingreso'}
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
                  Eliminar ingreso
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
          <Dialog.Title>Eliminar ingreso</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">
              Este ingreso será eliminado de forma permanente.
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button
              mode="outlined"
              onPress={() => setDeleteDialogVisible(false)}
            >
              Cancelar
            </Button>
            <Button
              mode="contained"
              buttonColor={theme.colors.error}
              textColor={theme.colors.onError}
              loading={deleting}
              disabled={deleting}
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
  textInput: {
    marginBottom: 8,
  },
  actions: {
    gap: 12,
    marginTop: 8,
  },
});
