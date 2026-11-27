package com.terradecile.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

/** A summary of one CSV import attempt, including imports with rejected rows. */
@Entity
@Table(name = "sales_import_jobs")
public class SalesImportJob {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String fileName;

    @Column(nullable = false, length = 20)
    private String status;

    @Column(nullable = false)
    private int totalRows;

    @Column(nullable = false)
    private int acceptedRows;

    @Column(nullable = false)
    private int rejectedRows;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    public SalesImportJob() {
    }

    public SalesImportJob(String fileName) {
        this.fileName = fileName;
        this.status = "PROCESSING";
        this.createdAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getFileName() { return fileName; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public int getTotalRows() { return totalRows; }
    public void setTotalRows(int totalRows) { this.totalRows = totalRows; }
    public int getAcceptedRows() { return acceptedRows; }
    public void setAcceptedRows(int acceptedRows) { this.acceptedRows = acceptedRows; }
    public int getRejectedRows() { return rejectedRows; }
    public void setRejectedRows(int rejectedRows) { this.rejectedRows = rejectedRows; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
