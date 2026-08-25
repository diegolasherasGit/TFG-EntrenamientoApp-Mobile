// Extiende app.json para resolver google-services.json en los builds de EAS:
// el fichero está gitignorado y no se sube con el proyecto, así que EAS lo
// inyecta como variable de entorno de tipo fichero (GOOGLE_SERVICES_JSON,
// creada con `eas env:create`) cuyo valor es la ruta donde lo descarga.
// En local la variable no existe y se usa el fichero del repo.
module.exports = ({ config }) => ({
    ...config,
    android: {
        ...config.android,
        googleServicesFile: process.env.GOOGLE_SERVICES_JSON ?? './google-services.json',
    },
});
