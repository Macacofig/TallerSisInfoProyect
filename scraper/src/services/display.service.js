
const { spawn } = require("child_process");
const { randomBytes } = require("crypto");
const fs = require("fs/promises");
const path = require("path");

const sessionManager = require("./session-manager.service");

const DISPLAY_BASE = 100;
const VNC_PORT_BASE = 5901;

const TOKEN_FILE = path.resolve(
    __dirname,
    "../../data/vnc-tokens.txt"
);

const procesos = new Map();

const esperar = (ms) =>
    new Promise(resolve => setTimeout(resolve, ms));

// Obtener números libres para pantalla y VNC
function asignarRecursos() {
    const ocupados = new Set(
        [...procesos.values()].map(recurso => recurso.numero)
    );

    let numero = 0;

    while (ocupados.has(numero)) {
        numero++;
    }

    return {
        numero,
        display: `:${DISPLAY_BASE + numero}`,
        vncPort: VNC_PORT_BASE + numero
    };
}

// Actualizar el archivo central de tokens
async function actualizarTokenFile() {
    const contenido = [...procesos.values()]
        .map(recurso =>
            `${recurso.vncToken}: 127.0.0.1:${recurso.vncPort}`
        )
        .join("\n");

    await fs.writeFile(
        TOKEN_FILE,
        contenido ? `${contenido}\n` : "",
        "utf8"
    );
}

// Iniciar pantalla virtual para una sesión
async function iniciar(idSesion) {
    const sesion = sessionManager.obtenerSesion(idSesion);

    if (procesos.has(idSesion)) {
        const recurso = procesos.get(idSesion);

        return {
            display: recurso.display,
            vncPort: recurso.vncPort,
            vncToken: recurso.vncToken
        };
    }

    const recursos = asignarRecursos();

    // Token aleatorio independiente del ID de sesión
    const vncToken = randomBytes(32).toString("hex");

    const tokenFile = TOKEN_FILE;

    const xvfb = spawn("Xvfb", [
        recursos.display,
        "-screen", "0", "1280x720x16"
    ]);

    const proceso = {
        ...recursos,
        vncToken,
        tokenFile,
        xvfb,
        vnc: null
    };

    procesos.set(idSesion, proceso);

    try {
        await esperar(1000);

        if (xvfb.exitCode !== null) {
            throw new Error("No se pudo iniciar Xvfb");
        }

        const vnc = spawn("x11vnc", [
            "-display", recursos.display,
            "-localhost",
            "-forever",
            "-shared",
            "-nopw",
            "-rfbport", String(recursos.vncPort)
        ]);

        proceso.vnc = vnc;

        await esperar(1000);

        if (vnc.exitCode !== null) {
            throw new Error("No se pudo iniciar x11vnc");
        }

        // Registrar el destino que utilizará websockify
        await actualizarTokenFile();

        sesion.display = recursos.display;
        sesion.vncPort = recursos.vncPort;
        sesion.vncToken = vncToken;

        return {
            display: recursos.display,
            vncPort: recursos.vncPort,
            vncToken
        };

    } catch (error) {
        await cerrar(idSesion);
        throw error;
    }
}

// Cerrar pantalla y VNC de una sesión
async function cerrar(idSesion) {
    const recursos = procesos.get(idSesion);

    if (!recursos) return;

    for (const proceso of [recursos.vnc, recursos.xvfb]) {
        if (proceso && proceso.exitCode === null) {
            proceso.kill("SIGTERM");
        }
    }

    procesos.delete(idSesion);

    await actualizarTokenFile();

    const sesion = sessionManager.obtenerSesion(idSesion);

    sesion.display = null;
    sesion.vncPort = null;
    sesion.vncToken = null;
}

// Cerrar todas las pantallas
async function cerrarTodas() {
    for (const idSesion of [...procesos.keys()]) {
        await cerrar(idSesion);
    }
}

module.exports = {
    iniciar,
    cerrar,
    cerrarTodas
};
