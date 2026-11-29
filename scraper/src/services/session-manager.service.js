
const { randomUUID } = require("crypto");

const sesiones = new Map();

const ESTADOS_VALIDOS = [
    "creada",
    "iniciando",
    "esperando_login",
    "autenticado",
    "extrayendo",
    "completada",
    "error",
    "cerrada"
];

// Crear una nueva sesión
function crearSesion() {
    const id = randomUUID();
    const fechaActual = new Date();

    const sesion = {
        id,
        estado: "creada",
        error: null,

        // Recursos que posteriormente administrará Playwright
        browser: null,
        context: null,
        page: null,

        // Recursos de pantalla remota
        display: null,
        vncPort: null,
        novncPort: null,

        creadaEn: fechaActual,
        actualizadaEn: fechaActual
    };

    sesiones.set(id, sesion);

    return obtenerEstadoSesion(id);
}

// Obtener una sesión interna
function obtenerSesion(id) {
    const sesion = sesiones.get(id);

    if (!sesion) {
        throw new Error("La sesión no existe");
    }

    return sesion;
}

// Obtener información pública de una sesión
function obtenerEstadoSesion(id) {
    const sesion = obtenerSesion(id);

    return {
        id: sesion.id,
        estado: sesion.estado,
        error: sesion.error,
        creadaEn: sesion.creadaEn,
        actualizadaEn: sesion.actualizadaEn
    };
}

// Actualizar el estado de una sesión
function actualizarEstadoSesion(id, estado, error = null) {
    if (!ESTADOS_VALIDOS.includes(estado)) {
        throw new Error("Estado de sesión no válido");
    }

    const sesion = obtenerSesion(id);

    sesion.estado = estado;
    sesion.error = error;
    sesion.actualizadaEn = new Date();

    return obtenerEstadoSesion(id);
}

// Eliminar una sesión del registro
function eliminarSesion(id) {
    return sesiones.delete(id);
}

// Consultar todas las sesiones
function listarSesiones() {
    return Array.from(sesiones.values()).map(sesion => ({
        id: sesion.id,
        estado: sesion.estado,
        creadaEn: sesion.creadaEn,
        actualizadaEn: sesion.actualizadaEn
    }));
}

module.exports = {
    crearSesion,
    obtenerSesion,
    obtenerEstadoSesion,
    actualizarEstadoSesion,
    eliminarSesion,
    listarSesiones
};
