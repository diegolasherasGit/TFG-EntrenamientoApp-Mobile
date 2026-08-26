const { withMainActivity } = require('@expo/config-plugins');

// El ajuste de Android "Tamaño de pantalla" (Display size) es independiente
// del "Tamaño de fuente" (fontScale, que ya limita ScaledText con
// maxFontSizeMultiplier). Display size cambia la densidad que reporta el
// sistema, y eso escala TODO lo medido en dp -- iconos, paddings, alturas
// fijas -- no solo el texto. Como cada fabricante lo expone distinto
// (Samsung One UI lo combina con el tamaño de fuente en un único slider),
// la app se ve distinta "por defecto" según el dispositivo.
// Forzamos la densidad "de fábrica" del dispositivo (la que tiene antes de
// que el usuario toque ese slider) para que el layout sea consistente,
// dejando fontScale intacto en la Configuration para no romper la
// accesibilidad de tamaño de fuente.
const MARKER = 'DENSITY_DEVICE_STABLE';

const IMPORTS = [
    'import android.content.Context',
    'import android.content.res.Configuration',
    'import android.util.DisplayMetrics',
];

const METHOD = `
  override fun attachBaseContext(newBase: Context) {
    val config = Configuration(newBase.resources.configuration)
    config.densityDpi = DisplayMetrics.DENSITY_DEVICE_STABLE
    super.attachBaseContext(newBase.createConfigurationContext(config))
  }
`;

function withFixedAndroidDensity(config) {
    return withMainActivity(config, (config) => {
        if (config.modResults.language !== 'kt') {
            throw new Error('withFixedAndroidDensity solo soporta MainActivity.kt');
        }

        let { contents } = config.modResults;

        if (!contents.includes(MARKER)) {
            contents = contents.replace(/^package .+\n/, (match) => `${match}${IMPORTS.join('\n')}\n`);
            contents = contents.replace(
                'class MainActivity : ReactActivity() {',
                (match) => `${match}\n${METHOD}`
            );
        }

        config.modResults.contents = contents;
        return config;
    });
}

module.exports = withFixedAndroidDensity;
