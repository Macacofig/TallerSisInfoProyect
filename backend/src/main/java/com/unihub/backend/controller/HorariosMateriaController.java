package com.unihub.backend.controller;

import com.unihub.backend.dto.horario.HorariosMateriaCargaRequest;
import com.unihub.backend.dto.horario.HorariosMateriaResponse;
import com.unihub.backend.service.HorariosMateriaService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

import static com.unihub.backend.common.Constants.HorariosMateria.CREAR_URL;
import static com.unihub.backend.common.Constants.HorariosMateria.LISTAR_URL;

@RestController
@RequestMapping
public class HorariosMateriaController {

    private final HorariosMateriaService horariosMateriaService;

    public HorariosMateriaController(HorariosMateriaService horariosMateriaService) {
        this.horariosMateriaService = horariosMateriaService;
    }

    @PostMapping(CREAR_URL)
    public ResponseEntity<HorariosMateriaResponse> crear(
            @Valid @RequestBody HorariosMateriaCargaRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(horariosMateriaService.guardar(request));
    }

    @GetMapping(LISTAR_URL)
    public ResponseEntity<List<HorariosMateriaResponse>> listar() {
        return ResponseEntity.ok(horariosMateriaService.listar());
    }
}
