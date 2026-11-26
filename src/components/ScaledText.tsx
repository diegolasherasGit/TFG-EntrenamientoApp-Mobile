import React from 'react';
import { Text as RNText, TextInput as RNTextInput, TextProps, TextInputProps } from 'react-native';

// Limita cuánto puede crecer el texto con el tamaño de fuente/pantalla del
// sistema. Sin este tope, en dispositivos con la fuente del sistema puesta
// grande (frecuente en Samsung One UI) los contenedores de altura fija se
// desbordan y la app entera se ve "con zoom de más". Con 1.3 (el máximo del
// slider clásico de Android) se seguían viendo layouts desbordados en
// pruebas reales, así que se bajó a 1.1: deja algo de margen de
// accesibilidad sin llegar al desborde.
const MAX_FONT_SCALE = 1.1;

export const Text = React.forwardRef<RNText, TextProps>((props, ref) => (
    <RNText ref={ref} maxFontSizeMultiplier={MAX_FONT_SCALE} {...props} />
));
Text.displayName = 'Text';

export const TextInput = React.forwardRef<RNTextInput, TextInputProps>((props, ref) => (
    <RNTextInput ref={ref} maxFontSizeMultiplier={MAX_FONT_SCALE} {...props} />
));
TextInput.displayName = 'TextInput';
