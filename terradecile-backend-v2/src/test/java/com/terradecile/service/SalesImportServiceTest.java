package com.terradecile.service;

import com.terradecile.dto.Dtos.SalesImportResult;
import com.terradecile.entity.SalesImportJob;
import com.terradecile.entity.SalesRep;
import com.terradecile.repository.SalesImportErrorRepository;
import com.terradecile.repository.SalesImportJobRepository;
import com.terradecile.repository.SalesRepRepository;
import com.terradecile.repository.SalesTransactionRepository;
import com.terradecile.repository.ZipMappingRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentMatchers;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SalesImportServiceTest {

    private SalesImportJobRepository jobRepository;
    private SalesImportErrorRepository errorRepository;
    private SalesTransactionRepository transactionRepository;
    private SalesRepRepository repRepository;
    private ZipMappingRepository zipMappingRepository;
    private SalesImportService salesImportService;

    @BeforeEach
    void setUp() {
        jobRepository = mock(SalesImportJobRepository.class);
        errorRepository = mock(SalesImportErrorRepository.class);
        transactionRepository = mock(SalesTransactionRepository.class);
        repRepository = mock(SalesRepRepository.class);
        zipMappingRepository = mock(ZipMappingRepository.class);
        salesImportService = new SalesImportService(jobRepository, errorRepository, transactionRepository,
                repRepository, zipMappingRepository);

    }

    @Test
    void importsValidRowsAndReportsRejectedRows() {
        when(jobRepository.save(any(SalesImportJob.class))).thenAnswer(invocation -> {
            SalesImportJob job = invocation.getArgument(0);
            job.setId(1L);
            return job;
        });
        when(repRepository.findByRepId("REP001"))
                .thenReturn(Optional.of(new SalesRep("REP001", "Taylor Morgan", "taylor@example.test", "T-001", "ACTIVE")));
        when(zipMappingRepository.existsByZipCode("10001")).thenReturn(true);
        when(transactionRepository.existsByDrugName("Cardiozen")).thenReturn(true);
        MockMultipartFile file = csv("""
                transaction_id,sales_date,zip_code,product_name,employee_code,new_rx,continue_rx
                TXN-001,2026-10-01,10001,Cardiozen,REP001,12,18
                TXN-002,2026-10-02,99999,Cardiozen,REP001,7,11
                """);

        SalesImportResult result = salesImportService.importCsv(file);

        assertEquals(2, result.importJob().totalRows());
        assertEquals(1, result.importJob().acceptedRows());
        assertEquals(1, result.importJob().rejectedRows());
        assertEquals(3, result.errors().getFirst().rowNumber());
        assertEquals("ZIP code '99999' is not mapped to a territory.", result.errors().getFirst().message());
        verify(transactionRepository).saveAll(ArgumentMatchers.anyList());
        verify(errorRepository).saveAll(ArgumentMatchers.anyList());
    }

    @Test
    void rejectsFilesWithoutTheRequiredHeader() {
        MockMultipartFile file = csv("transaction_id,sales_date\nTXN-001,2026-10-01\n");

        IllegalArgumentException error = assertThrows(IllegalArgumentException.class,
                () -> salesImportService.importCsv(file));

        assertEquals("Missing required CSV headers: zip_code, product_name, employee_code, new_rx, continue_rx.",
                error.getMessage());
        verify(jobRepository, never()).save(any(SalesImportJob.class));
    }

    private MockMultipartFile csv(String content) {
        return new MockMultipartFile("file", "sales.csv", "text/csv", content.getBytes());
    }
}
