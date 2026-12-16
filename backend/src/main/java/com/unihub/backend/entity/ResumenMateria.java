
package com.unihub.backend.entity;

import jakarta.persistence.*;

@Entity
@Table(
    name = "resumen_materias",
    uniqueConstraints = {
        @UniqueConstraint(columnNames = "materia_id")
    }
)
public class ResumenMateria {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "materia_id", nullable = false)
    private Materia materia;

    @Column(columnDefinition = "TEXT")
    private String resumen;

    @Column(
        name = "estado_nueva_actualizacion_calificacion",
        nullable = false
    )
    private Boolean estadoNuevaActualizacionCalificacion = true;

    protected ResumenMateria() {
    }

    public ResumenMateria(Materia materia) {
        this.materia = materia;
        this.estadoNuevaActualizacionCalificacion = true;
    }

    public Long getId() {
        return id;
    }

    public Materia getMateria() {
        return materia;
    }

    public String getResumen() {
        return resumen;
    }

    public Boolean getEstadoNuevaActualizacionCalificacion() {
        return estadoNuevaActualizacionCalificacion;
    }

    public void actualizarResumen(String resumen) {
        this.resumen = resumen;
        this.estadoNuevaActualizacionCalificacion = false;
    }

    public void marcarPendiente() {
        this.estadoNuevaActualizacionCalificacion = true;
    }

    public void marcarProcesadoSinCambios() {
        this.estadoNuevaActualizacionCalificacion = false;
    }
}
