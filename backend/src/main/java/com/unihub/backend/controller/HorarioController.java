package com.unihub.backend.controller;

import com.unihub.backend.dto.horario.HorarioGeneracionRequest;
import com.unihub.backend.dto.horario.HorarioGeneracionIARequest;
import com.unihub.backend.dto.horario.HorarioMateriaRequest;
import com.unihub.backend.dto.horario.HorarioNormalizacionResponse;
import com.unihub.backend.dto.horario.HorarioResponse2;
import com.unihub.backend.service.HorarioService;
import com.unihub.backend.service.HorarioGeneracionIAService;
import com.unihub.backend.service.HorariosMateriaService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import java.util.List;

import static com.unihub.backend.common.Constants.Horario.GENERAR_URL;
import static com.unihub.backend.common.Constants.Horario.GENERAR_IA_URL;
import static com.unihub.backend.common.Constants.Horario.MATERIAS_AUTOMATICAS_URL;
import static com.unihub.backend.common.Constants.Horario.OBTENER_DATOS_URL;

@RestController
@RequestMapping
public class HorarioController {

    private final HorarioService horarioService;
    private final HorarioGeneracionIAService horarioGeneracionIAService;
    private final HorariosMateriaService horariosMateriaService;

    public HorarioController(
            HorarioService horarioService,
            HorarioGeneracionIAService horarioGeneracionIAService,
            HorariosMateriaService horariosMateriaService
    ) {
        this.horarioService = horarioService;
        this.horarioGeneracionIAService = horarioGeneracionIAService;
        this.horariosMateriaService = horariosMateriaService;
    }

    @PostMapping(OBTENER_DATOS_URL)
    public ResponseEntity<HorarioNormalizacionResponse> obtenerDatos(
            @RequestBody List<HorarioMateriaRequest> materiasCrudas,
            @RequestParam(required = false) String sessionId
    ) {
        return ResponseEntity.ok(
                horarioService.normalizarEntradaCruda(materiasCrudas, sessionId));
    }

    @PostMapping(GENERAR_URL)
    public ResponseEntity<List<HorarioResponse2>> generarhorarios(
            @Valid @RequestBody HorarioGeneracionRequest request
    ) {
        return ResponseEntity.ok(horarioService.generarDesdeSession(request));
    }

    @PostMapping(GENERAR_IA_URL)
    public ResponseEntity<List<HorarioResponse2>> generarHorariosConIA(
            @Valid @RequestBody HorarioGeneracionIARequest request
    ) {
        return ResponseEntity.ok(horarioGeneracionIAService.generar(request));
    }

    @GetMapping(MATERIAS_AUTOMATICAS_URL)
    public ResponseEntity<List<HorarioMateriaRequest>> materiasAutomaticas(
            @RequestParam String carreraTotal,
            @RequestParam Long idEstudiante
    ) {
        return ResponseEntity.ok(
                horariosMateriaService.obtenerHorariosCrudos(carreraTotal, idEstudiante));
    }
}
