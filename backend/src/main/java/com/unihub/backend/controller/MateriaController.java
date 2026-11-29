package com.unihub.backend.controller;

import com.unihub.backend.dto.materia.MateriaResponse;
import com.unihub.backend.service.MateriaCursableService;
import com.unihub.backend.service.MateriaService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RequestParam;

import java.util.List;

import static com.unihub.backend.common.Constants.Materia.CARRERAS_TOTALES_URL;
import static com.unihub.backend.common.Constants.Materia.CARRERAS_URL;
import static com.unihub.backend.common.Constants.Materia.OBTENER_URL;
import static com.unihub.backend.common.Constants.Materia.POR_CARRERA_TOTAL_URL;

@RestController
@RequestMapping
public class MateriaController {

    private final MateriaService materiaService;
    private final MateriaCursableService materiaCursableService;

    public MateriaController(
            MateriaService materiaService,
            MateriaCursableService materiaCursableService
    ) {
        this.materiaService = materiaService;
        this.materiaCursableService = materiaCursableService;
    }

    @GetMapping(CARRERAS_URL)
    public ResponseEntity<List<String>> obtenerCarreras() {
        return ResponseEntity.ok(materiaService.obtenerCarreras());
    }

    @GetMapping(CARRERAS_TOTALES_URL)
    public ResponseEntity<List<String>> obtenerCarrerasTotales() {
        return ResponseEntity.ok(materiaCursableService.obtenerCarrerasTotales());
    }

    @GetMapping(POR_CARRERA_TOTAL_URL)
    public ResponseEntity<List<MateriaResponse>> obtenerPorCarreraTotal(
            @RequestParam String carreraTotal,
            @RequestParam Long idEstudiante
    ) {
        return ResponseEntity.ok(materiaCursableService.obtenerMateriasPorCarreraTotal(
                carreraTotal, idEstudiante));
    }

    @GetMapping(OBTENER_URL)
    public ResponseEntity<List<MateriaResponse>> obtenerMaterias(

        @RequestParam(required = false) String nombre,

        @RequestParam(required = false) String carrera,

        @RequestParam(required = false) Integer semestre

    ) {

        List<MateriaResponse> materias =
            materiaService.obtenerMaterias(
                nombre,
                carrera,
                semestre
            );

        return ResponseEntity.ok(materias);
    }
}
