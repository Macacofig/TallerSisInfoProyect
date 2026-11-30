
require("dotenv").config();

const express = require("express");
const config = require("./config/scraper.config");

const scraperRoutes = require("./routes/scraper.routes");
const browserService = require("./services/browser.service");
const sessionManager = require("./services/session-manager.service");

const app = express();

app.use(express.json());

app.use("/api/scraper", scraperRoutes);

const server = app.listen(config.port, "0.0.0.0", () => {
    console.log(
        `Servidor iniciado en http://0.0.0.0:${config.port}`
    );
});

let cerrando = false;

async function cerrarServidor() {
    if (cerrando) return;

    cerrando = true;

    console.log("Cerrando servidor...");

    try {
        // Cerrar todos los navegadores y pantallas virtuales
        await browserService.cerrarTodos();

        // Marcar las sesiones como cerradas
        for (const sesion of sessionManager.listarSesiones()) {
            try {
                sessionManager.actualizarEstadoSesion(
                    sesion.id,
                    "cerrada"
                );
            } catch (error) {
                console.error(
                    `Error cerrando estado de sesión ${sesion.id}:`,
                    error.message
                );
            }
        }

        console.log("Todas las sesiones fueron cerradas.");

    } catch (error) {
        console.error("Error durante el cierre:", error);
    }

    server.close(() => {
        process.exit(0);
    });

    // Evitar que el proceso quede esperando conexiones abiertas
    setTimeout(() => process.exit(1), 10000).unref();
}

process.on("SIGINT", cerrarServidor);
process.on("SIGTERM", cerrarServidor);
