
package com.unihub.backend.service;

import com.unihub.backend.dto.resumen.ResumenMateriasResponse;
import com.unihub.backend.entity.Materia;
import com.unihub.backend.entity.ResumenMateria;
import com.unihub.backend.repository.CalificacionMateriaRepository;
import com.unihub.backend.repository.ResumenMateriaRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.*;

class ResumenServiceTests {

    @Mock
    private ResumenMateriaRepository resumenRepository;

    @Mock
    private CalificacionMateriaRepository calificacionRepository;

    @Mock
    private GeminiService geminiService;

    private ResumenMateriaService resumenService;

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);

        resumenService = new ResumenMateriaService(
            resumenRepository,
            calificacionRepository,
            geminiService
        );
    }

    @Test
    void deberiaObtenerTodosLosResumenes() {

        Materia materia1 = crearMateria(
            1L,
            "INF101",
            "Programacion I"
        );

        Materia materia2 = crearMateria(
            3L,
            "MAT101",
            "Matematicas"
        );

        ResumenMateria resumen1 = new ResumenMateria(materia1);
        resumen1.actualizarResumen(
            "Resumen de Programacion I"
        );

        ResumenMateria resumen2 = new ResumenMateria(materia2);
        resumen2.actualizarResumen(
            "Resumen de Matematicas"
        );
        resumen2.marcarPendiente();

        when(resumenRepository.findAllByOrderByMateria_IdAsc())
            .thenReturn(List.of(resumen1, resumen2));

        List<ResumenMateriasResponse> resultado =
            resumenService.obtenerTodosLosResumenes();

        assertEquals(2, resultado.size());

        assertEquals(1L, resultado.get(0).materiaId());
        assertEquals(
            "Resumen de Programacion I",
            resultado.get(0).resumen()
        );
        assertEquals(false, resultado.get(0).estadoNuevaActualizacionCalificacion());

        assertEquals(3L, resultado.get(1).materiaId());
        assertEquals(
            "Resumen de Matematicas",
            resultado.get(1).resumen()
        );
        assertEquals(true, resultado.get(1).estadoNuevaActualizacionCalificacion());

        verify(resumenRepository)
            .findAllByOrderByMateria_IdAsc();

        verifyNoInteractions(
            calificacionRepository,
            geminiService
        );
    }

    @Test
    void deberiaRetornarListaVaciaCuandoNoExistenResumenes() {

        when(resumenRepository.findAllByOrderByMateria_IdAsc())
            .thenReturn(List.of());

        List<ResumenMateriasResponse> resultado =
            resumenService.obtenerTodosLosResumenes();

        assertTrue(resultado.isEmpty());

        verify(resumenRepository)
            .findAllByOrderByMateria_IdAsc();

        verifyNoInteractions(
            calificacionRepository,
            geminiService
        );
    }

    @Test
    void deberiaIncluirResumenVacioCuandoElRegistroNoTieneResumen() {

        Materia materia = crearMateria(
            5L,
            "INF205",
            "Base de Datos"
        );

        ResumenMateria resumen = new ResumenMateria(materia);

        when(resumenRepository.findAllByOrderByMateria_IdAsc())
            .thenReturn(List.of(resumen));

        List<ResumenMateriasResponse> resultado =
            resumenService.obtenerTodosLosResumenes();

        assertEquals(1, resultado.size());
        assertEquals(5L, resultado.get(0).materiaId());
        assertEquals(null, resultado.get(0).resumen());
        assertEquals(true, resultado.get(0).estadoNuevaActualizacionCalificacion());

        verify(resumenRepository)
            .findAllByOrderByMateria_IdAsc();

        verifyNoInteractions(
            calificacionRepository,
            geminiService
        );
    }

    private Materia crearMateria(
        Long id,
        String codigo,
        String nombre
    ) {
        Materia materia = new Materia(
            codigo,
            nombre,
            "Ingenieria de Sistemas",
            1
        );

        ReflectionTestUtils.setField(materia, "id", id);

        return materia;
    }
}
