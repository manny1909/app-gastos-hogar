import { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  ActivityIndicator,
  Button,
  Card,
  Dialog,
  Icon,
  Portal,
  SegmentedButtons,
  Text,
  TextInput,
  useTheme,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { RootStackParamList } from '@app/navigation/AppNavigator';
import { StateCard } from '@features/expenses/components';
import {
  currentDate,
  formatCurrency,
  formatMonthName,
  parseAmountInput,
  parseExpenseDate,
} from '@features/expenses/utils';
import { useSavings } from '../hooks';
import type { SavingsMovement } from '../types';
import {
  calculateSavingsBalance,
  validateManualSavingsMovement,
  validateMonthlyResultIncorporation,
} from '../utils';

type Props = NativeStackScreenProps<RootStackParamList, 'Savings'>;

type MovementMode = 'contribution' | 'withdrawal' | 'monthly_result';

type ValidatedMovement =
  | {
      valid: true;
      amount: number;
      date: string;
      description: string;
    }
  | { valid: false; error: string };

export function SavingsScreen({ route }: Props) {
  const theme = useTheme();
  const sourceMonth = route.params?.month;
  const familyResult = route.params?.familyResult;

  const {
    balance,
    clearError,
    correct,
    createManual,
    error,
    incorporate,
    loading,
    movements,
    refresh,
    saving,
  } = useSavings();

  const [mode, setMode] = useState<MovementMode>('contribution');
  const [amountText, setAmountText] = useState('');
  const [date, setDate] = useState(currentDate());
  const [description, setDescription] = useState('');
  const [confirmationVisible, setConfirmationVisible] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [correctionTarget, setCorrectionTarget] =
    useState<SavingsMovement | null>(null);
  const [correctionDate, setCorrectionDate] = useState(currentDate());
  const [correctionDescription, setCorrectionDescription] = useState('');
  const [correctionError, setCorrectionError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const currentBalance = useMemo(
    () => calculateSavingsBalance(movements),
    [movements],
  );

  const correctedIds = useMemo(
    () =>
      new Set(
        movements
          .map((movement) => movement.correctionOfId)
          .filter((id): id is number => typeof id === 'number'),
      ),
    [movements],
  );

  const alreadyIncorporated = useMemo(
    () =>
      Boolean(
        sourceMonth &&
          movements.some(
            (movement) =>
              movement.type === 'monthly_result' &&
              movement.sourceMonth === sourceMonth,
          ),
      ),
    [movements, sourceMonth],
  );

  const hasPositiveFamilyResult =
    typeof familyResult === 'number' &&
    Number.isSafeInteger(familyResult) &&
    familyResult > 0;
  const canIncorporate =
    Boolean(sourceMonth) && hasPositiveFamilyResult && !alreadyIncorporated;

  const parsedAmount = parseAmountInput(amountText);
  const previewAmount = parsedAmount.valid ? parsedAmount.amount : 0;
  const previewBalance =
    mode === 'withdrawal'
      ? currentBalance - previewAmount
      : currentBalance + previewAmount;

  function validateCurrentMovement(): ValidatedMovement {
    if (mode === 'monthly_result') {
      if (!sourceMonth || typeof familyResult !== 'number') {
        return {
          valid: false,
          error: 'No hay un resultado familiar positivo para incorporar en este mes.',
        };
      }

      if (!Number.isSafeInteger(familyResult) || familyResult <= 0) {
        return {
          valid: false,
          error: 'Solo se puede incorporar un resultado familiar positivo y entero.',
        };
      }

      if (alreadyIncorporated) {
        return {
          valid: false,
          error: `El resultado de ${formatMonthName(sourceMonth)} ya fue incorporado al ahorro.`,
        };
      }

      const amountResult = parseAmountInput(amountText);

      if (!amountResult.valid) {
        return { valid: false, error: amountResult.error };
      }

      const dateResult = parseExpenseDate(date);

      if (!dateResult.valid) {
        return { valid: false, error: dateResult.error };
      }

      const validation = validateMonthlyResultIncorporation({
        sourceMonth,
        sourceResult: familyResult,
        amount: amountResult.amount,
        date: dateResult.date,
      });

      if (!validation.valid) {
        return { valid: false, error: validation.error };
      }

      return {
        valid: true,
        amount: amountResult.amount,
        date: dateResult.date,
        description: '',
      };
    }

    const amountResult = parseAmountInput(amountText);

    if (!amountResult.valid) {
      return { valid: false, error: amountResult.error };
    }

    const validation = validateManualSavingsMovement(
      {
        type: mode,
        amount: amountResult.amount,
        date,
        description,
      },
      currentBalance,
    );

    if (!validation.valid) {
      return { valid: false, error: validation.error };
    }

    return {
      valid: true,
      amount: validation.input.amount,
      date: validation.input.date,
      description: validation.input.description,
    };
  }

  function handleReviewMovement() {
    clearError();
    const validation = validateCurrentMovement();

    if (!validation.valid) {
      setFormError(validation.error);
      return;
    }

    setFormError(null);
    setConfirmationVisible(true);
  }

  async function saveMovement() {
    if (saving) {
      return;
    }

    const validation = validateCurrentMovement();

    if (!validation.valid) {
      setFormError(validation.error);
      setConfirmationVisible(false);
      return;
    }

    setFormError(null);

    const succeeded =
      mode === 'monthly_result'
        ? sourceMonth && typeof familyResult === 'number'
          ? (await incorporate({
              sourceMonth,
              sourceResult: familyResult,
              amount: validation.amount,
              date: validation.date,
            })) !== null
          : false
        : (await createManual({
            type: mode,
            amount: validation.amount,
            date: validation.date,
            description: validation.description,
          })) !== null;

    if (succeeded) {
      setConfirmationVisible(false);
      setAmountText('');
      setDate(currentDate());
      setDescription('');
      setFormError(null);

      if (mode === 'monthly_result') {
        setMode('contribution');
      }
    }
  }

  function openCorrection(movement: SavingsMovement) {
    clearError();
    setCorrectionTarget(movement);
    setCorrectionDate(currentDate());
    setCorrectionDescription('');
    setCorrectionError(null);
  }

  async function handleCorrection() {
    if (!correctionTarget || saving) {
      return;
    }

    setCorrectionError(null);

    const dateResult = parseExpenseDate(correctionDate);

    if (!dateResult.valid) {
      setCorrectionError(dateResult.error);
      return;
    }

    const normalizedDescription = correctionDescription.trim();

    if (!normalizedDescription) {
      setCorrectionError('La descripción de la corrección es obligatoria.');
      return;
    }

    const succeeded = await correct(
      correctionTarget,
      normalizedDescription,
      dateResult.date,
    );

    if (succeeded) {
      setCorrectionTarget(null);
      setCorrectionDescription('');
      setCorrectionDate(currentDate());
    }
  }

  const inlineErrorText = formError ?? error;
  const dialogError = formError ?? error;
  const correctionInlineError = correctionError ?? error;

  if (loading && movements.length === 0 && !inlineErrorText) {
    return (
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
      >
        <View style={styles.loading}>
          <ActivityIndicator />
          <Text variant="bodyMedium">Cargando ahorro...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
    >
      <FlatList
        data={movements}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={loading && movements.length > 0}
            onRefresh={() => void refresh()}
            colors={[theme.colors.primary]}
          />
        }
        ListHeaderComponent={
          <View style={styles.headerContent}>
            <View style={styles.header}>
              <Icon
                source="piggy-bank-outline"
                size={28}
                color={theme.colors.primary}
              />
              <Text variant="titleLarge" style={styles.title}>
                Ahorro
              </Text>
            </View>

            <Card
              mode="contained"
              style={[
                styles.balanceCard,
                { backgroundColor: theme.colors.primary },
              ]}
            >
              <Card.Content style={styles.balanceContent}>
                <Text
                  variant="labelLarge"
                  style={{ color: theme.colors.onPrimary }}
                >
                  Saldo disponible
                </Text>
                <Text
                  accessibilityLabel={`Saldo disponible: ${formatCurrency(balance)}`}
                  variant="headlineMedium"
                  style={[styles.balance, { color: theme.colors.onPrimary }]}
                >
                  {formatCurrency(balance)}
                </Text>
              </Card.Content>
            </Card>

            <SegmentedButtons
              value={mode}
              onValueChange={(value) => {
                if (
                  value === 'contribution' ||
                  value === 'withdrawal' ||
                  (value === 'monthly_result' && canIncorporate)
                ) {
                  setMode(value);
                  setFormError(null);
                  clearError();
                }
              }}
              buttons={[
                { value: 'contribution', label: 'Aporte' },
                { value: 'withdrawal', label: 'Retiro' },
                {
                  value: 'monthly_result',
                  label: 'Resultado',
                  disabled: !canIncorporate,
                },
              ]}
              style={styles.segmentedButtons}
            />

            {sourceMonth ? (
              <Text
                variant="bodySmall"
                style={{ color: theme.colors.onSurfaceVariant }}
              >
                {alreadyIncorporated
                  ? `El resultado de ${formatMonthName(sourceMonth)} ya fue incorporado al ahorro.`
                  : typeof familyResult === 'number' && familyResult > 0
                    ? `Resultado familiar de ${formatMonthName(sourceMonth)}: ${formatCurrency(familyResult)}.`
                    : `El resultado familiar de ${formatMonthName(sourceMonth)} no es positivo; no se puede incorporar.`}
              </Text>
            ) : null}

            {mode !== 'monthly_result' ? (
              <Card
                mode="outlined"
                style={[
                  styles.formCard,
                  { borderColor: theme.colors.outlineVariant },
                ]}
              >
                <Card.Content style={styles.cardContent}>
                  <TextInput
                    testID="input-ahorro-monto"
                    label="Monto"
                    mode="outlined"
                    keyboardType="number-pad"
                    value={amountText}
                    onChangeText={(text) => {
                      setAmountText(text);
                      setFormError(null);
                    }}
                    left={<TextInput.Icon icon="cash" />}
                  />

                  <TextInput
                    testID="input-ahorro-fecha"
                    label="Fecha (AAAA-MM-DD)"
                    mode="outlined"
                    value={date}
                    onChangeText={(text) => {
                      setDate(text);
                      setFormError(null);
                    }}
                    left={<TextInput.Icon icon="calendar" />}
                  />

                  <TextInput
                    testID="input-ahorro-descripcion"
                    label="Descripción"
                    mode="outlined"
                    value={description}
                    onChangeText={(text) => {
                      setDescription(text);
                      setFormError(null);
                    }}
                  />

                  {mode === 'withdrawal' ? (
                    <Text
                      variant="bodySmall"
                      style={{ color: theme.colors.onSurfaceVariant }}
                    >
                      El retiro no puede ser superior al saldo disponible.
                    </Text>
                  ) : null}

                  <Button
                    testID="btn-revisar-ahorro"
                    mode="contained"
                    onPress={handleReviewMovement}
                    disabled={saving || !amountText.trim()}
                    style={styles.button}
                    contentStyle={styles.touchTarget}
                  >
                    {mode === 'withdrawal' ? 'Revisar retiro' : 'Revisar aporte'}
                  </Button>
                </Card.Content>
              </Card>
            ) : (
              <Card
                mode="outlined"
                style={[
                  styles.formCard,
                  { borderColor: theme.colors.outlineVariant },
                ]}
              >
                <Card.Content style={styles.cardContent}>
                  <Text variant="bodyMedium">
                    Incorpora una parte del resultado familiar de{' '}
                    {sourceMonth ? formatMonthName(sourceMonth) : ''}.
                  </Text>

                  <TextInput
                    testID="input-resultado-monto"
                    label="Monto a incorporar"
                    mode="outlined"
                    keyboardType="number-pad"
                    value={amountText}
                    onChangeText={(text) => {
                      setAmountText(text);
                      setFormError(null);
                    }}
                    left={<TextInput.Icon icon="cash" />}
                  />

                  {typeof familyResult === 'number' && familyResult > 0 ? (
                    <Text
                      variant="bodySmall"
                      style={{ color: theme.colors.onSurfaceVariant }}
                    >
                      Máximo a incorporar: {formatCurrency(familyResult)}.
                    </Text>
                  ) : null}

                  <TextInput
                    testID="input-resultado-fecha"
                    label="Fecha de incorporación (AAAA-MM-DD)"
                    mode="outlined"
                    value={date}
                    onChangeText={(text) => {
                      setDate(text);
                      setFormError(null);
                    }}
                    left={<TextInput.Icon icon="calendar" />}
                  />

                  <Button
                    testID="btn-revisar-resultado"
                    mode="contained"
                    onPress={handleReviewMovement}
                    disabled={saving || !amountText.trim()}
                    style={styles.button}
                    contentStyle={styles.touchTarget}
                  >
                    Revisar incorporación
                  </Button>
                </Card.Content>
              </Card>
            )}

            {inlineErrorText ? (
              <Text variant="bodyMedium" style={{ color: theme.colors.error }}>
                {inlineErrorText}
              </Text>
            ) : null}

            <Text variant="titleMedium" style={styles.listTitle}>
              Historial
            </Text>
          </View>
        }
        ListEmptyComponent={
          loading && !inlineErrorText ? (
            <View style={styles.loading}>
              <ActivityIndicator />
              <Text variant="bodyMedium">Cargando ahorro...</Text>
            </View>
          ) : inlineErrorText ? (
            <StateCard
              variant="error"
              icon="alert-circle-outline"
              title="No se pudo cargar el ahorro"
              message={inlineErrorText}
              actionIcon="refresh"
              actionLabel="Reintentar"
              onAction={() => void refresh()}
            />
          ) : (
            <View style={styles.empty}>
              <Icon
                source="piggy-bank-outline"
                size={32}
                color={theme.colors.onSurfaceVariant}
              />
              <Text variant="titleSmall">Aún no hay movimientos</Text>
              <Text
                variant="bodyMedium"
                style={{ color: theme.colors.onSurfaceVariant }}
              >
                Registra un aporte o incorpora el resultado de un mes positivo.
              </Text>
            </View>
          )
        }
        renderItem={({ item }) => (
          <MovementCard
            movement={item}
            onCorrect={
              !item.correctionOfId && !correctedIds.has(item.id)
                ? () => openCorrection(item)
                : undefined
            }
          />
        )}
      />

      <Portal>
        <Dialog
          visible={confirmationVisible}
          onDismiss={() => {
            if (!saving) {
              setConfirmationVisible(false);
            }
          }}
        >
          <Dialog.Title>
            {mode === 'withdrawal'
              ? 'Confirmar retiro'
              : mode === 'monthly_result'
                ? 'Confirmar incorporación'
                : 'Confirmar aporte'}
          </Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">
              {mode === 'withdrawal'
                ? 'Retiro'
                : mode === 'monthly_result'
                  ? 'Incorporación'
                  : 'Aporte'}
              : {formatCurrency(previewAmount)}
            </Text>
            <Text variant="bodyMedium">
              Saldo después: {formatCurrency(previewBalance)}
            </Text>
            {mode === 'monthly_result' && sourceMonth ? (
              <Text
                variant="bodySmall"
                style={{ color: theme.colors.onSurfaceVariant, marginTop: 4 }}
              >
                Mes de origen: {formatMonthName(sourceMonth)}
              </Text>
            ) : null}
            {dialogError ? (
              <Text
                variant="bodySmall"
                style={{ color: theme.colors.error, marginTop: 8 }}
              >
                {dialogError}
              </Text>
            ) : null}
          </Dialog.Content>
          <Dialog.Actions>
            <Button
              disabled={saving}
              onPress={() => setConfirmationVisible(false)}
            >
              Volver
            </Button>
            <Button
              mode="contained"
              loading={saving}
              disabled={saving}
              onPress={() => void saveMovement()}
            >
              Confirmar
            </Button>
          </Dialog.Actions>
        </Dialog>

        <Dialog
          visible={correctionTarget !== null}
          onDismiss={() => {
            if (!saving) {
              setCorrectionTarget(null);
              setCorrectionError(null);
            }
          }}
        >
          <Dialog.Title>Corregir movimiento</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">
              Se registrará un ajuste compensatorio y el movimiento original se
              conservará en el historial.
            </Text>
            <TextInput
              label="Fecha de la corrección (AAAA-MM-DD)"
              mode="outlined"
              value={correctionDate}
              onChangeText={(text) => {
                setCorrectionDate(text);
                setCorrectionError(null);
              }}
              style={styles.dialogInput}
            />
            <TextInput
              label="Descripción de la corrección"
              mode="outlined"
              value={correctionDescription}
              onChangeText={(text) => {
                setCorrectionDescription(text);
                setCorrectionError(null);
              }}
              style={styles.dialogInput}
            />
            {correctionInlineError ? (
              <Text
                variant="bodySmall"
                style={{ color: theme.colors.error, marginTop: 8 }}
              >
                {correctionInlineError}
              </Text>
            ) : null}
          </Dialog.Content>
          <Dialog.Actions>
            <Button
              disabled={saving}
              onPress={() => {
                setCorrectionTarget(null);
                setCorrectionError(null);
              }}
            >
              Cancelar
            </Button>
            <Button
              mode="contained"
              loading={saving}
              disabled={saving}
              onPress={() => void handleCorrection()}
            >
              Confirmar
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </SafeAreaView>
  );
}

function MovementCard({
  movement,
  onCorrect,
}: {
  movement: SavingsMovement;
  onCorrect?: () => void;
}) {
  const theme = useTheme();
  const label =
    movement.type === 'contribution'
      ? 'Aporte'
      : movement.type === 'withdrawal'
        ? 'Retiro'
        : movement.type === 'monthly_result'
          ? 'Resultado mensual'
          : 'Ajuste';

  return (
    <Card
      mode="outlined"
      style={[styles.movementCard, { borderColor: theme.colors.outlineVariant }]}
    >
      <Card.Content style={styles.movementContent}>
        <View style={styles.movementRow}>
          <View style={styles.movementText}>
            <Text variant="titleSmall">{label}</Text>
            <Text variant="bodyMedium">{movement.description}</Text>
            <Text
              variant="bodySmall"
              style={{ color: theme.colors.onSurfaceVariant }}
            >
              {movement.date}
              {movement.sourceMonth
                ? ` · Origen: ${formatMonthName(movement.sourceMonth)}`
                : ''}
            </Text>
          </View>
          <Text
            accessibilityLabel={`${movement.effect > 0 ? 'Suma' : 'Resta'} ${formatCurrency(movement.amount)}`}
            variant="titleMedium"
            style={[
              styles.movementAmount,
              {
                color:
                  movement.effect > 0
                    ? theme.colors.primary
                    : theme.colors.error,
                fontWeight: '700',
              },
            ]}
          >
            {movement.effect > 0 ? '+' : '–'}
            {formatCurrency(movement.amount)}
          </Text>
        </View>
        {onCorrect ? (
          <Button
            mode="text"
            icon="pencil-outline"
            onPress={onCorrect}
            style={styles.correctionButton}
          >
            Corregir
          </Button>
        ) : null}
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  content: {
    gap: 12,
    padding: 16,
    paddingBottom: 36,
  },
  headerContent: {
    gap: 12,
    marginBottom: 4,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  title: {
    flexShrink: 1,
    fontWeight: '700',
    minWidth: 0,
  },
  balanceCard: {
    borderRadius: 16,
  },
  balanceContent: {
    gap: 6,
  },
  balance: {
    fontWeight: '700',
  },
  segmentedButtons: {
    marginTop: 4,
  },
  formCard: {
    borderRadius: 16,
  },
  cardContent: {
    gap: 8,
  },
  button: {
    marginTop: 4,
    width: '100%',
  },
  touchTarget: {
    minHeight: 48,
  },
  loading: {
    alignItems: 'center',
    gap: 12,
    justifyContent: 'center',
    minHeight: 180,
  },
  empty: {
    alignItems: 'center',
    gap: 12,
    justifyContent: 'center',
    minHeight: 180,
    paddingHorizontal: 24,
  },
  listTitle: {
    fontWeight: '700',
    marginTop: 8,
  },
  movementCard: {
    borderRadius: 16,
  },
  movementContent: {
    gap: 8,
  },
  movementRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  movementText: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  movementAmount: {
    flexShrink: 1,
    maxWidth: '100%',
    textAlign: 'right',
  },
  dialogInput: {
    marginTop: 8,
  },
  correctionButton: {
    alignSelf: 'flex-start',
  },
});
