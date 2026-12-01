package com.unihub.backend.service;

import com.unihub.backend.dto.calificacion.CalificacionDocenteRequest;
import com.unihub.backend.entity.Docente;
import com.unihub.backend.entity.Estudiante;
import com.unihub.backend.entity.Materia;
import com.unihub.backend.exception.CalificacionDocenteDuplicadaException;
import com.unihub.backend.mapper.CalificacionDocenteMapper;
import com.unihub.backend.repository.CalificacionDocenteRepository;
import com.unihub.backend.repository.DocenteMateriaRepository;
import com.unihub.backend.repository.DocenteRepository;
import com.unihub.backend.repository.MateriaRepository;
import com.unihub.backend.repository.EstudianteRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.same;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CalificacionDocenteServiceTest {

    @Mock private CalificacionDocenteRepository calificacionRepository;
    @Mock private DocenteRepository docenteRepository;
    @Mock private DocenteMateriaRepository docenteMateriaRepository;
    @Mock private MateriaRepository materiaRepository;
    @Mock private EstudianteRepository estudianteRepository;
    @Mock private ActividadEstudianteService actividadEstudianteService;

    private CalificacionDocenteService calificacionService;

    @BeforeEach
    void setUp() {
        calificacionService = new CalificacionDocenteService(calificacionRepository, docenteRepository,
            new CalificacionDocenteMapper(), docenteMateriaRepository, materiaRepository, estudianteRepository,
            actividadEstudianteService);
    }

    @Test
    @DisplayName("Crear una calificacion unica por estudiante, docente y materia")
    void deberiaCrearUnaCalificacionUnicaPorEstudianteDocenteYMateria() {
        Materia materia = mock(Materia.class);
        when(materia.getId()).thenReturn(10L);
        Docente docente = new Docente("Ana Docente");
        CalificacionDocenteRequest request = new CalificacionDocenteRequest(1L, 10L, 25L, 8, 7, 9, "2026-I");
        when(docenteRepository.findById(1L)).thenReturn(Optional.of(docente));
        when(materiaRepository.findById(10L)).thenReturn(Optional.of(materia));
        when(docenteMateriaRepository.existsByDocenteIdAndMateriaId(1L, 10L)).thenReturn(true);
        when(estudianteRepository.findById(25L)).thenReturn(Optional.of(new Estudiante("Estudiante", "pass", "123", "e@example.com", "Sistemas")));
        when(calificacionRepository.findFirstByEstudiante_IdAndDocenteIdAndMateriaId(25L, 1L, 10L))
                .thenReturn(Optional.empty());
        when(calificacionRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        assertEquals(10L, calificacionService.crear(request).idMateria());
        verify(actividadEstudianteService).registrarCalificacionDocente(
                any(Estudiante.class), same(docente), same(materia));
        mostrarResultado("Crear una calificacion unica por estudiante, docente y materia");
    }

    @Test
    @DisplayName("Rechazar una calificacion cuando el docente no imparte la materia")
    void deberiaRechazarDocenteQueNoImparteLaMateria() {
        CalificacionDocenteRequest request = new CalificacionDocenteRequest(1L, 10L, 25L, 8, 7, 9, "2026-I");
        when(docenteRepository.findById(1L)).thenReturn(Optional.of(new Docente("Ana Docente")));
        when(materiaRepository.findById(10L)).thenReturn(Optional.of(new Materia()));
        when(docenteMateriaRepository.existsByDocenteIdAndMateriaId(1L, 10L)).thenReturn(false);

        assertThrows(IllegalArgumentException.class, () -> calificacionService.crear(request));
        mostrarResultado("Rechazar una calificacion cuando el docente no imparte la materia");
    }

    @Test
    @DisplayName("Rechazar una calificacion duplicada con la excepcion manejada como WARN")
    void deberiaLanzarExcepcionDeCalificacionDuplicada() {
        CalificacionDocenteRequest request = new CalificacionDocenteRequest(1L, 10L, 25L, 8, 7, 9, "2026-I");
        when(docenteRepository.findById(1L)).thenReturn(Optional.of(new Docente("Ana Docente")));
        when(materiaRepository.findById(10L)).thenReturn(Optional.of(new Materia()));
        when(docenteMateriaRepository.existsByDocenteIdAndMateriaId(1L, 10L)).thenReturn(true);
        when(estudianteRepository.findById(25L)).thenReturn(Optional.of(
                new Estudiante("Estudiante", "pass", "123", "e@example.com", "Sistemas")));
        when(calificacionRepository.findFirstByEstudiante_IdAndDocenteIdAndMateriaId(25L, 1L, 10L))
                .thenReturn(Optional.of(mock(com.unihub.backend.entity.CalificacionDocente.class)));

        assertThrows(CalificacionDocenteDuplicadaException.class, () -> calificacionService.crear(request));
        mostrarResultado("Rechazar la calificacion duplicada con la excepcion manejada como WARN");
    }

    private void mostrarResultado(String mensaje) {
        System.out.println("[TEST CALIFICACION DOCENTE] " + mensaje + " - OK");
    }
}
