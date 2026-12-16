package com.unihub.backend.service;

import com.unihub.backend.dto.calificacion.CalificacionMateriaRequest;
import com.unihub.backend.dto.calificacion.CalificacionMateriaPromedioMateriaResponse;
import com.unihub.backend.dto.calificacion.CalificacionMateriaPromedioResponse;
import com.unihub.backend.dto.calificacion.CalificacionMateriaResponse;

import com.unihub.backend.entity.CalificacionMateria;
import com.unihub.backend.entity.Materia;
import com.unihub.backend.entity.Estudiante;
import com.unihub.backend.mapper.CalificacionMateriaMapper;
import com.unihub.backend.repository.CalificacionMateriaRepository;
import com.unihub.backend.repository.MateriaRepository;
import com.unihub.backend.repository.EstudianteRepository;
import com.unihub.backend.repository.ResumenMateriaRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class CalificacionMateriaServiceTest {

    @Mock
    private CalificacionMateriaRepository calificacionRepository;

    @Mock
    private MateriaRepository materiaRepository;

        @Mock
        private EstudianteRepository estudianteRepository;

        @Mock
        private ResumenMateriaRepository resumenMateriaRepository;

    @Mock
    private ActividadEstudianteService actividadEstudianteService;

    private CalificacionMateriaService calificacionService;

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);
        calificacionService = new CalificacionMateriaService(
                calificacionRepository,
                materiaRepository,
                new CalificacionMateriaMapper(),
                estudianteRepository,
                actividadEstudianteService,
                resumenMateriaRepository
        );
    }

    @Test
    void deberiaCrearCalificacionConEstudianteOpcional() {
        Materia materia = new Materia(
                "INF101",
                "Programacion I",
                "Ingenieria de Sistemas",
                1
        );
        CalificacionMateriaRequest request = new CalificacionMateriaRequest(
                1L,
                null,
                8,
                6,
                5,
                List.of("Matematicas", "Logica"),
                "Practico",
                "I-Año"
        );

        when(materiaRepository.findById(1L)).thenReturn(Optional.of(materia));
        when(calificacionRepository.save(any(CalificacionMateria.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        CalificacionMateriaResponse resultado = calificacionService.crear(request);

        assertNull(resultado.idEstudiante());
        assertEquals("Matematicas,Logica", resultado.prerequisitosText());
        assertEquals("Practico", resultado.predominio());
        assertEquals("I-Año", resultado.gestion());
        verify(materiaRepository).findById(1L);
        verify(calificacionRepository).save(any(CalificacionMateria.class));
        mostrarResultado("Crear calificación de una materia con estudiante opcional");
    }

    @Test
    void deberiaRegistrarActividadAlCalificarMateriaConEstudiante() {
        Materia materia = new Materia("INF101", "Programacion I", "Ingenieria de Sistemas", 1);
        Estudiante estudiante = new Estudiante(
                "Estudiante", "pass", "71234567", "estudiante@ucb.edu.bo", "Ingenieria");
        CalificacionMateriaRequest request = new CalificacionMateriaRequest(
                1L, 25L, 8, 6, 5, List.of("Matematicas"), "Practico", "I-Año");
        when(materiaRepository.findById(1L)).thenReturn(Optional.of(materia));
        when(estudianteRepository.findById(25L)).thenReturn(Optional.of(estudiante));
        when(calificacionRepository.save(any(CalificacionMateria.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        calificacionService.crear(request);

        verify(actividadEstudianteService).registrarCalificacionMateria(estudiante, materia);
        mostrarResultado("Registrar actividad al calificar una materia con estudiante");
    }

    @Test
    void deberiaRechazarMateriaInexistente() {
        CalificacionMateriaRequest request = new CalificacionMateriaRequest(
                99L,
                null,
                8,
                6,
                5,
                List.of("Matematicas"),
                "Teorico",
                "II-Año"
        );
        when(materiaRepository.findById(99L)).thenReturn(Optional.empty());

        org.junit.jupiter.api.Assertions.assertThrows(
                IllegalArgumentException.class,
                () -> calificacionService.crear(request)
        );

        mostrarResultado("Rechazar calificación cuando la materia no existe");
    }

    @Test
    void deberiaCalcularPromediosDeTodasLasCalificacionesDeUnaMateria() {
        Materia materia = crearMateria();
        when(calificacionRepository.findByMateriaId(1L)).thenReturn(List.of(
                crearCalificacion(materia, 10L, 8, 6, 4, "I-Año"),
                crearCalificacion(materia, 11L, 6, 8, 8, "II-Año")
        ));

        CalificacionMateriaPromedioResponse resultado = calificacionService
                .obtenerPromediosPorMateria(1L)
                .orElseThrow();

        assertEquals(7.0, resultado.dificultadPromedio());
        assertEquals(7.0, resultado.cargaPromedio());
        assertEquals(6.0, resultado.conocimientoPrevioPromedio());
        mostrarResultado("Calcular los promedios de todas las calificaciones de una materia");
    }

        @Test
        void deberiaObtenerPromediosAgrupadosPorMateriaConPredominioMasFrecuente() {
                Materia primeraMateria = mock(Materia.class);
                Materia segundaMateria = mock(Materia.class);
                when(primeraMateria.getId()).thenReturn(1L);
                when(segundaMateria.getId()).thenReturn(2L);
                when(calificacionRepository.findAll()).thenReturn(List.of(
                        crearCalificacion(primeraMateria, 10L, 8, 6, 4, "I-Año", "Teorico"),
                        crearCalificacion(segundaMateria, 20L, 5, 9, 7, "I-Año", "Practico"),
                        crearCalificacion(primeraMateria, 11L, 6, 8, 8, "II-Año", "Practico"),
                        crearCalificacion(primeraMateria, 12L, 10, 4, 6, "II-Año", "Teorico"),
                        crearCalificacion(segundaMateria, 21L, 7, 5, 9, "II-Año", "Practico")
                ));

                List<CalificacionMateriaPromedioMateriaResponse> resultados = calificacionService.obtenerPromediosMaterias();

                assertEquals(2, resultados.size(), "Debe devolver un resumen por cada materia calificada");
                assertEquals(1L, resultados.get(0).idMateria(), "El primer resumen debe identificar la primera materia");
                assertEquals(8.0, resultados.get(0).dificultadPromedio(), "La dificultad debe promediar solo la primera materia");
                assertEquals(6.0, resultados.get(0).cargaPromedio(), "La carga debe promediar solo la primera materia");
                assertEquals(6.0, resultados.get(0).conocimientoPrevioPromedio(), "El conocimiento previo debe promediar solo la primera materia");
                assertEquals("Teorico", resultados.get(0).predominio(), "Debe elegir el predominio más frecuente de la primera materia");
                assertEquals(2L, resultados.get(1).idMateria(), "El segundo resumen debe identificar la segunda materia");
                assertEquals(6.0, resultados.get(1).dificultadPromedio(), "La dificultad debe promediar solo la segunda materia");
                assertEquals(7.0, resultados.get(1).cargaPromedio(), "La carga debe promediar solo la segunda materia");
                assertEquals(8.0, resultados.get(1).conocimientoPrevioPromedio(), "El conocimiento previo debe promediar solo la segunda materia");
                assertEquals("Practico", resultados.get(1).predominio(), "Debe elegir el predominio más frecuente de la segunda materia");
                verify(calificacionRepository).findAll();
                mostrarResultado("Obtener promedios por materia y su predominio más frecuente");
        }

        @Test
        void deberiaDevolverListaVaciaCuandoNoHayCalificacionesDeMaterias() {
                when(calificacionRepository.findAll()).thenReturn(List.of());

                List<CalificacionMateriaPromedioMateriaResponse> resultados = calificacionService.obtenerPromediosMaterias();

                assertTrue(resultados.isEmpty(), "Debe devolver una lista vacía cuando no existen calificaciones");
                verify(calificacionRepository).findAll();
                mostrarResultado("Devolver lista vacía cuando no hay calificaciones de materias");
        }

    @Test
    void deberiaObtenerUnaCalificacionPorEstudiante() {
        Materia materia = crearMateria();
        CalificacionMateria calificacion = crearCalificacion(materia, 25L, 8, 6, 5, "I-Año");
        when(calificacionRepository.findFirstByEstudiante_IdAndMateriaId(25L, 1L))
                .thenReturn(Optional.of(calificacion));

        CalificacionMateriaResponse resultado = calificacionService
                .obtenerPorEstudiante(25L, 1L)
                .orElseThrow();

        assertEquals(25L, resultado.idEstudiante());
        assertEquals(8, resultado.dificultad());
        mostrarResultado("Obtener una calificación perteneciente a un estudiante");
    }

        @Test
        void deberiaDevolverVacioCuandoElEstudianteNoTieneCalificacionEnLaMateria() {
                when(calificacionRepository.findFirstByEstudiante_IdAndMateriaId(25L, 2L))
                                .thenReturn(Optional.empty());

                assertTrue(calificacionService.obtenerPorEstudiante(25L, 2L).isEmpty());
                mostrarResultado("Devolver NULL cuando el estudiante no tiene calificación para la materia solicitada");
        }

    @Test
    void deberiaActualizarLaCalificacionDeUnEstudiante() {
        Materia materia = crearMateria();
        CalificacionMateria calificacion = crearCalificacion(materia, 25L, 8, 6, 5, "I-Año");
        CalificacionMateriaRequest request = new CalificacionMateriaRequest(
                1L, 25L, 10, 7, 9, List.of("Algebra", "Logica"), "Teorico", "II-Año"
        );
        when(calificacionRepository.findFirstByEstudiante_IdAndMateriaId(25L, 1L))
                .thenReturn(Optional.of(calificacion));
        when(calificacionRepository.save(calificacion)).thenReturn(calificacion);

        CalificacionMateriaResponse resultado = calificacionService.actualizar(25L, 1L, request).orElseThrow();

        assertEquals(10, resultado.dificultad());
        assertEquals(7, resultado.carga());
        assertEquals(9, resultado.conocimientoPrevio());
        assertEquals("Algebra,Logica", resultado.prerequisitosText());
        assertEquals("Teorico", resultado.predominio());
        assertEquals("II-Año", resultado.gestion());
        verify(calificacionRepository).save(calificacion);
        mostrarResultado("Actualizar la calificación de un estudiante");
    }

    @Test
    void deberiaEliminarLaCalificacionDeUnEstudiante() {
        Materia materia = crearMateria();
        CalificacionMateria calificacion = crearCalificacion(materia, 25L, 8, 6, 5, "I-Año");
        when(calificacionRepository.findFirstByEstudiante_IdAndMateriaId(25L, 1L))
                .thenReturn(Optional.of(calificacion));

        assertTrue(calificacionService.eliminar(25L, 1L));

        verify(calificacionRepository).delete(calificacion);
        mostrarResultado("Eliminar la calificación de un estudiante");
    }

    @Test
    void deberiaCalcularPromediosDeUnaGestionEspecifica() {
        Materia materia = crearMateria();
        when(calificacionRepository.findByGestion("I-Año")).thenReturn(List.of(
                crearCalificacion(materia, 10L, 8, 6, 4, "I-Año"),
                crearCalificacion(materia, 11L, 10, 8, 6, "I-Año")
        ));

        CalificacionMateriaPromedioResponse resultado = calificacionService
                .obtenerPromediosPorGestion("I-Año")
                .orElseThrow();

        assertEquals("I-Año", resultado.gestionDesde());
        assertEquals(9.0, resultado.dificultadPromedio());
        assertEquals(7.0, resultado.cargaPromedio());
        mostrarResultado("Calcular los promedios de una gestión específica");
    }

    @Test
    void deberiaObtenerGestionesSinRepetirlas() {
        Materia materia = crearMateria();
        when(calificacionRepository.findAllByOrderByGestionAsc()).thenReturn(List.of(
                crearCalificacion(materia, 10L, 8, 6, 4, "I-Año"),
                crearCalificacion(materia, 11L, 10, 8, 6, "I-Año"),
                crearCalificacion(materia, 12L, 7, 7, 7, "II-Año")
        ));

        List<String> gestiones = calificacionService.obtenerGestiones();

        assertEquals(List.of("I-Año", "II-Año"), gestiones);
        mostrarResultado("Obtener las gestiones disponibles sin valores repetidos");
    }

    @Test
    void deberiaCalcularPromediosDeUnRangoDeGestiones() {
        Materia materia = crearMateria();
        when(calificacionRepository.findByGestionBetween("I-Año", "II-Año")).thenReturn(List.of(
                crearCalificacion(materia, 10L, 8, 6, 4, "I-Año"),
                crearCalificacion(materia, 11L, 10, 8, 6, "II-Año")
        ));

        CalificacionMateriaPromedioResponse resultado = calificacionService
                .obtenerPromediosPorRango("I-Año", "II-Año")
                .orElseThrow();

        assertEquals("I-Año", resultado.gestionDesde());
        assertEquals("II-Año", resultado.gestionHasta());
        assertEquals(9.0, resultado.dificultadPromedio());
        assertEquals(5.0, resultado.conocimientoPrevioPromedio());
        mostrarResultado("Calcular los promedios dentro de un rango de gestiones");
    }

    private Materia crearMateria() {
        return new Materia("INF101", "Programacion I", "Ingenieria de Sistemas", 1);
    }

    private CalificacionMateria crearCalificacion(
            Materia materia,
            Long idEstudiante,
            int dificultad,
            int carga,
            int conocimientoPrevio,
            String gestion
    ) {
        return crearCalificacion(materia, idEstudiante, dificultad, carga, conocimientoPrevio, gestion, "Practico");
    }

    private CalificacionMateria crearCalificacion(
            Materia materia,
            Long idEstudiante,
            int dificultad,
            int carga,
            int conocimientoPrevio,
            String gestion,
            String predominio
    ) {
        Estudiante estudiante = idEstudiante == null ? null
                : new Estudiante("Estudiante", "pass", "123", "e@example.com", "Sistemas");
        if (estudiante != null) {
            ReflectionTestUtils.setField(estudiante, "id", idEstudiante);
        }

        return new CalificacionMateria(
                materia,
                estudiante,
                dificultad,
                carga,
                conocimientoPrevio,
                "Matematicas",
                predominio,
                gestion
        );
    }

    private void mostrarResultado(String descripcion) {
        System.out.println("-----------------------------");
        System.out.println(descripcion);
        System.out.println("Resultado: OK");
        System.out.println("-----------------------------");
    }
}
