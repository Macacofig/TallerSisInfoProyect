package com.unihub.backend.service;

import com.unihub.backend.entity.Estudiante;
import com.unihub.backend.entity.Materia;
import com.unihub.backend.mapper.MateriaMapper;
import com.unihub.backend.repository.EstudianteRepository;
import com.unihub.backend.repository.MateriaRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;

class MateriaCursableServiceTest {

    @Mock
    private MateriaRepository materiaRepository;

    @Mock
    private EstudianteRepository estudianteRepository;

    private MateriaCursableService service;

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);
        service = new MateriaCursableService(
                materiaRepository,
                estudianteRepository,
                new MateriaMapper()
        );
    }

    private Materia materia(
            String codigo,
            List<String> prerequisitos,
            String... carrerasTotales
    ) {
        Materia materia = new Materia(codigo, codigo, "carrera", 1);
        materia.setPrerequisitos(prerequisitos);
        materia.setCarreraTotal(List.of(carrerasTotales));
        return materia;
    }

    private Estudiante estudiante(String... aprobadas) {
        Estudiante estudiante = new Estudiante(
                "Ana", "clave", "1234567", "ana@example.com", "Sistemas");
        estudiante.agregarMateriasAprobadas(List.of(aprobadas));
        return estudiante;
    }

    private void configurarMaterias(Materia... materias) {
        when(materiaRepository.findAll()).thenReturn(List.of(materias));
    }

    private List<String> codigos(List<Materia> materias) {
        return materias.stream().map(Materia::getCodigo).collect(Collectors.toList());
    }

    @Test
    void filtraPorCarreraTotalIgnorandoMayusculasYTildes() {
        configurarMaterias(
                materia("SIS-101", List.of(), "Ingeniería en Sistemas"),
                materia("IND-101", List.of(), "Ingeniería Industrial"),
                materia("COMUN", List.of(), "Ingeniería Industrial", "Ingeniería en Sistemas")
        );

        assertEquals(
                List.of("SIS-101", "COMUN"),
                codigos(service.filtrarPorCarreraTotal(
                        materiaRepository.findAll(), "ingenieria en sistemas"))
        );
    }

    @Test
    void excluyeMateriasAprobadasComparandoPorSigla() {
        List<Materia> materias = List.of(
                materia("SIS-101", List.of()),
                materia("SIS-102", List.of()),
                materia("MAT-101", List.of())
        );

        assertEquals(
                List.of("SIS-102", "MAT-101"),
                codigos(service.filtrarMateriasNoAprobadas(
                        materias, estudiante(" sis-101 ")))
        );
        assertEquals(
                List.of("SIS-101", "SIS-102"),
                codigos(service.filtrarMateriasNoAprobadas(
                        materias, estudiante("mat-101")))
        );
    }

    @Test
    void aplicaLasReglasDePrerequisitos41Y42() {
        List<Materia> materias = List.of(
                materia("BASE", List.of()),
                materia("NIVEL1", List.of("BASE")),
                materia("NIVEL2", List.of("NIVEL1")),
                materia("DOS", List.of("BASE", "NIVEL1")),
                materia("EXTERNA", List.of("FUERA"))
        );

        assertEquals(
                List.of("BASE", "NIVEL1", "EXTERNA"),
                codigos(service.filtrarMateriasCursables(materias))
        );
    }

    @Test
    void concatenaCarreraAprobadasYPrerequisitos() {
        when(estudianteRepository.findById(7L))
                .thenReturn(Optional.of(estudiante("NIVEL2")));
        configurarMaterias(
                materia("BASE", List.of(), "Sistemas"),
                materia("NIVEL1", List.of("BASE"), "Sistemas"),
                materia("NIVEL2", List.of("NIVEL1"), "Sistemas"),
                materia("OTRA", List.of(), "Industrial")
        );

        List<Materia> cursables = service.obtenerMateriasCursables("Sistemas", 7L);

        assertEquals(List.of("BASE", "NIVEL1"), codigos(cursables));
        assertTrue(cursables.stream().allMatch(materia ->
                materia.getCarreraTotal().contains("Sistemas")));
    }
}
