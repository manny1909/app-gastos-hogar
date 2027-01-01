import { useEffect, useState } from 'react';
import {
  Keyboard,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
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
import { OutlinedSelectorButton } from '@shared/components/OutlinedSelectorButton';
import { StateCard } from '@features/expenses/components';
import {
  formatCurrency,
  validateCategoryForIncome,
} from '@features/expenses/utils';
import { useIncomeForm } from '@features/incomes/hooks';

type Props = NativeStackScreenProps<RootStackParamList, 'IncomeForm'>;

function toDatePickerValue(dateText: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateText.trim());

  if (!match) {
    return new Date();
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return new Date();
  }

  return date;
}

export function IncomeFormScreen({ navigation, route }: Props) {
  const incomeId = route.params?.incomeId;
  const {
    categories,
    deleting,
    error,
    income,
    fieldErrors,
    isEditing,
    loadError,
    loading,
    loanOptions,
    remove,
    save,
    saving,
    setField,
    values,
  } = useIncomeForm(incomeId);
  const [categoryMenuVisible, setCategoryMenuVisible] = useState(false);
  const [loanMenuVisible, setLoanMenuVisible] = useState(false);
  const [deleteDialogVisible, setDeleteDialogVisible] = useState(false);
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const theme = useTheme();
  const selectedCategory = categories.find(
    (category) => String(category.id) === values.categoryId,
  );
  const screenTitle = isEditing
    ? 'Editar ingreso'
    : 'Nuevo ingreso';

  useEffect(() => {
    navigation.setOptions({ title: screenTitle });
  }, [navigation, screenTitle]);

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

  const showDatePicker = () => {
    Keyboard.dismiss();
    setDatePickerVisible(true);
  };

  const hideDatePicker = () => {
    setDatePickerVisible(false);
  };

  const handleDateChange = (_event: unknown, selectedDate?: Date) => {
    hideDatePicker();

    if (!selectedDate) {
      return;
    }

    const year = selectedDate.getFullYear();
    const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
    const day = String(selectedDate.getDate()).padStart(2, '0');
    setField('date', `${year}-${month}-${day}`);
  };

  const selectableCategories = categories.filter(
    (category) =>
      validateCategoryForIncome(category, { allowLoanFlow: true }).valid,
  );
  const selectedCategoryValidation = selectedCategory
    ? validateCategoryForIncome(selectedCategory, { allowLoanFlow: true })
    : null;
  const selectedCategoryError = selectedCategory
    ? selectedCategoryValidation && !selectedCategoryValidation.valid
      ? selectedCategoryValidation.error
      : undefined
    : values.categoryId
      ? 'La categoría seleccionada ya no existe. Elige otra o créala en Categorías.'
      : undefined;
  const selectedLoan = loanOptions.find(
    (loan) => String(loan.id) === values.loanId,
  );

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <Card
          mode="outlined"
          style={[styles.card, { borderColor: theme.colors.outlineVariant }]}
        >
          <Card.Content style={styles.content}>
            <TouchableOpacity
              testID="input-fecha"
              style={styles.dateField}
              onPress={showDatePicker}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={`Fecha del movimiento: ${values.date}. Toca para cambiarla.`}
            >
              <TextInput
                label="Fecha"
                mode="outlined"
                editable={false}
                pointerEvents="none"
                value={values.date}
                placeholder="AAAA-MM-DD"
                error={Boolean(fieldErrors.date)}
                style={styles.dateInput}
                right={
                  <TextInput.Icon
                    icon="calendar"
                    accessibilityLabel="Cambiar fecha del ingreso"
                    forceTextInputFocus={false}
                    onPress={showDatePicker}
                    color={
                      fieldErrors.date
                        ? theme.colors.error
                        : theme.colors.onSurfaceVariant
                    }
                  />
                }
              />
            </TouchableOpacity>
            {fieldErrors.date ? (
              <HelperText type="error" visible style={styles.helperText}>
                {fieldErrors.date}
              </HelperText>
            ) : null}

            <Menu
              visible={categoryMenuVisible}
              onDismiss={() => setCategoryMenuVisible(false)}
              anchor={
                <OutlinedSelectorButton
                  icon="shape-outline"
                  label={
                    selectedCategory?.name ?? 'Selecciona una categoría'
                  }
                  onPress={() => setCategoryMenuVisible(true)}
                  disabled={selectableCategories.length === 0}
                  accessibilityLabel={`Categoría del ingreso: ${
                    selectedCategory?.name ?? 'Sin categoría'
                  }`}
                  accessibilityHint="Abre la lista de categorías de ingreso"
                />
              }
            >
              {selectableCategories.map((category) => (
                <Menu.Item
                  key={category.id}
                  testID={`menu-category-${category.id}`}
                  leadingIcon="shape-outline"
                  title={category.name}
                  onPress={() => {
                    setField('categoryId', String(category.id));
                    setCategoryMenuVisible(false);
                  }}
                />
              ))}
            </Menu>
            {fieldErrors.categoryId || selectedCategoryError ? (
              <HelperText type="error" visible style={styles.helperText}>
                {fieldErrors.categoryId ?? selectedCategoryError}
              </HelperText>
            ) : null}
            {selectableCategories.length === 0 ? (
              <Text
                variant="bodySmall"
                style={{ color: theme.colors.onSurfaceVariant }}
              >
                No hay categorías de ingreso activas. Crea una en Categorías
                para poder registrar ingresos.
              </Text>
            ) : null}

            {values.categoryId &&
              selectedCategory?.nature === 'special' &&
              selectedCategory.behavior === 'loan_borrowed' && (
              <>
                <TextInput
                  testID="input-persona"
                  label="Persona o entidad *"
                  mode="outlined"
                  value={values.persona}
                  onChangeText={(text) => setField('persona', text)}
                  error={Boolean(fieldErrors.persona)}
                  style={styles.textInput}
                />
                {fieldErrors.persona ? (
                  <HelperText type="error" visible style={styles.helperText}>
                    {fieldErrors.persona}
                  </HelperText>
                ) : null}
              </>
            )}

            {values.categoryId &&
              selectedCategory?.nature === 'special' &&
              selectedCategory.behavior === 'loan_recovery' && (
              <>
                <Menu
                  visible={loanMenuVisible}
                  onDismiss={() => setLoanMenuVisible(false)}
                  anchor={
                    <Button
                      testID="input-prestamo-recuperacion"
                      mode="outlined"
                      icon="hand-coin-outline"
                      onPress={() => setLoanMenuVisible(true)}
                      disabled={loanOptions.length === 0}
                      contentStyle={styles.touchTarget}
                    >
                      {selectedLoan
                        ? `${selectedLoan.person} · ${formatCurrency(selectedLoan.balance)}`
                        : 'Seleccionar préstamo'}
                    </Button>
                  }
                >
                  {loanOptions.map((loan) => (
                    <Menu.Item
                      key={loan.id}
                      title={`${loan.person} · Saldo ${formatCurrency(loan.balance)}`}
                      onPress={() => {
                        setField('loanId', String(loan.id));
                        setLoanMenuVisible(false);
                      }}
                    />
                  ))}
                </Menu>
                {fieldErrors.loanId ? (
                  <HelperText type="error" visible style={styles.helperText}>
                    {fieldErrors.loanId}
                  </HelperText>
                ) : null}
              </>
            )}

            <TextInput
              testID="input-valor"
              label="Valor"
              mode="outlined"
              keyboardType="number-pad"
              value={values.amount}
              onChangeText={(text) => setField('amount', text)}
              error={Boolean(fieldErrors.amount)}
              style={styles.textInput}
            />
            {fieldErrors.amount ||
            (isEditing && income && !Number.isInteger(income.amount)) ? (
              <HelperText
                type={fieldErrors.amount ? 'error' : 'info'}
                visible
                style={styles.helperText}
              >
                {fieldErrors.amount ??
                  'El importe fraccionario existente se conserva si no lo cambias.'}
              </HelperText>
            ) : null}

            <TextInput
              testID="input-descripcion"
              label="Descripción"
              mode="outlined"
              value={values.description}
              onChangeText={(text) => setField('description', text)}
              error={Boolean(fieldErrors.description)}
              style={styles.textInput}
            />
            {fieldErrors.description ? (
              <HelperText type="error" visible style={styles.helperText}>
                {fieldErrors.description}
              </HelperText>
            ) : null}

            <TextInput
              testID="input-observacion"
              label="Observación (opcional)"
              mode="outlined"
              value={values.observation ?? ''}
              onChangeText={(text) => setField('observation', text)}
              style={styles.textInput}
            />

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
                style={styles.primaryButton}
                contentStyle={styles.primaryButtonContent}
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
                  style={styles.secondaryButton}
                  contentStyle={styles.secondaryButtonContent}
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

        {datePickerVisible && (
          <DateTimePicker
            testID="date-picker"
            value={toDatePickerValue(values.date)}
            mode="date"
            display="default"
            onValueChange={handleDateChange}
            onDismiss={hideDatePicker}
            locale="es-CO"
            minimumDate={new Date(1900, 0, 1)}
            maximumDate={new Date(2100, 11, 31)}
          />
        )}
      </Portal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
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
    borderRadius: 16,
  },
  content: {
    gap: 4,
  },
  textInput: {
    marginBottom: 2,
  },
  dateField: {
    alignSelf: 'stretch',
  },
  dateInput: {
    paddingVertical: 12,
  },
  touchTarget: {
    minHeight: 48,
  },
  helperText: {
    fontSize: 14,
    lineHeight: 20,
  },
  actions: {
    gap: 12,
    marginTop: 8,
  },
  primaryButton: {
    width: '100%',
  },
  primaryButtonContent: {
    minHeight: 48,
  },
  secondaryButton: {
    width: '100%',
  },
  secondaryButtonContent: {
    minHeight: 48,
  },
});
