package com.unihub.backend.controller;

import com.unihub.backend.dto.estudiante.EstudianteLoginRequest;
import com.unihub.backend.dto.estudiante.EstudianteLoginResponse;
import com.unihub.backend.dto.estudiante.EstudianteActualizacionRequest;
import com.unihub.backend.dto.estudiante.EstudianteMateriasAprobadasRequest;
import com.unihub.backend.dto.estudiante.EstudianteMateriasAprobadasResponse;
import com.unihub.backend.dto.estudiante.EstudianteRecuperarContrasenaRequest;
import com.unihub.backend.dto.estudiante.EstudianteRequest;
import com.unihub.backend.dto.estudiante.EstudianteResponse;
import com.unihub.backend.dto.estudiante.EstudianteTelefonoResponse;
import com.unihub.backend.dto.estudiante.SolicitarRecuperacionRequest;
import com.unihub.backend.dto.estudiante.ConfirmarRecuperacionRequest;

import com.unihub.backend.service.EstudianteService;
import com.unihub.backend.service.JwtService;
import com.unihub.backend.config.JwtAuthenticationInterceptor;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

import static com.unihub.backend.common.Constants.Estudiante.ACTUALIZAR_URL;
import static com.unihub.backend.common.Constants.Estudiante.LOGIN_URL;
import static com.unihub.backend.common.Constants.Estudiante.MATERIAS_APROBADAS_URL;
import static com.unihub.backend.common.Constants.Estudiante.ELIMINAR_MATERIA_APROBADA_URL;
import static com.unihub.backend.common.Constants.Estudiante.REGISTRAR_URL;
import static com.unihub.backend.common.Constants.Estudiante.TELEFONO_URL;
import static com.unihub.backend.common.Constants.Estudiante.SOLICITAR_RECUPERACION_URL;
import static com.unihub.backend.common.Constants.Estudiante.CONFIRMAR_RECUPERACION_URL;

@RestController
@RequestMapping
public class EstudianteController {

    private final EstudianteService estudianteService;
    private final JwtService jwtService;

    public EstudianteController(EstudianteService estudianteService, JwtService jwtService) {
        this.estudianteService = estudianteService;
        this.jwtService = jwtService;
    }

    @PostMapping(REGISTRAR_URL)
    public ResponseEntity<EstudianteResponse> registrar(
            @Valid @RequestBody EstudianteRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(estudianteService.registrar(request));
    }

    @PutMapping(ACTUALIZAR_URL)
    public ResponseEntity<EstudianteResponse> actualizar(
            @PathVariable Long id,
            @RequestAttribute(value = JwtAuthenticationInterceptor.STUDENT_ID_ATTRIBUTE, required = false) Long authenticatedStudentId,
            @Valid @RequestBody EstudianteActualizacionRequest request
    ) {
        jwtService.verificarPropiedad(authenticatedStudentId, id);
        return ResponseEntity.ok(estudianteService.actualizar(id, request));
    }

    @GetMapping(TELEFONO_URL)
    public ResponseEntity<EstudianteTelefonoResponse> obtenerTelefono(@PathVariable Long id) {
        return ResponseEntity.ok(estudianteService.obtenerTelefono(id));
    }

    @PostMapping(LOGIN_URL)
    public ResponseEntity<EstudianteLoginResponse> iniciarSesion(
            @Valid @RequestBody EstudianteLoginRequest request
    ) {
        return ResponseEntity.ok(estudianteService.iniciarSesion(request));
    }

    @GetMapping(MATERIAS_APROBADAS_URL)
    public ResponseEntity<EstudianteMateriasAprobadasResponse> obtenerMateriasAprobadas(
            @PathVariable Long id,
            @RequestParam(required = false) String carrera
    ) {
        return ResponseEntity.ok(estudianteService.obtenerMateriasAprobadas(id, carrera));
    }

    @PutMapping(MATERIAS_APROBADAS_URL)
    public ResponseEntity<EstudianteMateriasAprobadasResponse> actualizarMateriasAprobadas(
            @PathVariable Long id,
            @Valid @RequestBody EstudianteMateriasAprobadasRequest request
    ) {
        return ResponseEntity.ok(estudianteService.actualizarMateriasAprobadas(id, request));
    }

    @DeleteMapping(ELIMINAR_MATERIA_APROBADA_URL)
    public ResponseEntity<EstudianteMateriasAprobadasResponse> eliminarMateriaAprobada(
            @PathVariable Long id,
            @PathVariable String materia
    ) {
        return ResponseEntity.ok(estudianteService.eliminarMateriaAprobada(id, materia));
    }

    // Solicitar recuperación de contraseña.
    @PostMapping(SOLICITAR_RECUPERACION_URL)
    public ResponseEntity<Map<String, String>> solicitarRecuperacion(
            @Valid @RequestBody SolicitarRecuperacionRequest request
    ) {
        estudianteService.solicitarRecuperacion(request);

        return ResponseEntity.ok(
                Map.of(
                        "mensaje",
                        "Si el correo está registrado, recibirás un enlace de recuperación."
                )
        );
    }

    // Confirmar recuperación de contraseña.
    @PostMapping(CONFIRMAR_RECUPERACION_URL)
    public ResponseEntity<Map<String, String>> confirmarRecuperacion(
            @Valid @RequestBody ConfirmarRecuperacionRequest request
    ) {
        estudianteService.confirmarRecuperacion(request);

        return ResponseEntity.ok(
                Map.of(
                        "mensaje",
                        "La contraseña se ha actualizado correctamente."
                )
        );
    }

}
