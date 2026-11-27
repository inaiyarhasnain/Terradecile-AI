package com.terradecile.controller;

import com.terradecile.dto.Dtos.SalesImportResult;
import com.terradecile.dto.Dtos.SalesImportView;
import com.terradecile.service.SalesImportService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/** HTTP endpoints for the small CSV-import workflow. */
@RestController
@RequestMapping("/api/sales/imports")
public class SalesImportController {

    private final SalesImportService salesImportService;

    public SalesImportController(SalesImportService salesImportService) {
        this.salesImportService = salesImportService;
    }

    @PostMapping
    public SalesImportResult importCsv(@RequestParam("file") MultipartFile file) {
        return salesImportService.importCsv(file);
    }

    @GetMapping
    public List<SalesImportView> recentImports() {
        return salesImportService.recentImports();
    }
}
