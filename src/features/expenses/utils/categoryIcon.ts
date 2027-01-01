const CATEGORY_ICONS: Record<string, string> = {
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

export function getCategoryIconName(
  categoryName: string | undefined | null,
  fallback = 'tag-outline',
): string {
  if (!categoryName) {
    return fallback;
  }

  return CATEGORY_ICONS[categoryName] ?? fallback;
}
