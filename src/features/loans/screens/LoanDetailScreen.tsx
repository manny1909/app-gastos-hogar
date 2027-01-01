import { useCallback, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  ActivityIndicator,
  Button,
  Card,
  Dialog,
  Icon,
  Portal,
  RadioButton,
  Text,
  TextInput,
  useTheme,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { RootStackParamList } from '@app/navigation/AppNavigator';
import { StateCard } from '@features/expenses/components';
import type { ExpenseClassification } from '@features/expenses/types';
import {
  currentDate,
  formatCurrency,
  parseAmountInput,
  parseExpenseDate,
} from '@features/expenses/utils';
import { useLoanDetail } from '../hooks';
import type { LoanPayment } from '../types';
import { createOperationKey } from '../utils';

type Props = NativeStackScreenProps<RootStackParamList, 'LoanDetail'>;

type Confirmation =
  | {
      kind: 'payment';
      amount: number;
      date: string;
      description?: string;
      classification: ExpenseClassification;
    }
  | { kind: 'removePayment'; payment: LoanPayment }
  | { kind: 'removeLoan' }
  | null;

export function LoanDetailScreen({ navigation, route }: Props) {
  const theme = useTheme();
  const loanId = route.params?.loanId;
  const {
    addPayment,
    error,
    loading,
    loan,
    refresh,
    removeLoan,
    removePayment,
    saving: busy,
  } = useLoanDetail(loanId);

  const [confirmation, setConfirmation] = useState<Confirmation>(null);
  const [paymentAmountText, setPaymentAmountText] = useState('');
  const [paymentDate, setPaymentDate] = useState(currentDate());
  const [paymentDescription, setPaymentDescription] = useState('');
  const [paymentClassification, setPaymentClassification] =
    useState<ExpenseClassification>('personal');
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const paymentKeyRef = useRef<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const handleReviewPayment = () => {
    if (!loan || busy) {
      return;
    }

    setPaymentError(null);

    const amountResult = parseAmountInput(paymentAmountText);

    if (!amountResult.valid) {
      setPaymentError(amountResult.error);
      return;
    }

    if (!loan.active) {
      setPaymentError('El préstamo ya está finalizado.');
      return;
    }

    if (amountResult.amount > loan.balance) {
      setPaymentError('El monto no puede ser superior al saldo pendiente.');
      return;
    }

    const dateResult = parseExpenseDate(paymentDate);

    if (!dateResult.valid) {
      setPaymentError(dateResult.error);
      return;
    }

    setConfirmation({
      kind: 'payment',
      amount: amountResult.amount,
      date: dateResult.date,
      description: paymentDescription.trim() || undefined,
      classification: paymentClassification,
    });
  };

  const confirmPayment = async () => {
    if (busy || !loan || confirmation?.kind !== 'payment') {
      return;
    }

    const operationKey = paymentKeyRef.current ?? createOperationKey();
    paymentKeyRef.current = operationKey;
    setPaymentError(null);

    const succeeded = await addPayment({
      date: confirmation.date,
      amount: confirmation.amount,
      description: confirmation.description,
      classification: confirmation.classification,
      operationKey,
    });

    setConfirmation(null);

    if (succeeded) {
      paymentKeyRef.current = null;
      setPaymentAmountText('');
      setPaymentDate(currentDate());
      setPaymentDescription('');
      setPaymentClassification('personal');
    }
  };

  const confirmRemovePayment = async () => {
    if (busy || confirmation?.kind !== 'removePayment') {
      return;
    }

    const { payment } = confirmation;
    await removePayment(payment.id);
    setConfirmation(null);
  };

  const confirmRemoveLoan = async () => {
    if (busy || !loan || confirmation?.kind !== 'removeLoan') {
      return;
    }

    const succeeded = await removeLoan();
    setConfirmation(null);

    if (succeeded) {
      navigation.goBack();
    }
  };

  if (loading && !loan) {
    return (
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
      >
        <View style={styles.loading}>
          <ActivityIndicator />
          <Text variant="bodyMedium">Cargando préstamo...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!loan) {
    return (
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
      >
        <View style={styles.container}>
          <StateCard
            variant="error"
            icon="alert-circle-outline"
            title="No se pudo cargar el préstamo"
            message={error ?? 'El préstamo no existe.'}
            actionIcon="arrow-left"
            actionMode="contained"
            actionLabel="Volver"
            onAction={() => navigation.goBack()}
          />
        </View>
      </SafeAreaView>
    );
  }

  const isLent = loan.direction === 'lent';
  const balanceLabel = isLent ? 'Te deben' : 'Debes';
  const paymentTitle = isLent ? 'Registrar recuperación' : 'Registrar devolución';
  const paymentHint = isLent
    ? 'Dinero que te devuelven de este préstamo. Se registrará como Recuperación de préstamo.'
    : 'Dinero que devuelves de este préstamo. Se registrará como Devolución de préstamo.';
  const paymentTypeLabel = isLent ? 'Recuperación' : 'Devolución';
  const inlineMessage = paymentError ?? error;

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Card
          mode="outlined"
          style={[styles.infoCard, { borderColor: theme.colors.outlineVariant }]}
        >
          <Card.Content style={styles.cardContent}>
            <View style={styles.header}>
              <View
                style={[
                  styles.loanIcon,
                  { backgroundColor: theme.colors.primaryContainer },
                ]}
              >
                <Icon
                  source={isLent ? 'hand-coin-outline' : 'cash-refund'}
                  size={28}
                  color={theme.colors.primary}
                />
              </View>
              <View style={styles.headerText}>
                <Text variant="titleLarge">{loan.person}</Text>
                <Text
                  variant="bodyMedium"
                  style={{ color: theme.colors.onSurfaceVariant }}
                >
                  {isLent ? 'Préstamo realizado' : 'Préstamo recibido'} ·{' '}
                  {loan.date}
                </Text>
              </View>
            </View>

            {loan.description ? (
              <Text variant="bodyMedium">{loan.description}</Text>
            ) : null}

            <View style={styles.amounts}>
              <Text variant="bodyMedium">
                Total: {formatCurrency(loan.originalAmount)}
              </Text>
              <Text variant="bodyMedium">
                Pagado: {formatCurrency(loan.paidAmount)}
              </Text>
              <Text
                variant="headlineSmall"
                style={[
                  styles.balance,
                  {
                    color: loan.active
                      ? isLent
                        ? theme.colors.primary
                        : theme.colors.error
                      : theme.colors.onSurfaceVariant,
                  },
                ]}
              >
                {balanceLabel}: {formatCurrency(loan.balance)}
              </Text>
            </View>

            <View style={styles.status}>
              <Icon
                source={loan.active ? 'progress-clock' : 'check-circle-outline'}
                size={24}
                color={
                  loan.active
                    ? theme.colors.primary
                    : theme.colors.onSurfaceVariant
                }
              />
              <Text variant="bodyMedium">
                {loan.active ? 'Activo' : 'Finalizado'}
              </Text>
            </View>
          </Card.Content>
        </Card>

        {inlineMessage ? (
          <Text variant="bodyMedium" style={{ color: theme.colors.error }}>
            {inlineMessage}
          </Text>
        ) : null}

        <Text variant="titleMedium" style={styles.sectionTitle}>
          Pagos registrados
        </Text>

        {loan.payments.length === 0 ? (
          <Text
            variant="bodyMedium"
            style={{ color: theme.colors.onSurfaceVariant }}
          >
            Aún no hay pagos registrados para este préstamo.
          </Text>
        ) : (
          <View style={styles.listContent}>
            {loan.payments.map((payment) => (
              <PaymentCard
                key={payment.id}
                payment={payment}
                disabled={busy}
                onRemove={() => {
                  setPaymentError(null);
                  setConfirmation({ kind: 'removePayment', payment });
                }}
              />
            ))}
          </View>
        )}

        {loan.active ? (
          <Card
            mode="outlined"
            style={[
              styles.paymentCard,
              { borderColor: theme.colors.outlineVariant },
            ]}
          >
            <Card.Content style={styles.cardContent}>
              <Text variant="titleMedium">{paymentTitle}</Text>
              <Text
                variant="bodySmall"
                style={{ color: theme.colors.onSurfaceVariant }}
              >
                {paymentHint}
              </Text>

              <TextInput
                testID="input-pago-monto"
                label="Monto"
                mode="outlined"
                keyboardType="number-pad"
                value={paymentAmountText}
                onChangeText={(text) => {
                  setPaymentAmountText(text);
                  setPaymentError(null);
                }}
                left={<TextInput.Icon icon="cash" />}
                error={Boolean(paymentError)}
              />

              <TextInput
                testID="input-pago-fecha"
                label="Fecha (AAAA-MM-DD)"
                mode="outlined"
                value={paymentDate}
                onChangeText={(text) => {
                  setPaymentDate(text);
                  setPaymentError(null);
                }}
                left={<TextInput.Icon icon="calendar" />}
              />

              <TextInput
                testID="input-pago-descripcion"
                label="Descripción (opcional)"
                mode="outlined"
                value={paymentDescription}
                onChangeText={setPaymentDescription}
              />

              {loan.direction === 'borrowed' ? (
                <View style={styles.classificationGroup}>
                  <Text variant="titleSmall">Clasificación del gasto</Text>
                  <RadioButton.Group
                    value={paymentClassification}
                    onValueChange={(value) => {
                      if (value === 'personal' || value === 'household') {
                        setPaymentClassification(value);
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
                </View>
              ) : null}

              <Button
                testID="btn-registrar-pago"
                mode="contained"
                icon="plus-circle-outline"
                onPress={handleReviewPayment}
                disabled={busy || !paymentAmountText.trim()}
                style={styles.button}
                contentStyle={styles.touchTarget}
              >
                {paymentTitle}
              </Button>
            </Card.Content>
          </Card>
        ) : (
          <Card
            mode="outlined"
            style={[
              styles.finishedCard,
              { borderColor: theme.colors.outlineVariant },
            ]}
          >
            <Card.Content style={styles.cardContent}>
              <Text variant="bodyMedium">
                Este préstamo está finalizado. No se pueden registrar más pagos.
              </Text>
            </Card.Content>
          </Card>
        )}

        {loan.payments.length === 0 ? (
          <Button
            testID="btn-eliminar-prestamo"
            mode="text"
            icon="trash-can-outline"
            textColor={theme.colors.error}
            disabled={busy}
            onPress={() => {
              setPaymentError(null);
              setConfirmation({ kind: 'removeLoan' });
            }}
            style={styles.deleteButton}
          >
            Eliminar préstamo
          </Button>
        ) : null}
      </ScrollView>

      <Portal>
        <Dialog
          visible={confirmation?.kind === 'payment'}
          onDismiss={() => {
            if (!busy) {
              setConfirmation(null);
            }
          }}
        >
          <Dialog.Title>
            {isLent ? 'Confirmar recuperación' : 'Confirmar devolución'}
          </Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">
              ¿Registrar {paymentTypeLabel.toLowerCase()} de{' '}
              {formatCurrency(
                confirmation?.kind === 'payment' ? confirmation.amount : 0,
              )}{' '}
              con fecha{' '}
              {confirmation?.kind === 'payment' ? confirmation.date : ''}?
            </Text>
            <Text
              variant="bodySmall"
              style={{ color: theme.colors.onSurfaceVariant, marginTop: 8 }}
            >
              {isLent
                ? 'Se creará un ingreso vinculado a este préstamo.'
                : 'Se creará un gasto vinculado a este préstamo.'}
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button
              disabled={busy}
              onPress={() => setConfirmation(null)}
            >
              Cancelar
            </Button>
            <Button
              mode="contained"
              loading={busy}
              disabled={busy}
              onPress={() => void confirmPayment()}
            >
              Confirmar
            </Button>
          </Dialog.Actions>
        </Dialog>

        <Dialog
          visible={confirmation?.kind === 'removePayment'}
          onDismiss={() => {
            if (!busy) {
              setConfirmation(null);
            }
          }}
        >
          <Dialog.Title>Eliminar pago</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">
              ¿Eliminar el pago de{' '}
              {formatCurrency(
                confirmation?.kind === 'removePayment'
                  ? confirmation.payment.amount
                  : 0,
              )}
              ?
            </Text>
            <Text
              variant="bodySmall"
              style={{ color: theme.colors.error, marginTop: 8 }}
            >
              También se eliminará el ingreso o gasto vinculado y el saldo del
              préstamo se recalculará.
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button
              disabled={busy}
              onPress={() => setConfirmation(null)}
            >
              Cancelar
            </Button>
            <Button
              mode="contained"
              buttonColor={theme.colors.error}
              textColor={theme.colors.onError}
              loading={busy}
              disabled={busy}
              onPress={() => void confirmRemovePayment()}
            >
              Eliminar
            </Button>
          </Dialog.Actions>
        </Dialog>

        <Dialog
          visible={confirmation?.kind === 'removeLoan'}
          onDismiss={() => {
            if (!busy) {
              setConfirmation(null);
            }
          }}
        >
          <Dialog.Title>Eliminar préstamo</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">
              ¿Eliminar este préstamo? También se eliminará el gasto o ingreso
              vinculado. Esta acción no se puede deshacer.
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button
              disabled={busy}
              onPress={() => setConfirmation(null)}
            >
              Cancelar
            </Button>
            <Button
              mode="contained"
              buttonColor={theme.colors.error}
              textColor={theme.colors.onError}
              loading={busy}
              disabled={busy}
              onPress={() => void confirmRemoveLoan()}
            >
              Eliminar
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </SafeAreaView>
  );
}

function PaymentCard({
  disabled,
  onRemove,
  payment,
}: {
  disabled: boolean;
  onRemove: () => void;
  payment: LoanPayment;
}) {
  const theme = useTheme();
  const isRecovery = payment.type === 'recovery';

  return (
    <Card
      mode="outlined"
      style={[
        styles.paymentItemCard,
        { borderColor: theme.colors.outlineVariant },
      ]}
    >
      <Card.Content style={styles.cardContent}>
        <View style={styles.header}>
          <Icon
            source={isRecovery ? 'arrow-down-left' : 'arrow-up-right'}
            size={24}
            color={theme.colors.primary}
          />
          <View style={styles.headerText}>
            <Text variant="titleSmall">
              {isRecovery ? 'Recuperación' : 'Devolución'}
            </Text>
            <Text
              variant="bodySmall"
              style={{ color: theme.colors.onSurfaceVariant }}
            >
              {payment.date}
            </Text>
          </View>
        </View>

        <View style={styles.amounts}>
          <Text variant="bodyMedium">
            {payment.description ?? 'Sin descripción'}
          </Text>
          <Text variant="titleLarge" style={styles.paymentAmount}>
            {formatCurrency(payment.amount)}
          </Text>
        </View>

        <Button
          mode="text"
          icon="trash-can-outline"
          textColor={theme.colors.error}
          disabled={disabled}
          onPress={onRemove}
        >
          Eliminar pago
        </Button>
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
    padding: 24,
  },
  content: {
    gap: 12,
    padding: 16,
    paddingBottom: 36,
  },
  loading: {
    alignItems: 'center',
    flex: 1,
    gap: 12,
    justifyContent: 'center',
    padding: 24,
  },
  infoCard: {
    borderRadius: 16,
  },
  cardContent: {
    gap: 12,
  },
  header: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  loanIcon: {
    alignItems: 'center',
    borderRadius: 26,
    height: 52,
    justifyContent: 'center',
    width: 52,
  },
  headerText: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  amounts: {
    gap: 4,
    minWidth: 0,
  },
  balance: {
    fontWeight: '700',
    marginTop: 4,
  },
  status: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sectionTitle: {
    fontWeight: '700',
    marginTop: 4,
  },
  listContent: {
    gap: 12,
  },
  paymentCard: {
    borderRadius: 16,
  },
  paymentItemCard: {
    borderRadius: 16,
  },
  finishedCard: {
    borderRadius: 16,
  },
  paymentAmount: {
    flexShrink: 1,
    fontWeight: '700',
    maxWidth: '100%',
  },
  classificationGroup: {
    gap: 4,
  },
  radioItem: {
    minHeight: 48,
  },
  button: {
    marginTop: 4,
    width: '100%',
  },
  touchTarget: {
    minHeight: 48,
  },
  deleteButton: {
    marginTop: 4,
  },
});
