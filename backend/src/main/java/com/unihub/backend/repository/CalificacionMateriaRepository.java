package com.unihub.backend.repository;

import com.unihub.backend.entity.CalificacionMateria;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CalificacionMateriaRepository extends JpaRepository<CalificacionMateria, Long> {

	List<CalificacionMateria> findByMateriaId(Long idMateria);

	Optional<CalificacionMateria> findFirstByEstudiante_IdAndMateriaId(Long idEstudiante, Long idMateria);

	List<CalificacionMateria> findByGestion(String gestion);

	List<CalificacionMateria> findByGestionBetween(String gestionDesde, String gestionHasta);

	List<CalificacionMateria> findAllByOrderByGestionAsc();
    @Query("""
        SELECT cm
        FROM CalificacionMateria cm
        JOIN FETCH cm.materia
        WHERE cm.materia.id IN :materiasIds
        AND cm.prerequisitosText IS NOT NULL
        AND LOWER(TRIM(cm.prerequisitosText)) NOT IN (
            '',
            'ninguno',
            'ninguna',
            'nada',
            'n/a',
            'vacio',
            'vacío'
        )
    """)
    List<CalificacionMateria> findTextosValidosPorMaterias(
            @Param("materiasIds") List<Long> materiasIds
    );
}