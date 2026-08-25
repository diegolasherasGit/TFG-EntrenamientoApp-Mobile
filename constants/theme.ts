/**
 * Paleta única de colores de la app (solo tema claro).
 */

import { Platform } from 'react-native';

// Azul de marca oscurecido a #0079b5: texto blanco encima da 4.77:1 (cumple
// WCAG 1.4.3 para texto normal; antes #0084c9 daba 4.08:1, por debajo de 4.5).
const tintColor = '#0079b5';

export const Colors = {
  text: '#212121',
  background: '#ffffff',
  surface: '#f8f8f8',
  primary: '#0079b5',
  // Azul para texto/enlaces. Coincide con primary (cumple sobre blanco).
  link: '#0079b5',
  secondary: '#014d7a',
  accent: '#ffcc00',
  tint: tintColor,
  icon: '#687076',
  border: '#e0e0e0',
  error: '#FF3B30',
  success: '#4CAF50',
  tabIconDefault: '#687076',
  tabIconSelected: tintColor,
};

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
