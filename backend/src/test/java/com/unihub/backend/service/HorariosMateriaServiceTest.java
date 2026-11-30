package com.unihub.backend.service;

import com.unihub.backend.dto.horario.HorarioMateriaRequest;
import com.unihub.backend.dto.horario.HorarioMateriaBloqueCargaRequest;
import com.unihub.backend.dto.horario.HorariosMateriaCargaRequest;
import com.unihub.backend.dto.horario.HorariosMateriaResponse;
import com.unihub.backend.entity.HorarioMateriaBloque;
import com.unihub.backend.entity.HorariosMateria;
import com.unihub.backend.entity.Materia;
import com.unihub.backend.mapper.horario.HorariosMateriaMapper;
import com.unihub.backend.repository.HorariosMateriaRepository;
import com.unihub.backend.repository.MateriaRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class HorariosMateriaServiceTest {

    @Mock
    private HorariosMateriaRepository horariosMateriaRepository;

    @Mock
    private MateriaRepository materiaRepository;

    @Mock
    private MateriaCursableService materiaCursableService;

    private HorariosMateriaService service;

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);
        service = new HorariosMateriaService(
                horariosMateriaRepository,
                materiaRepository,
                materiaCursableService,
                new HorariosMateriaMapper()
        );
    }

    private Materia materia(Long id, String codigo) {
        Materia materia = new Materia(codigo, codigo, "Sistemas", 1);
        ReflectionTestUtils.setField(materia, "id", id);
        return materia;
    }

    private HorariosMateriaCargaRequest cargaRequest(Long idMateria) {
        return new HorariosMateriaCargaRequest(
                idMateria,
                "INF-101",
                1,
                "Bases de Datos",
                List.of(new HorarioMateriaBloqueCargaRequest("Ana Torres", 1, "08:00 - 10:00"))
        );
    }

    @Test
    void guardaElHorarioCrudoResolviendoLaMateriaPorSigla() {
        when(materiaRepository.findAll()).thenReturn(List.of(materia(11L, "INF-101")));
        when(horariosMateriaRepository.save(any(HorariosMateria.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        HorariosMateriaResponse respuesta = service.guardar(cargaRequest(null));

        ArgumentCaptor<HorariosMateria> captor =
                ArgumentCaptor.forClass(HorariosMateria.class);
        verify(horariosMateriaRepository).save(captor.capture());
        assertEquals(11L, captor.getValue().getIdMateria());
        assertEquals("INF-101", captor.getValue().getSigla());
        assertEquals(11L, respuesta.idMateria());
        assertEquals("Ana Torres", respuesta.horarios().getFirst().nombreDocente());
    }

    @Test
    void devuelveSoloLosHorariosDeLasMateriasCursables() {
        when(materiaCursableService.obtenerMateriasCursables("Sistemas", 7L))
                .thenReturn(List.of(materia(11L, "INF-101"), materia(22L, "INF-202")));
        when(horariosMateriaRepository.findAllByIdMateriaIn(Set.of(11L, 22L)))
                .thenReturn(List.of(
                        new HorariosMateria(11L, "INF-101", 2, "Bases de Datos",
                                List.of(new HorarioMateriaBloque("Pedro Salas", 2, "14:00 - 16:00"))),
                        new HorariosMateria(22L, "INF-202", 1, "Estructuras de Datos",
                                List.of(new HorarioMateriaBloque("Luis Vega", 3, "09:30 - 10:45"))),
                        new HorariosMateria(11L, "INF-101", 1, "Bases de Datos",
                                List.of(new HorarioMateriaBloque("Ana Torres", 1, "08:00 - 10:00")))
                ));

        List<HorarioMateriaRequest> crudos =
                service.obtenerHorariosCrudos("Sistemas", 7L);

        assertEquals(3, crudos.size());
        assertEquals("INF-101", crudos.getFirst().siglaMateria1());
        assertEquals(1, crudos.getFirst().paralelo1());
        assertEquals("Ana Torres", crudos.getFirst().horarios().getFirst().docenteNombre1());
        assertEquals(2, crudos.get(1).paralelo1());
        assertEquals("INF-202", crudos.get(2).siglaMateria1());
        assertTrue(crudos.stream().allMatch(crudo -> !crudo.horarios().isEmpty()));
    }

    @Test
    void noConsultaHorariosCuandoNoHayMateriasCursables() {
        when(materiaCursableService.obtenerMateriasCursables("Sistemas", 7L))
                .thenReturn(List.of());

        assertTrue(service.obtenerHorariosCrudos("Sistemas", 7L).isEmpty());
        verify(horariosMateriaRepository, never())
                .findAllByIdMateriaIn(any());
    }
}
