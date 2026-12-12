package com.unihub.backend.controller;

import com.unihub.backend.dto.estudiante.EstudianteResponse;
import com.unihub.backend.dto.estudiante.EstudianteLoginResponse;
import com.unihub.backend.dto.materia.MateriaResponse;
import com.unihub.backend.dto.estudiante.EstudianteMateriasAprobadasResponse;
import com.unihub.backend.dto.estudiante.EstudianteTelefonoResponse;
import com.unihub.backend.exception.BadRequestException;
import com.unihub.backend.exception.CredencialesInvalidasException;
import com.unihub.backend.exception.CorreoDuplicadoException;
import com.unihub.backend.exception.ResourceNotFoundException;
import com.unihub.backend.service.EstudianteService;
import com.unihub.backend.service.JwtService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import java.util.Optional;
import java.util.List;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import com.unihub.backend.dto.estudiante.SolicitarRecuperacionRequest;
@WebMvcTest(EstudianteController.class)
@TestPropertySource(properties = "app.security.jwt-middleware.enabled=false")
class EstudianteControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private EstudianteService estudianteService;

    @MockitoBean
    private JwtService jwtService;

    @Test
    void deberiaRegistrarEstudiante() throws Exception {
        when(estudianteService.registrar(any())).thenReturn(new EstudianteResponse(
                1L, "Ana Pérez", "71234567", "ana@ucb.edu.bo", "Ingeniería de Sistemas"
        ));

        mockMvc.perform(post("/api/estudiantes")
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {
                    "nombre": "  Ana   Pérez  ",
                    "contrasena": "ClaveSegura1!",
                    "telefono": "71234567",
                    "correoElectronico": "ana@ucb.edu.bo",
                    "carrera": "Ingeniería   de Sistemas"
                }
            """))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.id").value(1))
            .andExpect(jsonPath("$.nombre").value("Ana Pérez"))
            .andExpect(jsonPath("$.telefono").value("71234567"))
            .andExpect(jsonPath("$.correoElectronico").value("ana@ucb.edu.bo"))
            .andExpect(jsonPath("$.carrera").value("Ingeniería de Sistemas"))
            .andExpect(jsonPath("$.contrasena").doesNotExist());

        verify(estudianteService).registrar(any());
    }

    @Test
    void deberiaObtenerTelefonoDeEstudiante() throws Exception {
        when(estudianteService.obtenerTelefono(1L)).thenReturn(new EstudianteTelefonoResponse("71234567"));

        mockMvc.perform(get("/api/estudiantes/1/telefono"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.telefono").value("71234567"));

        verify(estudianteService).obtenerTelefono(1L);
    }

    @Test
    void deberiaRechazarContrasenaSinRequisitos() throws Exception {
        mockMvc.perform(post("/api/estudiantes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(cuerpo("Clave1!")))
                .andExpect(status().isBadRequest());

        verify(estudianteService, never()).registrar(any());
    }

    @Test
    void deberiaResponder409CuandoElCorreoYaEstaRegistrado() throws Exception {
        doThrow(new CorreoDuplicadoException("ana@ucb.edu.bo"))
                .when(estudianteService).registrar(any());

        mockMvc.perform(post("/api/estudiantes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(cuerpo("ClaveSegura1!")))
                .andExpect(status().isConflict())
                .andExpect(content().string("El correo ya ha sido registrado"));
    }

    @Test
    void deberiaResponder401CuandoLasCredencialesSonInvalidas() throws Exception {
        doThrow(new CredencialesInvalidasException())
            .when(estudianteService).iniciarSesion(any());

        mockMvc.perform(post("/api/estudiantes/login")
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {
                    "correoElectronico": "ana@ucb.edu.bo",
                    "contrasena": "incorrecta"
                }
            """))
        .andExpect(status().isUnauthorized());
    }

    @Test
    void deberiaDevolverTokenYPerfilAlIniciarSesion() throws Exception {
        when(estudianteService.iniciarSesion(any())).thenReturn(new EstudianteLoginResponse(
            "jwt-de-prueba",
            3600,
            new EstudianteResponse(1L, "Ana Pérez", "71234567", "ana@ucb.edu.bo", "Ingeniería")
        ));

        mockMvc.perform(post("/api/estudiantes/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                        "correoElectronico": "ana@ucb.edu.bo",
                        "contrasena": "ClaveSegura1!"
                    }
                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").value("jwt-de-prueba"))
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.expiresIn").value(3600))
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.correoElectronico").value("ana@ucb.edu.bo"));
    }

    @Test
    void deberiaRechazarTelefonoInvalido() throws Exception {mockMvc.perform(post("/api/estudiantes")
        .contentType(MediaType.APPLICATION_JSON)
        .content(cuerpo("ClaveSegura1!", "51234567", "ana@ucb.edu.bo")))
        .andExpect(status().isBadRequest());

        verify(estudianteService, never()).registrar(any());
    }

    @Test
    void deberiaRechazarCorreoFueraDelDominioUcb() throws Exception {
        mockMvc.perform(post("/api/estudiantes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(cuerpo("ClaveSegura1!", "71234567", "ana@gmail.com")))
                .andExpect(status().isBadRequest());

        verify(estudianteService, never()).registrar(any());
    }

    @Test
    void deberiaActualizarTodosLosCampos() throws Exception {
    when(estudianteService.actualizar(eq(1L), any()))
        .thenReturn(new EstudianteResponse(
            1L, "Ana María Pérez", "71234568", "ana.maria@ucb.edu.bo", "Medicina"
        ));

    mockMvc.perform(put("/api/estudiantes/1")
            .requestAttr("authenticatedStudentId", 1L)
            .header("Authorization", "Bearer jwt-valido")
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {
                    "nombre": "Ana María Pérez",
                    "telefono": "71234568",
                    "carrera": "Medicina"
                }
                """))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.nombre").value("Ana María Pérez"))
        .andExpect(jsonPath("$.telefono").value("71234568"))
        .andExpect(jsonPath("$.correoElectronico").value("ana.maria@ucb.edu.bo"))
        .andExpect(jsonPath("$.carrera").value("Medicina"))
        .andExpect(jsonPath("$.contrasena").doesNotExist());

    verify(estudianteService).actualizar(eq(1L), any());
    }

    @Test
    void deberiaResponder404CuandoElEstudianteNoExiste() throws Exception {
    doThrow(new ResourceNotFoundException("Estudiante no encontrado"))
        .when(estudianteService).actualizar(eq(99L), any());

    mockMvc.perform(put("/api/estudiantes/99")
        .requestAttr("authenticatedStudentId", 99L)
        .header("Authorization", "Bearer jwt-valido")
        .contentType(MediaType.APPLICATION_JSON)
        .content(cuerpoActualizacion("Ana Pérez", "71234567", "Ingeniería de Sistemas")))
        .andExpect(status().isNotFound());
    }

    @Test
    void deberiaRechazarActualizacionConNombreVacio() throws Exception {
    mockMvc.perform(put("/api/estudiantes/1")
            .requestAttr("authenticatedStudentId", 1L)
            .header("Authorization", "Bearer jwt-valido")
            .contentType(MediaType.APPLICATION_JSON)
            .content(cuerpoActualizacion("", "71234567", "Ingeniería")))
        .andExpect(status().isBadRequest());

    verify(estudianteService, never()).actualizar(anyLong(), any());
    }

    @Test
    void deberiaRechazarActualizacionConTelefonoInvalido() throws Exception {
    mockMvc.perform(put("/api/estudiantes/1")
            .requestAttr("authenticatedStudentId", 1L)
            .header("Authorization", "Bearer jwt-valido")
            .contentType(MediaType.APPLICATION_JSON)
        .content(cuerpoActualizacion("Ana Pérez", "51234567", "Ingeniería")))
        .andExpect(status().isBadRequest());

    verify(estudianteService, never()).actualizar(anyLong(), any());
    }

    @Test
    void deberiaActualizarMateriasAprobadas() throws Exception {
        when(estudianteService.actualizarMateriasAprobadas(eq(1L), any())).thenReturn(
                new EstudianteMateriasAprobadasResponse(
                        1L, "Ingeniería de Sistemas", List.of("SIS-111", "SIS-112"), List.of()));

        mockMvc.perform(put("/api/estudiantes/1/materias-aprobadas")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                        "materias": ["SIS-111", "SIS-112"]
                    }
                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.idEstudiante").value(1))
                .andExpect(jsonPath("$.carrera").value("Ingeniería de Sistemas"))
                .andExpect(jsonPath("$.materiasAprobadas[0]").value("SIS-111"))
                .andExpect(jsonPath("$.materiasAprobadas[1]").value("SIS-112"));

        verify(estudianteService).actualizarMateriasAprobadas(eq(1L), any());
    }

    @Test
    void deberiaResponder404AlActualizarMateriasSiElEstudianteNoExiste() throws Exception {
        doThrow(new ResourceNotFoundException("Estudiante no encontrado"))
                .when(estudianteService).actualizarMateriasAprobadas(eq(99L), any());

        mockMvc.perform(put("/api/estudiantes/99/materias-aprobadas")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                            "materias": ["SIS-111"]
                        }
                """))
                .andExpect(status().isNotFound());
    }

    @Test
    void deberiaPermitirGuardarListaVaciaDeMaterias() throws Exception {
        when(estudianteService.actualizarMateriasAprobadas(eq(1L), any())).thenReturn(
                new EstudianteMateriasAprobadasResponse(
                        1L, "Ingeniería de Sistemas", List.of(), List.of()));

        mockMvc.perform(put("/api/estudiantes/1/materias-aprobadas")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                        "materias": []
                    }
                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.materiasAprobadas").isEmpty());

        verify(estudianteService).actualizarMateriasAprobadas(eq(1L), any());
    }

    @Test
    void deberiaObtenerMateriasAprobadasPorCarrera() throws Exception {
        when(estudianteService.obtenerMateriasAprobadas(1L, "Ingeniería de Sistemas")).thenReturn(
                new EstudianteMateriasAprobadasResponse(
                        1L,
                        "Ingeniería de Sistemas",
                        List.of("SIS-111"),
                        List.of(new MateriaResponse(
                                1L, "SIS-111", "Programación", "Ingeniería de Sistemas", 1, List.of()))
                ));

        mockMvc.perform(get("/api/estudiantes/1/materias-aprobadas")
                .param("carrera", "Ingeniería de Sistemas"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.idEstudiante").value(1))
                .andExpect(jsonPath("$.carrera").value("Ingeniería de Sistemas"))
                .andExpect(jsonPath("$.materiasAprobadas[0]").value("SIS-111"))
                .andExpect(jsonPath("$.materiasDisponibles[0].codigo").value("SIS-111"));

        verify(estudianteService).obtenerMateriasAprobadas(1L, "Ingeniería de Sistemas");
    }

    @Test
    void deberiaEliminarMateriaAprobadaPorRuta() throws Exception {
        when(estudianteService.eliminarMateriaAprobada(1L, "SIS-111")).thenReturn(
                new EstudianteMateriasAprobadasResponse(
                        1L, "Ingeniería de Sistemas", List.of("SIS-112"), List.of()));

        mockMvc.perform(delete("/api/estudiantes/1/materias-aprobadas/SIS-111"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.materiasAprobadas[0]").value("SIS-112"));

        verify(estudianteService).eliminarMateriaAprobada(1L, "SIS-111");
    }

    @Test
    void deberiaSolicitarRecuperacionDeContrasena() throws Exception {

        mockMvc.perform(post("/api/estudiantes/recuperar-contrasena/solicitar")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                            {
                                "correoElectronico": "ana@ucb.edu.bo"
                            }
                        """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mensaje")
                        .value("Si el correo está registrado, recibirás un enlace de recuperación."));

        verify(estudianteService).solicitarRecuperacion(
                any(SolicitarRecuperacionRequest.class)
        );
    }

    @Test
    void deberiaConfirmarRecuperacionDeContrasena() throws Exception {

        mockMvc.perform(post("/api/estudiantes/recuperar-contrasena/confirmar")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                            {
                                "token": "token-de-prueba",
                                "nuevaContrasena": "NuevaClave1!",
                                "confirmarNuevaContrasena": "NuevaClave1!"
                            }
                        """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mensaje")
                        .value("La contraseña se ha actualizado correctamente."));

        verify(estudianteService).confirmarRecuperacion(any());
    }

    @Test
    void deberiaResponder400CuandoLasContrasenasNoCoinciden() throws Exception {

        doThrow(new BadRequestException("Las contraseñas no coinciden"))
                .when(estudianteService).confirmarRecuperacion(any());

        mockMvc.perform(post("/api/estudiantes/recuperar-contrasena/confirmar")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                            {
                                "token": "token-de-prueba",
                                "nuevaContrasena": "NuevaClave1!",
                                "confirmarNuevaContrasena": "OtraClave1!"
                            }
                        """))
                .andExpect(status().isBadRequest())
                .andExpect(content().string("Las contraseñas no coinciden"));
    }

    @Test
    void deberiaRechazarRecuperacionConContrasenaDebil() throws Exception {

        mockMvc.perform(post("/api/estudiantes/recuperar-contrasena/confirmar")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                            {
                                "token": "token-de-prueba",
                                "nuevaContrasena": "debil",
                                "confirmarNuevaContrasena": "debil"
                            }
                        """))
                .andExpect(status().isBadRequest());

        verify(estudianteService, never()).confirmarRecuperacion(any());
    }

    private String cuerpo(String contrasena) {
        return cuerpo(contrasena, "71234567", "ana@ucb.edu.bo");
    }

    @Test
    void deberiaRechazarActualizacionSinTokenValido() throws Exception {
        org.mockito.Mockito.doThrow(new CredencialesInvalidasException())
                .when(jwtService).verificarPropiedad(1L, 1L);
        mockMvc.perform(put("/api/estudiantes/1")
                .requestAttr("authenticatedStudentId", 1L)
                .contentType(MediaType.APPLICATION_JSON)
                .content(cuerpoActualizacion("Ana Pérez", "71234567", "Ingeniería")))
            .andExpect(status().isUnauthorized());

        verify(estudianteService, never()).actualizar(anyLong(), any());
    }

    @Test
    void deberiaImpedirActualizarElPerfilDeOtroEstudiante() throws Exception {
        org.mockito.Mockito.doThrow(new com.unihub.backend.exception.AccesoNoAutorizadoException())
                .when(jwtService).verificarPropiedad(2L, 1L);

        mockMvc.perform(put("/api/estudiantes/1")
                .requestAttr("authenticatedStudentId", 2L)
                .header("Authorization", "Bearer jwt-ajeno")
                .contentType(MediaType.APPLICATION_JSON)
                .content(cuerpoActualizacion("Ana Pérez", "71234567", "Ingeniería")))
            .andExpect(status().isForbidden());

        verify(estudianteService, never()).actualizar(anyLong(), any());
    }

    private String cuerpo(String contrasena, String telefono, String correo) {
        return """
            {
                "nombre": "Ana Pérez",
                "contrasena": "%s",
                "telefono": "%s",
                "correoElectronico": "%s",
                "carrera": "Ingeniería de Sistemas"
            }
        """.formatted(contrasena, telefono, correo);
    }

    private String cuerpoActualizacion(String nombre, String telefono, String carrera) {
        return """
            {
                "nombre": "%s",
                "telefono": "%s",
                "carrera": "%s"
            }
        """.formatted(nombre, telefono, carrera);
    }
}
