import React from 'react';
import { Text as RNText } from 'react-native';
import TestRenderer, {
  act,
  type ReactTestInstance,
  type ReactTestRenderer,
} from 'react-test-renderer';
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

import { ExpenseRepository } from '@database/repositories';
import type { ExpenseWithCategory } from '@database/repositories/ExpenseRepository';

import { ExpensesScreen } from '../ExpensesScreen';

jest.mock('@react-navigation/native', () => {
  const ReactModule = require('react');

  return {
    useFocusEffect: (callback: () => void) => {
      ReactModule.useEffect(() => callback(), [callback]);
    },
  };
});

jest.mock('react-native-paper', () => {
  const ReactModule = require('react');
  const {
    Pressable,
    Text: NativeText,
    View: NativeView,
  } = require('react-native');

  const theme = {
    colors: {
      background: '#fff',
      error: '#b00020',
      onError: '#fff',
      onPrimary: '#fff',
      onSurface: '#000',
      onSurfaceVariant: '#555',
      outlineVariant: '#ccc',
      primary: '#1b5e43',
      primaryContainer: '#d7efe0',
      surface: '#fff',
    },
  };

  const PaperText = ({ children, variant, style, ...props }: any) =>
    ReactModule.createElement(NativeText, props, children);
  const PaperButton = ({ children, onPress, accessibilityLabel, ...props }: any) =>
    ReactModule.createElement(
      Pressable,
      { accessibilityLabel, onPress },
      ReactModule.createElement(NativeText, null, children),
    );
  const PaperCard = ({ children }: any) =>
    ReactModule.createElement(NativeView, null, children);
  PaperCard.Content = ({ children }: any) =>
    ReactModule.createElement(NativeView, null, children);
  PaperCard.Actions = ({ children }: any) =>
    ReactModule.createElement(NativeView, null, children);
  PaperCard.Title = ({ title }: any) =>
    ReactModule.createElement(NativeText, null, title);

  const Menu = ({ visible, anchor, children }: any) =>
    ReactModule.createElement(
      NativeView,
      null,
      anchor,
      visible ? ReactModule.createElement(NativeView, null, children) : null,
    );
  Menu.Item = ({ title, onPress }: any) =>
    ReactModule.createElement(
      Pressable,
      { accessibilityLabel: title, onPress },
      ReactModule.createElement(NativeText, null, title),
    );

  const Dialog = ({ visible, children }: any) =>
    visible ? ReactModule.createElement(NativeView, null, children) : null;
  Dialog.Title = ({ children }: any) =>
    ReactModule.createElement(NativeText, null, children);
  Dialog.Content = ({ children }: any) =>
    ReactModule.createElement(NativeView, null, children);
  Dialog.Actions = ({ children }: any) =>
    ReactModule.createElement(NativeView, null, children);

  return {
    ActivityIndicator: () => ReactModule.createElement(NativeView, null),
    Button: PaperButton,
    Card: PaperCard,
    Dialog,
    FAB: () => ReactModule.createElement(NativeView, null),
    Icon: () => ReactModule.createElement(NativeView, null),
    Menu,
    Portal: ({ children }: any) =>
      ReactModule.createElement(NativeView, null, children),
    Text: PaperText,
    useTheme: () => theme,
  };
});

jest.mock('@features/expenses/components', () => {
  const ReactModule = require('react');
  const { Text: NativeText } = require('react-native');

  return {
    CategoryBreakdownCard: () => null,
    ClassificationTotalsCard: () => null,
    StateCard: ({ title }: any) =>
      ReactModule.createElement(NativeText, null, title),
  };
});

jest.mock('@database/repositories', () => ({
  ExpenseRepository: {
    findByMonth: jest.fn(),
    remove: jest.fn(),
  },
}));

const findByMonthMock = ExpenseRepository.findByMonth as jest.MockedFunction<
  typeof ExpenseRepository.findByMonth
>;

const januaryExpense: ExpenseWithCategory = {
  id: 1,
  date: '2027-01-05',
  description: 'Cafe enero',
  amount: 1000,
  categoryId: 1,
  classification: 'household',
  comparisonGroup: 'Alimentación',
  categoryName: 'Alimentación',
  createdAt: '2027-01-05T10:00:00.000Z',
  updatedAt: '2027-01-05T10:00:00.000Z',
};

const decemberExpense: ExpenseWithCategory = {
  id: 2,
  date: '2026-12-20',
  description: 'Regalo diciembre',
  amount: 2500,
  categoryId: 2,
  classification: 'personal',
  comparisonGroup: 'Otros',
  categoryName: 'Regalos',
  createdAt: '2026-12-20T10:00:00.000Z',
  updatedAt: '2026-12-20T10:00:00.000Z',
};

function collectText(node: ReactTestInstance | string): string[] {
  if (typeof node === 'string') {
    return [node];
  }

  return node.children.flatMap((child) => collectText(child));
}

function findPressable(
  renderer: ReactTestRenderer,
  accessibilityLabel: string,
) {
  const matches = renderer.root.findAll(
    (node) =>
      node.props.accessibilityLabel === accessibilityLabel &&
      typeof node.props.onPress === 'function',
  );

  expect(matches.length).toBeGreaterThan(0);
  return matches[0];
}

async function renderScreen() {
  let renderer!: ReactTestRenderer;

  await act(async () => {
    renderer = TestRenderer.create(
      <ExpensesScreen
        navigation={{ navigate: jest.fn() } as any}
        route={{} as any}
      />,
    );
  });

  return renderer;
}

describe('ExpensesScreen selector de meses', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2027, 0, 15, 12, 0, 0));
    findByMonthMock.mockReset();
    findByMonthMock.mockImplementation(async (month: string) => {
      if (month === '2026-12') {
        return [decemberExpense];
      }
      if (month === '2027-01') {
        return [januaryExpense];
      }
      return [];
    });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('mantiene el mes elegido y muestra solo los gastos de ese mes', async () => {
    const renderer = await renderScreen();

    expect(findByMonthMock).toHaveBeenCalledWith('2027-01');
    expect(
      findPressable(renderer, 'Mes seleccionado: Enero 2027'),
    ).toBeTruthy();
    expect(collectText(renderer.root)).toContain('Cafe enero');

    await act(async () => {
      findPressable(renderer, 'Mes seleccionado: Enero 2027').props.onPress();
    });

    await act(async () => {
      findPressable(renderer, 'Diciembre 2026').props.onPress();
    });

    expect(
      findPressable(renderer, 'Mes seleccionado: Diciembre 2026'),
    ).toBeTruthy();
    expect(
      renderer.root.findAll(
        (node) => node.props.accessibilityLabel === 'Mes seleccionado: Enero 2027',
      ),
    ).toHaveLength(0);
    expect(findByMonthMock).toHaveBeenLastCalledWith('2026-12');

    const texts = collectText(renderer.root);
    expect(texts).toContain('Regalo diciembre');
    expect(texts).not.toContain('Cafe enero');
  });
});
