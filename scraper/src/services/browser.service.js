
const { chromium } = require("playwright");
const config = require("../config/scraper.config");

const sessionManager = require("./session-manager.service");
const displayService = require("./display.service");

// Iniciar un navegador independiente para una sesión
async function iniciar(idSesion) {
    const sesion = sessionManager.obtenerSesion(idSesion);

    // Reutilizar el navegador si sigue conectado
    if (sesion.browser && sesion.browser.isConnected()) {
        if (sesion.page && !sesion.page.isClosed()) {
            return sesion.page;
        }

        if (sesion.context) {
            sesion.page = await sesion.context.newPage();
            return sesion.page;
        }
    }

    let browser = null;

    try {
        // Crear la pantalla virtual de esta sesión
        const recursos = await displayService.iniciar(idSesion);

        // Iniciar Chromium utilizando su DISPLAY correspondiente
        browser = await chromium.launch({
            ...config.browser,
            env: {
                ...process.env,
                DISPLAY: recursos.display
            }
        });

        const context = await browser.newContext();
        const page = await context.newPage();

        // Guardar los recursos en la sesión correspondiente
        sesion.browser = browser;
        sesion.context = context;
        sesion.page = page;

        return page;

    } catch (error) {
        if (browser) {
            await browser.close().catch(() => {});
        }

        sesion.browser = null;
        sesion.context = null;
        sesion.page = null;

        await displayService.cerrar(idSesion).catch(() => {});

        throw error;
    }
}

// Obtener la página de una sesión
function obtenerPagina(idSesion) {
    const sesion = sessionManager.obtenerSesion(idSesion);

    if (!sesion.page || sesion.page.isClosed()) {
        throw new Error("El navegador de esta sesión no está iniciado");
    }

    return sesion.page;
}

// Obtener el contexto de una sesión
function obtenerContexto(idSesion) {
    const sesion = sessionManager.obtenerSesion(idSesion);

    if (!sesion.context) {
        throw new Error("El contexto de esta sesión no está iniciado");
    }

    return sesion.context;
}

// Cerrar una sesión específica
async function cerrar(idSesion) {
    const sesion = sessionManager.obtenerSesion(idSesion);

    try {
        if (sesion.browser) {
            await sesion.browser.close();
        }
    } finally {
        sesion.browser = null;
        sesion.context = null;
        sesion.page = null;

        await displayService.cerrar(idSesion);
    }
}

// Cerrar todos los navegadores y sus pantallas
async function cerrarTodos() {
    const sesiones = sessionManager.listarSesiones();

    for (const sesion of sesiones) {
        try {
            await cerrar(sesion.id);
        } catch (error) {
            console.error(
                `Error cerrando sesión ${sesion.id}:`,
                error.message
            );
        }
    }
}

module.exports = {
    iniciar,
    obtenerPagina,
    obtenerContexto,
    cerrar,
    cerrarTodos
};
