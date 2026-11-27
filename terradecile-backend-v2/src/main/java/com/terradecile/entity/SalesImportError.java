package com.terradecile.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/** One rejected CSV row and the plain-English reason it could not be imported. */
@Entity
@Table(name = "sales_import_errors")
public class SalesImportError {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "import_job_id", nullable = false)
    private SalesImportJob importJob;

    @Column(name = "csv_row_number", nullable = false)
    private int rowNumber;

    @Column(nullable = false, length = 500)
    private String message;

    public SalesImportError() {
    }

    public SalesImportError(SalesImportJob importJob, int rowNumber, String message) {
        this.importJob = importJob;
        this.rowNumber = rowNumber;
        this.message = message;
    }

    public Long getId() { return id; }
    public SalesImportJob getImportJob() { return importJob; }
    public int getRowNumber() { return rowNumber; }
    public String getMessage() { return message; }
}
