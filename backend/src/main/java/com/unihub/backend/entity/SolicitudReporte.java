package com.unihub.backend.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "solicitud_reportes")
public class SolicitudReporte {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Column(name = "titulo", nullable = false)
    private String titulo;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "material")
    private Material material;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_estudiante", nullable = false)
    private Estudiante estudiante;

    @Enumerated(EnumType.STRING)
    @Column(name = "estado", nullable = false, length = 20)
    private EstadoSolicitudReporte estado = EstadoSolicitudReporte.PENDIENTE;

    protected SolicitudReporte() {
    }

    public SolicitudReporte(String titulo, Material material, Estudiante estudiante) {
        this.titulo = titulo;
        this.material = material;
        this.estudiante = estudiante;
        this.estado = EstadoSolicitudReporte.PENDIENTE;
    }

    public Long getId() {
        return id;
    }

    public String getTitulo() {
        return titulo;
    }

    public Material getMaterial() {
        return material;
    }

    public Estudiante getEstudiante() {
        return estudiante;
    }

    public EstadoSolicitudReporte getEstado() {
        return estado;
    }

    public void aceptar() {
        exigirPendiente();
        this.estado = EstadoSolicitudReporte.ACEPTADA;
    }

    public void rechazar() {
        exigirPendiente();
        this.estado = EstadoSolicitudReporte.RECHAZADA;
    }

    public void desvincularMaterial() {
        this.material = null;
    }

    private void exigirPendiente() {
        if (estado != EstadoSolicitudReporte.PENDIENTE) {
            throw new IllegalStateException("Solo se puede decidir una solicitud de reporte pendiente");
        }
    }

    public enum EstadoSolicitudReporte {
        PENDIENTE,
        ACEPTADA,
        RECHAZADA
    }
}
