package com.unihub.backend.service;

import com.unihub.backend.dto.estudiante.EstudianteLoginRequest;
import com.unihub.backend.dto.estudiante.EstudianteLoginResponse;
import com.unihub.backend.dto.estudiante.EstudianteActualizacionRequest;
import com.unihub.backend.dto.estudiante.EstudianteMateriasAprobadasRequest;
import com.unihub.backend.dto.estudiante.EstudianteMateriasAprobadasResponse;
import com.unihub.backend.dto.estudiante.EstudianteRequest;
import com.unihub.backend.dto.estudiante.EstudianteResponse;
import com.unihub.backend.dto.estudiante.EstudianteTelefonoResponse;
import com.unihub.backend.entity.Estudiante;
import com.unihub.backend.exception.BadRequestException;
import com.unihub.backend.exception.CorreoDuplicadoException;
import com.unihub.backend.exception.CredencialesInvalidasException;
import com.unihub.backend.exception.ResourceNotFoundException;
import com.unihub.backend.exception.TooManyLoginAttemptsException;
import com.unihub.backend.mapper.EstudianteMapper;
import com.unihub.backend.repository.EstudianteRepository;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.MethodOrderer.OrderAnnotation;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import com.unihub.backend.dto.estudiante.SolicitarRecuperacionRequest;
import com.unihub.backend.dto.estudiante.ConfirmarRecuperacionRequest;
import com.unihub.backend.service.PasswordRecoveryTokenService;
import com.unihub.backend.service.EmailService;

@ExtendWith(MockitoExtension.class)
@TestMethodOrder(OrderAnnotation.class)
class EstudianteServiceTest {

    @Mock
    private EstudianteRepository estudianteRepository;

    @Mock
    private MateriaService materiaService;

    @Mock
    private PasswordRecoveryTokenService passwordRecoveryTokenService;

    @Mock
    private EmailService emailService;

    private EstudianteService estudianteService;
    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
    private static int numeroPrueba;

    @BeforeEach
    void setUp() {
        estudianteService = new EstudianteService(
                estudianteRepository,
                new EstudianteMapper(),
                new JwtService("test-secret-key-with-at-least-32-bytes", 3600),
                passwordEncoder,
                new LoginAttemptRateLimiter(),
                materiaService,
                passwordRecoveryTokenService,
                emailService
        );
    
        numeroPrueba++;
    }

    private void mostrarResultado(String descripcion) {
        System.out.println("-----------------------------");
        System.out.println("PRUEBA " + numeroPrueba);
        System.out.println("-----------------------------");
        System.out.println(descripcion);
        System.out.println("Resultado: OK");
        System.out.println("-----------------------------");
    }

    @Test
    @Order(1)
    void deberiaRegistrarEstudianteNormalizandoEspacios() {
        EstudianteRequest request = new EstudianteRequest(
                "  Ana   Pérez  ",
                "  ClaveSegura1!  ",
                " 71234567 ",
                " ana@ucb.edu.bo ",
                "  Ingeniería   de   Sistemas  "
        );
        when(estudianteRepository.existsByCorreoElectronicoIgnoreCase("ana@ucb.edu.bo")).thenReturn(false);
        when(estudianteRepository.save(any(Estudiante.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        EstudianteResponse resultado = estudianteService.registrar(request);

        assertEquals("Ana Pérez", resultado.nombre());
        assertEquals("71234567", resultado.telefono());
        assertEquals("ana@ucb.edu.bo", resultado.correoElectronico());
        assertEquals("Ingeniería de Sistemas", resultado.carrera());

        ArgumentCaptor<Estudiante> captor = ArgumentCaptor.forClass(Estudiante.class);
        verify(estudianteRepository).save(captor.capture());
        assertEquals(Estudiante.Rol.STUDENT, captor.getValue().getRol());
        org.junit.jupiter.api.Assertions.assertTrue(
                passwordEncoder.matches("ClaveSegura1!", captor.getValue().getContrasena())
        );
        mostrarResultado("Registrar estudiante normalizando espacios en los campos");
    }

    @Test
    @Order(2)
    void deberiaRechazarCorreoElectronicoDuplicado() {
        EstudianteRequest request = new EstudianteRequest(
                "Ana Pérez", "ClaveSegura1!", "71234567", "ana@ucb.edu.bo", "Ingeniería"
        );
        when(estudianteRepository.existsByCorreoElectronicoIgnoreCase("ana@ucb.edu.bo")).thenReturn(true);

        CorreoDuplicadoException excepcion = assertThrows(
                CorreoDuplicadoException.class,
                () -> estudianteService.registrar(request)
        );

        assertEquals("El correo ya ha sido registrado", excepcion.getMessage());
        assertEquals("ana@ucb.edu.bo", excepcion.correoElectronico());
        verify(estudianteRepository, never()).save(any(Estudiante.class));
        mostrarResultado("Rechazar registro cuando el correo ya está registrado");
    }

    @Test
    @Order(6)
    void deberiaActualizarTodosLosCampos() {
        Estudiante estudiante = new Estudiante(
                "Ana Pérez", "ClaveSegura1!", "71234567", "ana@ucb.edu.bo", "Ingeniería"
        );
        EstudianteActualizacionRequest request = new EstudianteActualizacionRequest(
                "Ana María Pérez", "71234568", "Medicina"
        );
        when(estudianteRepository.findById(1L)).thenReturn(Optional.of(estudiante));
        when(estudianteRepository.save(estudiante)).thenReturn(estudiante);

        EstudianteResponse resultado = estudianteService.actualizar(1L, request);

        assertEquals("Ana María Pérez", resultado.nombre());
        assertEquals("71234568", resultado.telefono());
        assertEquals("ana@ucb.edu.bo", resultado.correoElectronico());
        assertEquals("Medicina", resultado.carrera());
        assertEquals("ClaveSegura1!", estudiante.getContrasena());
        verify(estudianteRepository).save(estudiante);
        verify(estudianteRepository, never()).existsByCorreoElectronicoIgnoreCaseAndIdNot(anyString(), anyLong());
        System.out.println("Test 1");
        System.out.println("Actualizar todos los campos");
        System.out.println("Respuesta OK");
    }

    @Test
    void deberiaObtenerTelefonoPorId() {        Estudiante estudiante = new Estudiante(
                "Ana Pérez", "ClaveSegura1!", "71234567", "ana@ucb.edu.bo", "Ingeniería"
        );
        when(estudianteRepository.findById(1L)).thenReturn(Optional.of(estudiante));

        EstudianteTelefonoResponse resultado = estudianteService.obtenerTelefono(1L);

        assertEquals("71234567", resultado.telefono());
        verify(estudianteRepository).findById(1L);
    }

    @Test
    void deberiaLanzar404SiNoExisteEstudianteAlObtenerTelefono() {
        when(estudianteRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(
                com.unihub.backend.exception.ResourceNotFoundException.class,
                () -> estudianteService.obtenerTelefono(99L)
        );
    }

    @Test
    void deberiaActualizarMateriasAprobadasSinDuplicados() {
        Estudiante estudiante = new Estudiante(
                "Ana Pérez", "ClaveSegura1!", "71234567", "ana@ucb.edu.bo", "Ingeniería de Sistemas"
        );
        when(estudianteRepository.findById(1L)).thenReturn(Optional.of(estudiante));
        when(materiaService.obtenerMaterias(null, "Ingeniería de Sistemas", null)).thenReturn(List.of());

        EstudianteMateriasAprobadasResponse resultado = estudianteService.actualizarMateriasAprobadas(
                1L,
                new EstudianteMateriasAprobadasRequest(List.of(" SIS-111 ", "SIS-112", " ", "SIS-111"))
        );

        assertEquals(List.of("SIS-111", "SIS-112"), resultado.materiasAprobadas());
        verify(estudianteRepository).reemplazarMateriasAprobadas(
                1L, new String[]{"SIS-111", "SIS-112"});
        mostrarResultado("Actualizar materias aprobadas evitando duplicados");
    }

    @Test
    void deberiaRechazarMateriasAprobadasCuandoElEstudianteNoExiste() {
        when(estudianteRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(
                com.unihub.backend.exception.ResourceNotFoundException.class,
                () -> estudianteService.actualizarMateriasAprobadas(
                        99L,
                        new EstudianteMateriasAprobadasRequest(List.of("SIS-111"))
                )
        );
        verify(estudianteRepository, never()).reemplazarMateriasAprobadas(anyLong(), any());
        mostrarResultado("Rechazar materias aprobadas cuando el estudiante no existe");
    }

    @Test
    void deberiaObtenerMateriasAprobadasFiltrandoPorCarrera() {
        Estudiante estudiante = new Estudiante(
                "Ana Pérez", "ClaveSegura1!", "71234567", "ana@ucb.edu.bo", "Ingeniería de Sistemas"
        );
        estudiante.agregarMateriasAprobadas(List.of("SIS-111", "SIS-112"));
        when(estudianteRepository.findById(1L)).thenReturn(Optional.of(estudiante));
        when(materiaService.obtenerMaterias(null, "Medicina", null)).thenReturn(List.of());

        EstudianteMateriasAprobadasResponse resultado =
                estudianteService.obtenerMateriasAprobadas(1L, "Medicina");

        assertEquals("Medicina", resultado.carrera());
        assertEquals(List.of("SIS-111", "SIS-112"), resultado.materiasAprobadas());
        verify(materiaService).obtenerMaterias(null, "Medicina", null);
        mostrarResultado("Obtener materias aprobadas filtrando por carrera");
    }

    @Test
    void deberiaEliminarMateriaAprobada() {
        Estudiante estudiante = new Estudiante(
                "Ana Pérez", "ClaveSegura1!", "71234567", "ana@ucb.edu.bo", "Ingeniería de Sistemas"
        );
        estudiante.agregarMateriasAprobadas(List.of("SIS-111", "SIS-112"));
        when(estudianteRepository.findById(1L)).thenReturn(Optional.of(estudiante));
        when(materiaService.obtenerMaterias(null, "Ingeniería de Sistemas", null)).thenReturn(List.of());

        EstudianteMateriasAprobadasResponse resultado = estudianteService.eliminarMateriaAprobada(
                1L, "SIS-111"
        );

        assertEquals(List.of("SIS-112"), resultado.materiasAprobadas());
        verify(estudianteRepository).eliminarMateriaAprobada(1L, "SIS-111");
        mostrarResultado("Eliminar materia aprobada");
    }

    @Test
    @Order(3)
    void deberiaIniciarSesionConCredencialesValidas() {
        Estudiante estudiante = new Estudiante(
                "Ana Pérez",
                passwordEncoder.encode("ClaveSegura1!"),
                "71234567",
                "ana@ucb.edu.bo",
                "Ingeniería de Sistemas"
        );
        EstudianteLoginRequest request = new EstudianteLoginRequest(
                "  ana@ucb.edu.bo  ",
                "  ClaveSegura1!  "
        );
        when(estudianteRepository.findByCorreoElectronicoIgnoreCase("ana@ucb.edu.bo")).thenReturn(Optional.of(estudiante));

        EstudianteLoginResponse resultado = estudianteService.iniciarSesion(request);

        assertEquals("Ana Pérez", resultado.nombre());
        assertEquals("ana@ucb.edu.bo", resultado.correoElectronico());
        assertEquals("Ingeniería de Sistemas", resultado.carrera());
        assertEquals("Bearer", resultado.tokenType());
        assertEquals(3600, resultado.expiresIn());
        org.junit.jupiter.api.Assertions.assertFalse(resultado.accessToken().isBlank());
        org.junit.jupiter.api.Assertions.assertTrue(passwordEncoder.matches(
                "ClaveSegura1!", estudiante.getContrasena()
        ));
        verify(estudianteRepository, never()).save(estudiante);
        mostrarResultado("Iniciar sesión con correo y contraseña válidos");
    }

    @Test
    @Order(4)
    void deberiaRechazarInicioSesionCuandoElCorreoNoExiste() {
        EstudianteLoginRequest request = new EstudianteLoginRequest(
                "noexiste@ucb.edu.bo",
                "ClaveSegura1!"
        );
        when(estudianteRepository.findByCorreoElectronicoIgnoreCase("noexiste@ucb.edu.bo")).thenReturn(Optional.empty());

        CredencialesInvalidasException excepcion = assertThrows(
                CredencialesInvalidasException.class,
                () -> estudianteService.iniciarSesion(request)
        );

        assertEquals("Correo electrónico o contraseña incorrectos", excepcion.getMessage());
        mostrarResultado("Rechazar inicio de sesión cuando el correo no existe");
    }

    @Test
    @Order(5)
    void deberiaRechazarInicioSesionCuandoLaContrasenaEsIncorrecta() {
        Estudiante estudiante = new Estudiante(
                "Ana Pérez",
                passwordEncoder.encode("ClaveSegura1!"),
                "71234567",
                "ana@ucb.edu.bo",
                "Ingeniería de Sistemas"
        );
        EstudianteLoginRequest request = new EstudianteLoginRequest(
                "ana@ucb.edu.bo",
                "OtraClave123!"
        );
        when(estudianteRepository.findByCorreoElectronicoIgnoreCase("ana@ucb.edu.bo")).thenReturn(Optional.of(estudiante));

        CredencialesInvalidasException excepcion = assertThrows(
                CredencialesInvalidasException.class,
                () -> estudianteService.iniciarSesion(request)
        );

        assertEquals("Correo electrónico o contraseña incorrectos", excepcion.getMessage());
        mostrarResultado("Rechazar inicio de sesión cuando la contraseña es incorrecta");
    }

    @Test
    void deberiaRechazarInicioSesionConContrasenaAlmacenadaEnTextoPlano() {
        Estudiante estudiante = new Estudiante(
                "Ana Pérez", "ClaveSegura1!", "71234567", "ana@ucb.edu.bo", "Ingeniería"
        );
        when(estudianteRepository.findByCorreoElectronicoIgnoreCase("ana@ucb.edu.bo"))
                .thenReturn(Optional.of(estudiante));

        assertThrows(CredencialesInvalidasException.class, () -> estudianteService.iniciarSesion(
                new EstudianteLoginRequest("ana@ucb.edu.bo", "ClaveSegura1!")));
        verify(estudianteRepository, never()).save(any(Estudiante.class));
    }

    @Test
    void deberiaRechazarHashCorruptoComoCredencialesInvalidas() {
        Estudiante estudiante = new Estudiante(
                "Ana Pérez", "$2a$10$valor-corrupto", "71234567", "ana@ucb.edu.bo", "Ingeniería"
        );
        when(estudianteRepository.findByCorreoElectronicoIgnoreCase("ana@ucb.edu.bo"))
                .thenReturn(Optional.of(estudiante));

        assertThrows(CredencialesInvalidasException.class, () -> estudianteService.iniciarSesion(
                new EstudianteLoginRequest("ana@ucb.edu.bo", "ClaveSegura1!")));
        verify(estudianteRepository, never()).save(any(Estudiante.class));
    }

    @Test
    void deberiaLimitarLosIntentosFallidosRepetidos() {
        EstudianteLoginRequest request = new EstudianteLoginRequest("bloqueado@ucb.edu.bo", "incorrecta");
        when(estudianteRepository.findByCorreoElectronicoIgnoreCase("bloqueado@ucb.edu.bo"))
                .thenReturn(Optional.empty());

        for (int i = 0; i < 5; i++) {
            assertThrows(IllegalArgumentException.class, () -> estudianteService.iniciarSesion(request));
        }
        assertInstanceOf(TooManyLoginAttemptsException.class,
                assertThrows(RuntimeException.class, () -> estudianteService.iniciarSesion(request)));
        verify(estudianteRepository, org.mockito.Mockito.times(5))
                .findByCorreoElectronicoIgnoreCase("bloqueado@ucb.edu.bo");
    }

   @Test
        void deberiaSolicitarRecuperacionYEnviarCorreo() {

        Estudiante estudiante = new Estudiante(
                "Ana Pérez",
                passwordEncoder.encode("ClaveAnterior1!"),
                "71234567",
                "ana@ucb.edu.bo",
                "Ingeniería"
        );

        SolicitarRecuperacionRequest request =
                new SolicitarRecuperacionRequest("ana@ucb.edu.bo");

        when(estudianteRepository.findByCorreoElectronicoForUpdate("ana@ucb.edu.bo"))
                .thenReturn(Optional.of(estudiante));

        when(passwordRecoveryTokenService.generarToken(any(), any()))
                .thenReturn("token-de-prueba");

        estudianteService.solicitarRecuperacion(request);

        verify(estudianteRepository).saveAndFlush(estudiante);

        verify(emailService).enviarCorreoRecuperacion(
                "ana@ucb.edu.bo",
                "token-de-prueba"
        );
        }
        @Test
        void deberiaIgnorarSolicitudCuandoElCorreoNoExiste() {

        SolicitarRecuperacionRequest request =
                new SolicitarRecuperacionRequest("noexiste@ucb.edu.bo");

        when(estudianteRepository.findByCorreoElectronicoForUpdate("noexiste@ucb.edu.bo"))
                .thenReturn(Optional.empty());

        estudianteService.solicitarRecuperacion(request);

        verify(emailService, never()).enviarCorreoRecuperacion(anyString(), anyString());

        verify(estudianteRepository, never()).saveAndFlush(any(Estudiante.class));
        }
        @Test
        void deberiaConfirmarRecuperacionGuardandoNuevoHash() {

        Estudiante estudiante = new Estudiante(
                "Ana Pérez",
                passwordEncoder.encode("ClaveAnterior1!"),
                "71234567",
                "ana@ucb.edu.bo",
                "Ingeniería"
        );

        ConfirmarRecuperacionRequest request =
                new ConfirmarRecuperacionRequest(
                        "token-valido",
                        "NuevaClave1!",
                        "NuevaClave1!"
                );

        when(passwordRecoveryTokenService.validarToken("token-valido"))
                .thenReturn(Optional.of(
                        new PasswordRecoveryTokenService.RecoveryTokenData(1L, 0L)
                ));

        when(estudianteRepository.findByIdForUpdate(1L))
                .thenReturn(Optional.of(estudiante));

        when(estudianteRepository.save(estudiante))
                .thenReturn(estudiante);

        estudianteService.confirmarRecuperacion(request);

        org.junit.jupiter.api.Assertions.assertTrue(
                passwordEncoder.matches("NuevaClave1!", estudiante.getContrasena())
        );

        org.junit.jupiter.api.Assertions.assertFalse(
                passwordEncoder.matches("ClaveAnterior1!", estudiante.getContrasena())
        );

        verify(estudianteRepository).save(estudiante);
        }
        @Test
        void deberiaRechazarRecuperacionCuandoElTokenEsInvalido() {

        ConfirmarRecuperacionRequest request =
                new ConfirmarRecuperacionRequest(
                        "token-invalido",
                        "NuevaClave1!",
                        "NuevaClave1!"
                );

        when(passwordRecoveryTokenService.validarToken("token-invalido"))
                .thenReturn(Optional.empty());

        BadRequestException excepcion = assertThrows(
                BadRequestException.class,
                () -> estudianteService.confirmarRecuperacion(request)
        );

        assertEquals(
                "El enlace de recuperación es inválido o ha expirado",
                excepcion.getMessage()
        );

        verify(estudianteRepository, never()).findByIdForUpdate(anyLong());
        verify(estudianteRepository, never()).save(any(Estudiante.class));
        }
        @Test
        void deberiaRechazarRecuperacionCuandoLasContrasenasNoCoinciden() {

        ConfirmarRecuperacionRequest request =
                new ConfirmarRecuperacionRequest(
                        "token-valido",
                        "NuevaClave1!",
                        "OtraClave1!"
                );

        BadRequestException excepcion = assertThrows(
                BadRequestException.class,
                () -> estudianteService.confirmarRecuperacion(request)
        );

        assertEquals("Las contraseñas no coinciden", excepcion.getMessage());

        verify(passwordRecoveryTokenService, never()).validarToken(anyString());

        verify(estudianteRepository, never()).save(any(Estudiante.class));
        }
}
