package com.terradecile.entity;

import jakarta.persistence.*;

/** Links one ZIP code to the territory that currently covers it. */
@Entity
@Table(name = "zip_mappings")
public class ZipMapping {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 10)
    private String zipCode;

    /** Territory currently assigned to this ZIP. Auto-balance changes this value. */
    @Column(nullable = false, length = 20)
    private String terrNbr;

    /** Targeted doctors (HCPs) in this ZIP. */
    @Column(nullable = false)
    private int doctorCount;

    @Column(nullable = false)
    private double latitude;

    @Column(nullable = false)
    private double longitude;

    public ZipMapping() {
    }

    public ZipMapping(String zipCode, String terrNbr, int doctorCount, double latitude, double longitude) {
        this.zipCode = zipCode;
        this.terrNbr = terrNbr;
        this.doctorCount = doctorCount;
        this.latitude = latitude;
        this.longitude = longitude;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getZipCode() { return zipCode; }
    public void setZipCode(String zipCode) { this.zipCode = zipCode; }

    public String getTerrNbr() { return terrNbr; }
    public void setTerrNbr(String terrNbr) { this.terrNbr = terrNbr; }

    public int getDoctorCount() { return doctorCount; }
    public void setDoctorCount(int doctorCount) { this.doctorCount = doctorCount; }

    public double getLatitude() { return latitude; }
    public void setLatitude(double latitude) { this.latitude = latitude; }

    public double getLongitude() { return longitude; }
    public void setLongitude(double longitude) { this.longitude = longitude; }
}
