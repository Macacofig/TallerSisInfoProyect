
const express = require("express");
const controller = require("../controllers/scraper.controller");

const router = express.Router();

router.post("/login", controller.iniciarSesion);

router.get(
    "/login/:idSesion/estado",
    controller.obtenerEstadoLogin
);

router.get(
    "/sesiones/:idSesion/filtros",
    controller.obtenerFiltros
);

router.post(
    "/sesiones/:idSesion/filtros/carreras",
    controller.obtenerCarreras
);

router.post(
    "/sesiones/:idSesion/extraer",
    controller.extraer
);

module.exports = router;
