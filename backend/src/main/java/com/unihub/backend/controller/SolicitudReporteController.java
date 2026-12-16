package com.unihub.backend.controller;

import com.unihub.backend.dto.reporte.SolicitudReporteRequest;
import com.unihub.backend.dto.reporte.SolicitudReporteResponse;
import com.unihub.backend.service.SolicitudReporteService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

import static com.unihub.backend.common.Constants.SolicitudReporte.ACEPTAR_URL;
import static com.unihub.backend.common.Constants.SolicitudReporte.CREAR_URL;
import static com.unihub.backend.common.Constants.SolicitudReporte.PENDIENTES_URL;
import static com.unihub.backend.common.Constants.SolicitudReporte.RECHAZAR_URL;
import static com.unihub.backend.common.Constants.SolicitudReporte.TODAS_URL;

@RestController
public class SolicitudReporteController {

    private final SolicitudReporteService solicitudReporteService;

    public SolicitudReporteController(SolicitudReporteService solicitudReporteService) {
        this.solicitudReporteService = solicitudReporteService;
    }

    @PostMapping(CREAR_URL)
    public ResponseEntity<SolicitudReporteResponse> crear(@RequestBody SolicitudReporteRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(solicitudReporteService.crear(request));
    }

    @GetMapping(TODAS_URL)
    public ResponseEntity<List<SolicitudReporteResponse>> obtenerTodas() {
        return ResponseEntity.ok(solicitudReporteService.obtenerTodas());
    }

    @GetMapping(PENDIENTES_URL)
    public ResponseEntity<List<SolicitudReporteResponse>> obtenerPendientes() {
        return ResponseEntity.ok(solicitudReporteService.obtenerPendientes());
    }

    @PostMapping(ACEPTAR_URL)
    public ResponseEntity<SolicitudReporteResponse> aceptar(@PathVariable Long idSolicitud) {
        return ResponseEntity.ok(solicitudReporteService.aceptar(idSolicitud));
    }

    @PostMapping(RECHAZAR_URL)
    public ResponseEntity<SolicitudReporteResponse> rechazar(@PathVariable Long idSolicitud) {
        return ResponseEntity.ok(solicitudReporteService.rechazar(idSolicitud));
    }
}
