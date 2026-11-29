
const authService = require("../services/auth.service");
const scraperService = require("../services/scraper.service");
const sessionManager = require("../services/session-manager.service");

const fs = require("fs/promises");
const path = require("path");

// Crear una sesión e iniciar su proceso de autenticación
async function iniciarSesion(req, res) {
    let nuevaSesion = null;

    try {
        nuevaSesion = sessionManager.crearSesion();

        const resultado = await authService.iniciarSesion(
            nuevaSesion.id
        );

        const sesionInterna = sessionManager.obtenerSesion(
            nuevaSesion.id
        );

        res.status(201).json({
            idSesion: nuevaSesion.id,
            estado: resultado.estado,
            mensaje: resultado.mensaje,
            vncToken: sesionInterna.vncToken
        });

    } catch (error) {
        console.error("Error en el inicio de sesión:", error);

        res.status(500).json({
            error: "No se pudo iniciar la sesión",
            idSesion: nuevaSesion?.id || null,
            detalle: error.message
        });
    }
}

// Consultar el estado de una sesión específica
async function obtenerEstadoLogin(req, res) {
    try {
        const { idSesion } = req.params;

        const estado = authService.obtenerEstadoLogin(idSesion);

        res.json(estado);

    } catch (error) {
        res.status(404).json({
            error: "No se pudo consultar la sesión",
            detalle: error.message
        });
    }
}

// Extraer materias de una sesión específica
async function extraer(req, res) {
    try {
        const { idSesion } = req.params;
        const { programa, periodo, carrera } = req.body;

        const sesion = sessionManager.obtenerSesion(idSesion);

        if (sesion.estado !== "autenticado") {
            return res.status(409).json({
                error: "La sesión todavía no está autenticada",
                estado: sesion.estado
            });
        }

        sessionManager.actualizarEstadoSesion(
            idSesion,
            "extrayendo"
        );

        try {
            const filtros = await scraperService.aplicarFiltros({
                idSesion,
                programa,
                periodo,
                carrera
            });

            const materias = await scraperService.extraerMaterias(
                idSesion
            );

            const directorio = path.resolve(
                __dirname,
                "../../data"
            );

            await fs.mkdir(directorio, {
                recursive: true
            });

            const archivo = path.join(
                directorio,
                `${idSesion}-materias.json`
            );

            const datos = {
                idSesion,
                fechaExtraccion: new Date().toISOString(),
                filtros,
                total: materias.length,
                materias
            };

            await fs.writeFile(
                archivo,
                JSON.stringify(datos, null, 2),
                "utf8"
            );

            sessionManager.actualizarEstadoSesion(
                idSesion,
                "autenticado"
            );

            return res.json({
                mensaje: "Extracción completada",
                total: materias.length,
                materias
            });

        } catch (error) {
            sessionManager.actualizarEstadoSesion(
                idSesion,
                "error",
                error.message
            );

            throw error;
        }

    } catch (error) {
        console.error("Error en la extracción:", error);

        res.status(500).json({
            error: "No se pudo completar la extracción",
            detalle: error.message
        });
    }
}

async function obtenerFiltros(req, res) {
    try {
        const { idSesion } = req.params;

        const sesion = sessionManager.obtenerSesion(idSesion);

        if (sesion.estado !== "autenticado") {
            return res.status(409).json({
                error: "La sesión todavía no está autenticada",
                estado: sesion.estado
            });
        }

        const filtros = await scraperService.extraerFiltros(idSesion);

        res.json(filtros);

    } catch (error) {
        console.error("Error obteniendo filtros:", error);

        res.status(500).json({
            error: "No se pudieron obtener los filtros",
            detalle: error.message
        });
    }
}

async function obtenerCarreras(req, res) {
    try {
        const { idSesion } = req.params;
        const { programa, periodo } = req.body;

        const sesion = sessionManager.obtenerSesion(idSesion);

        if (sesion.estado !== "autenticado") {
            return res.status(409).json({
                error: "La sesión todavía no está autenticada",
                estado: sesion.estado
            });
        }

        if (!programa || !periodo) {
            return res.status(400).json({
                error: "Debes proporcionar programa y periodo"
            });
        }

        const carreras = await scraperService.obtenerCarreras(
            idSesion,
            programa,
            periodo
        );

        res.json({
            programa,
            periodo,
            carreras
        });

    } catch (error) {
        console.error("Error obteniendo carreras:", error);

        res.status(500).json({
            error: "No se pudieron obtener las carreras",
            detalle: error.message
        });
    }
}

module.exports = {
    iniciarSesion,
    obtenerEstadoLogin,
    obtenerFiltros,
    obtenerCarreras,
    extraer
};
