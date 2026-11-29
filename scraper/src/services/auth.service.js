
const browserService = require("./browser.service");
const sessionManager = require("./session-manager.service");

const config = require("../config/scraper.config");
const scraperService = require("./scraper.service");

// Iniciar autenticación para una sesión específica
async function iniciarSesion(idSesion) {
    const sesion = sessionManager.obtenerSesion(idSesion);

    if (
        sesion.estado === "iniciando" ||
        sesion.estado === "esperando_login" ||
        sesion.estado === "autenticado"
    ) {
        return {
            estado: sesion.estado,
            mensaje: "Esta sesión ya está en proceso o autenticada"
        };
    }

    sessionManager.actualizarEstadoSesion(
        idSesion,
        "iniciando"
    );

    try {
        const page = await browserService.iniciar(idSesion);

        await page.goto(config.urls.login, {
            waitUntil: "domcontentloaded",
            timeout: 120000
        });
        await page.keyboard.press("F11");

        sessionManager.actualizarEstadoSesion(
            idSesion,
            "esperando_login"
        );

        // Continuar la autenticación en segundo plano
        completarLogin(idSesion);

        return {
            estado: "esperando_login",
            mensaje: "Navegador iniciado. Esperando inicio de sesión."
        };

    } catch (error) {
        sessionManager.actualizarEstadoSesion(
            idSesion,
            "error",
            error.message
        );

        throw error;
    }
}

// Completar el proceso de autenticación
async function completarLogin(idSesion) {
    try {
        const page = browserService.obtenerPagina(idSesion);

        await page.waitForURL(
            /\/inicio(?:[/?#]|$)/,
            {
                timeout: 120000,
                waitUntil: "commit"
            }
        );

        await page.goto(config.urls.oferta, {
            waitUntil: "domcontentloaded",
            timeout: 120000
        });

        await page.locator("table.mat-table").first().waitFor({
            state: "visible",
            timeout: 30000
        });

        // Obtener los filtros disponibles de esta sesión
        const filtros = await scraperService.extraerFiltros(idSesion);

        console.log(
            `Filtros disponibles para la sesión ${idSesion}:`,
            JSON.stringify(filtros, null, 2)
        );

        sessionManager.actualizarEstadoSesion(
            idSesion,
            "autenticado"
        );

        console.log(`Sesión ${idSesion} autenticada correctamente`);

    } catch (error) {
        sessionManager.actualizarEstadoSesion(
            idSesion,
            "error",
            error.message
        );

        console.error(
            `Error completando login de ${idSesion}:`,
            error.message
        );
    }
}

// Consultar estado de una sesión específica
function obtenerEstadoLogin(idSesion) {
    return sessionManager.obtenerEstadoSesion(idSesion);
}

module.exports = {
    iniciarSesion,
    obtenerEstadoLogin
};
