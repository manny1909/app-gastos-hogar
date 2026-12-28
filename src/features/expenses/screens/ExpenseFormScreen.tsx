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
  RadioButton,
  SegmentedButtons,
  Text,
  TextInput,
  useTheme,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { RootStackParamList } from '@app/navigation/AppNavigator';
import { StateCard } from '@features/expenses/components';
import { useExpenseForm } from '@features/expenses/hooks';
import { formatCurrency } from '@features/expenses/utils';

type Props = NativeStackScreenProps<RootStackParamList, 'ExpenseForm'>;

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
    loanOptions,
    remove,
    save,
    saving,
    setField,
    values,
  } = useExpenseForm(expenseId);
  const [categoryMenuVisible, setCategoryMenuVisible] = useState(false);
  const [loanMenuVisible, setLoanMenuVisible] = useState(false);
  const [deleteDialogVisible, setDeleteDialogVisible] = useState(false);
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const theme = useTheme();
  const isSpecialMode =
    !isEditing && values.registro !== 'normal';
  const screenTitle = isEditing
    ? 'Editar gasto'
    : values.registro === 'loanMade'
      ? 'Nuevo préstamo realizado'
      : values.registro === 'loanRepayment'
        ? 'Nueva devolución'
        : 'Nuevo gasto';

  useEffect(() => {
    navigation.setOptions({ title: screenTitle });
  }, [navigation, screenTitle]);

  const selectedCategory = categories.find(
    (category) => String(category.id) === values.categoryId,
  );
  const selectedLoan = loanOptions.find(
    (loan) => String(loan.id) === values.loanId,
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
          <StateCard
            variant="error"
            icon="alert-circle-outline"
            title="No se pudo cargar el gasto"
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

  const showDatePicker = () => {
    Keyboard.dismiss();
    setDatePickerVisible(true);
  };

  const hideDatePicker = () => {
    setDatePickerVisible(false);
  };

  const handleDateChange = (_event: unknown, selectedDate: Date) => {
    hideDatePicker();

    const year = selectedDate.getFullYear();
    const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
    const day = String(selectedDate.getDate()).padStart(2, '0');
    setField('date', `${year}-${month}-${day}`);
  };

  const handleDateDismiss = () => {
    hideDatePicker();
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
            {!isEditing ? (
              <View style={styles.classificationGroup}>
                <Text variant="titleSmall">Tipo de registro</Text>
                <SegmentedButtons
                  value={values.registro}
                  onValueChange={(value) => {
                    if (
                      value === 'normal' ||
                      value === 'loanMade' ||
                      value === 'loanRepayment'
                    ) {
                      setField('registro', value);
                    }
                  }}
                  buttons={[
                    { value: 'normal', label: 'Normal' },
                    { value: 'loanMade', label: 'Préstamo' },
                    { value: 'loanRepayment', label: 'Devolución' },
                  ]}
                />
              </View>
            ) : null}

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
                    accessibilityLabel="Cambiar fecha del gasto"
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
            <HelperText type="error" visible={Boolean(fieldErrors.date)}>
              {fieldErrors.date}
            </HelperText>

            {values.registro === 'loanMade' ? (
              <View>
                <TextInput
                  testID="input-persona"
                  label="Persona o entidad *"
                  mode="outlined"
                  value={values.persona}
                  onChangeText={(text) => setField('persona', text)}
                  error={Boolean(fieldErrors.persona)}
                  style={styles.textInput}
                />
                <HelperText
                  type="error"
                  visible={Boolean(fieldErrors.persona)}
                  style={styles.helperText}
                >
                  {fieldErrors.persona}
                </HelperText>
              </View>
            ) : null}

            {values.registro === 'loanRepayment' ? (
              <View style={styles.classificationGroup}>
                <Text variant="titleSmall">Préstamo a devolver *</Text>
                <Menu
                  visible={loanMenuVisible}
                  onDismiss={() => setLoanMenuVisible(false)}
                  anchor={
                    <Button
                      testID="input-prestamo-devolucion"
                      mode="outlined"
                      icon="cash-refund"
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
                {loanOptions.length === 0 ? (
                  <Text
                    variant="bodySmall"
                    style={{ color: theme.colors.onSurfaceVariant }}
                  >
                    No tienes préstamos recibidos activos para devolver.
                  </Text>
                ) : null}
                <HelperText
                  type="error"
                  visible={Boolean(fieldErrors.loanId)}
                  style={styles.helperText}
                >
                  {fieldErrors.loanId}
                </HelperText>
              </View>
            ) : null}

            <TextInput
              testID="input-descripcion"
              label={isSpecialMode ? 'Descripción (opcional)' : 'Descripción'}
              mode="outlined"
              value={values.description}
              onChangeText={(text) => setField('description', text)}
              error={Boolean(fieldErrors.description)}
              style={[
                styles.textInput,
                fieldErrors.description && {
                  borderColor: theme.colors.error,
                },
              ]}
            />
            <HelperText
              type="error"
              visible={Boolean(fieldErrors.description)}
              style={styles.helperText}
            >
              {fieldErrors.description}
            </HelperText>

            <TextInput
              testID="input-valor"
              label="Valor"
              mode="outlined"
              keyboardType="number-pad"
              value={values.amount}
              onChangeText={(text) => setField('amount', text)}
              error={Boolean(fieldErrors.amount)}
              style={[
                styles.textInput,
                fieldErrors.amount && {
                  borderColor: theme.colors.error,
                },
              ]}
            />
            <HelperText
              type={fieldErrors.amount ? 'error' : 'info'}
              visible={
                Boolean(fieldErrors.amount) ||
                Boolean(isEditing && expense && !Number.isInteger(expense.amount))
              }
              style={styles.helperText}
            >
              {fieldErrors.amount ??
                'El importe fraccionario existente se conserva si no lo cambias.'}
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
                  accessibilityLabel={`Categoría del gasto: ${selectedCategory?.name ?? 'Sin categoría'}`}
                  accessibilityHint="Abre la lista de categorías"
                  contentStyle={styles.touchTarget}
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

            {categories.length === 0 ? (
              <Text
                variant="bodySmall"
                style={{ color: theme.colors.onSurfaceVariant }}
              >
                Sin categorías registradas; puedes guardar el gasto así.
              </Text>
            ) : null}

            <View style={styles.classificationGroup}>
              <Text variant="titleSmall">
                {isEditing ? 'Clasificación' : 'Clasificación *'}
              </Text>
              <RadioButton.Group
                value={values.classification}
                onValueChange={(value) => {
                  if (value === 'personal' || value === 'household') {
                    setField('classification', value);
                  }
                }}
              >
                <RadioButton.Item
                  testID="classification-personal"
                  label="Personal"
                  value="personal"
                  position="leading"
                  style={styles.radioItem}
                />
                <RadioButton.Item
                  testID="classification-household"
                  label="Del hogar"
                  value="household"
                  position="leading"
                  style={styles.radioItem}
                />
              </RadioButton.Group>
              <HelperText
                type={fieldErrors.classification ? 'error' : 'info'}
                visible={
                  Boolean(fieldErrors.classification) ||
                  Boolean(isEditing && !values.classification)
                }
                style={styles.helperText}
              >
                {fieldErrors.classification ??
                  'Este gasto antiguo seguirá sin clasificar si no eliges una opción.'}
              </HelperText>
            </View>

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
                {isEditing
                  ? 'Actualizar gasto'
                  : values.registro === 'loanMade'
                    ? 'Guardar préstamo'
                    : values.registro === 'loanRepayment'
                      ? 'Registrar devolución'
                      : 'Guardar gasto'}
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
            onDismiss={handleDateDismiss}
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
    borderRadius: 8,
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
  radioItem: {
    minHeight: 48,
  },
  classificationGroup: {
    gap: 4,
    marginTop: 4,
  },
  actions: {
    gap: 12,
    marginTop: 8,
  },
});
