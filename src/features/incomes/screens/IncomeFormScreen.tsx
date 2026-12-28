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
import { formatCurrency } from '@features/expenses/utils';
import { useIncomeForm } from '@features/incomes/hooks';
import type { IncomeCategory } from '@features/incomes/types';

type Props = NativeStackScreenProps<RootStackParamList, 'IncomeForm'>;

type IncomeCategoryOption = {
  value: IncomeCategory;
  label: string;
  icon: string;
};

const INCOME_CATEGORY_OPTIONS: IncomeCategoryOption[] = [
  { value: 'salary', label: 'Salario', icon: 'cash' },
  {
    value: 'family_contribution',
    label: 'Aporte familiar',
    icon: 'account-group',
  },
  { value: 'other', label: 'Otros ingresos', icon: 'cash-multiple' },
];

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
  const isSpecialMode =
    !isEditing && values.tipoDeRegistro !== 'normal';
  const screenTitle = isEditing
    ? 'Editar ingreso'
    : values.tipoDeRegistro === 'borrowed'
      ? 'Nuevo préstamo recibido'
      : values.tipoDeRegistro === 'recovery'
        ? 'Nueva recuperación'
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

  const selectedCategoryOption = INCOME_CATEGORY_OPTIONS.find(
    (option) => option.value === values.category,
  );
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
        <Card mode="outlined" style={styles.card}>
          <Card.Content style={styles.content}>
            {!isEditing ? (
              <View style={styles.fieldGroup}>
                <Text variant="titleSmall">Tipo de registro</Text>
                <SegmentedButtons
                  value={values.tipoDeRegistro}
                  onValueChange={(value) => {
                    if (
                      value === 'normal' ||
                      value === 'recovery' ||
                      value === 'borrowed'
                    ) {
                      setField('tipoDeRegistro', value);
                    }
                  }}
                  buttons={[
                    { value: 'normal', label: 'Normal' },
                    { value: 'recovery', label: 'Recuperación' },
                    { value: 'borrowed', label: 'Préstamo' },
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
            <HelperText
              type="error"
              visible={Boolean(fieldErrors.date)}
              style={styles.helperText}
            >
              {fieldErrors.date}
            </HelperText>

            {values.tipoDeRegistro === 'borrowed' ? (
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

            {values.tipoDeRegistro === 'recovery' ? (
              <View style={styles.fieldGroup}>
                <Text variant="titleSmall">Préstamo a recuperar *</Text>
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
                {loanOptions.length === 0 ? (
                  <Text
                    variant="bodySmall"
                    style={{ color: theme.colors.onSurfaceVariant }}
                  >
                    No tienes préstamos activos por recuperar.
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
              label={
                isSpecialMode ? 'Descripción (opcional)' : 'Descripción'
              }
              mode="outlined"
              value={values.description}
              onChangeText={(text) => setField('description', text)}
              error={Boolean(fieldErrors.description)}
              style={styles.textInput}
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
              style={styles.textInput}
            />
            <HelperText
              type={fieldErrors.amount ? 'error' : 'info'}
              visible={
                Boolean(fieldErrors.amount) ||
                Boolean(isEditing && income && !Number.isInteger(income.amount))
              }
              style={styles.helperText}
            >
              {fieldErrors.amount ??
                'El importe fraccionario existente se conserva si no lo cambias.'}
            </HelperText>

            <View style={styles.fieldGroup}>
              <Text variant="titleSmall">Origen *</Text>
              <RadioButton.Group
                value={values.origin}
                onValueChange={(value) => {
                  if (value === 'own' || value === 'family') {
                    setField('origin', value);
                  }
                }}
              >
                <RadioButton.Item
                  testID="origin-own"
                  label="Ingreso propio"
                  value="own"
                  position="leading"
                  style={styles.radioItem}
                />
                <RadioButton.Item
                  testID="origin-family"
                  label="Aporte familiar"
                  value="family"
                  position="leading"
                  style={styles.radioItem}
                />
              </RadioButton.Group>
              <HelperText
                type="error"
                visible={Boolean(fieldErrors.origin)}
                style={styles.helperText}
              >
                {fieldErrors.origin}
              </HelperText>
            </View>

            <View style={styles.fieldGroup}>
              <Text variant="titleSmall">Categoría *</Text>
              <Menu
                visible={categoryMenuVisible}
                onDismiss={() => setCategoryMenuVisible(false)}
                anchor={
                  <Button
                    testID="input-categoria"
                    mode="outlined"
                    icon={selectedCategoryOption?.icon ?? 'category'}
                    onPress={() => setCategoryMenuVisible(true)}
                    accessibilityLabel={`Categoría del ingreso: ${selectedCategoryOption?.label ?? 'Otros ingresos'}`}
                    accessibilityHint="Abre la lista de categorías de ingreso"
                    contentStyle={styles.touchTarget}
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
                      setCategoryMenuVisible(false);
                    }}
                  />
                ))}
              </Menu>
              <HelperText
                type="error"
                visible={Boolean(fieldErrors.category)}
                style={styles.helperText}
              >
                {fieldErrors.category}
              </HelperText>
            </View>

            {values.tipoDeRegistro !== 'borrowed' ? (
              <TextInput
                testID="input-observacion"
                label="Observación (opcional)"
                mode="outlined"
                value={values.observation}
                onChangeText={(text) => setField('observation', text)}
                style={styles.textInput}
              />
            ) : null}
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
                  ? 'Actualizar ingreso'
                  : values.tipoDeRegistro === 'recovery'
                    ? 'Registrar recuperación'
                    : values.tipoDeRegistro === 'borrowed'
                      ? 'Guardar préstamo recibido'
                      : 'Guardar ingreso'}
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
  fieldGroup: {
    gap: 4,
    marginTop: 4,
  },
  actions: {
    gap: 12,
    marginTop: 8,
  },
});
