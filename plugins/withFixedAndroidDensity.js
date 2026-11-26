const { withMainActivity, withMainApplication } = require('@expo/config-plugins');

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
//
// Hace falta parchear TANTO MainActivity como MainApplication: RN inicializa
// DisplayMetricsHolder (lo que respalda Dimensions.get() y el tamaño real de
// la superficie de render) a partir del contexto de Application, no del de
// Activity. Si solo se corrige Activity, el layout se mide con la densidad
// "de fábrica" pero se pinta sobre una superficie que sigue teniendo el
// tamaño real "con zoom" del sistema -- de ahí el contenido desplazado a la
// izquierda y la barra negra sobrante.
const MARKER = 'DENSITY_DEVICE_STABLE';

const IMPORTS = [
    'import android.content.Context',
    'import android.content.res.Configuration',
    'import android.util.DisplayMetrics',
];

const ACTIVITY_METHOD = `
  override fun attachBaseContext(newBase: Context) {
    val config = Configuration(newBase.resources.configuration)
    config.densityDpi = DisplayMetrics.DENSITY_DEVICE_STABLE
    super.attachBaseContext(newBase.createConfigurationContext(config))
  }
`;

const APPLICATION_METHOD = `
  override fun attachBaseContext(base: Context) {
    val config = Configuration(base.resources.configuration)
    config.densityDpi = DisplayMetrics.DENSITY_DEVICE_STABLE
    super.attachBaseContext(base.createConfigurationContext(config))
  }
`;

function patchKotlinClass(contents, classDeclaration, method) {
    if (contents.includes(MARKER)) {
        return contents;
    }
    const missingImports = IMPORTS.filter((imp) => !contents.includes(imp));
    if (missingImports.length > 0) {
        contents = contents.replace(/^package .+\n/, (match) => `${match}${missingImports.join('\n')}\n`);
    }
    contents = contents.replace(classDeclaration, (match) => `${match}\n${method}`);
    return contents;
}

function withFixedAndroidDensity(config) {
    config = withMainActivity(config, (config) => {
        if (config.modResults.language !== 'kt') {
            throw new Error('withFixedAndroidDensity solo soporta MainActivity.kt');
        }
        config.modResults.contents = patchKotlinClass(
            config.modResults.contents,
            'class MainActivity : ReactActivity() {',
            ACTIVITY_METHOD
        );
        return config;
    });

    config = withMainApplication(config, (config) => {
        if (config.modResults.language !== 'kt') {
            throw new Error('withFixedAndroidDensity solo soporta MainApplication.kt');
        }
        config.modResults.contents = patchKotlinClass(
            config.modResults.contents,
            'class MainApplication : Application(), ReactApplication {',
            APPLICATION_METHOD
        );
        return config;
    });

    return config;
}

module.exports = withFixedAndroidDensity;
