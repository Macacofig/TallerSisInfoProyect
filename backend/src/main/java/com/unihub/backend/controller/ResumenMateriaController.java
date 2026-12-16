package com.unihub.backend.controller;

import com.unihub.backend.dto.resumen.ResumenMateriaResponse;
import com.unihub.backend.dto.resumen.ResumenMateriasResponse;
import com.unihub.backend.service.ResumenMateriaService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

import static com.unihub.backend.common.Constants.ResumenMateria.ACTUALIZAR_URL;
import static com.unihub.backend.common.Constants.ResumenMateria.OBTENER_TODOS_URL;

@RestController
@RequestMapping
public class ResumenMateriaController {

    private final ResumenMateriaService resumenService;

    public ResumenMateriaController(
            ResumenMateriaService resumenService
    ) {
        this.resumenService = resumenService;
    }

    @PostMapping(ACTUALIZAR_URL)
    public ResponseEntity<ResumenMateriaResponse> actualizar() {

        ResumenMateriaResponse resultado =
                resumenService.actualizarResumenes();

        return ResponseEntity.ok(resultado);
    }

    @GetMapping(OBTENER_TODOS_URL)
    public ResponseEntity<List<ResumenMateriasResponse>> obtenerTodosLosResumenes() {

        return ResponseEntity.ok(
            resumenService.obtenerTodosLosResumenes()
        );
    }
}
