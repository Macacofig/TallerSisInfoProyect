
package com.unihub.backend.repository;

import com.unihub.backend.entity.ResumenMateria;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface ResumenMateriaRepository
        extends JpaRepository<ResumenMateria, Long> {

    @Query("""
        SELECT r
        FROM ResumenMateria r
        JOIN FETCH r.materia
        WHERE r.estadoNuevaActualizacionCalificacion = true
    """)
    List<ResumenMateria> findByEstadoNuevaActualizacionCalificacionTrue();
    List<ResumenMateria> findAllByOrderByMateria_IdAsc();
    Optional<ResumenMateria> findByMateria_Id(Long materiaId);
}
