package com.terradecile.service;

import com.terradecile.dto.Dtos.SalesImportErrorView;
import com.terradecile.dto.Dtos.SalesImportResult;
import com.terradecile.dto.Dtos.SalesImportView;
import com.terradecile.entity.SalesImportError;
import com.terradecile.entity.SalesImportJob;
import com.terradecile.entity.SalesRep;
import com.terradecile.entity.SalesTransaction;
import com.terradecile.repository.SalesImportErrorRepository;
import com.terradecile.repository.SalesImportJobRepository;
import com.terradecile.repository.SalesRepRepository;
import com.terradecile.repository.SalesTransactionRepository;
import com.terradecile.repository.ZipMappingRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/** Imports the small, documented CSV format used in the minor-project demo. */
@Service
public class SalesImportService {

    private static final long MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
    private static final List<String> REQUIRED_HEADERS = List.of(
            "transaction_id", "sales_date", "zip_code", "product_name", "employee_code", "new_rx", "continue_rx"
    );

    private final SalesImportJobRepository jobRepository;
    private final SalesImportErrorRepository errorRepository;
    private final SalesTransactionRepository transactionRepository;
    private final SalesRepRepository repRepository;
    private final ZipMappingRepository zipMappingRepository;

    public SalesImportService(SalesImportJobRepository jobRepository,
                              SalesImportErrorRepository errorRepository,
                              SalesTransactionRepository transactionRepository,
                              SalesRepRepository repRepository,
                              ZipMappingRepository zipMappingRepository) {
        this.jobRepository = jobRepository;
        this.errorRepository = errorRepository;
        this.transactionRepository = transactionRepository;
        this.repRepository = repRepository;
        this.zipMappingRepository = zipMappingRepository;
    }

    /**
     * Valid rows are saved while invalid rows are recorded in the import result. The file is
     * intentionally processed row by row so students can see exactly why a record failed.
     */
    @Transactional
    public SalesImportResult importCsv(MultipartFile file) {
        validateFile(file);

        List<SalesTransaction> accepted = new ArrayList<>();
        List<SalesImportError> rejected = new ArrayList<>();
        List<SalesImportErrorView> errorViews = new ArrayList<>();
        Set<String> transactionIdsInFile = new HashSet<>();
        SalesImportJob job;

        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(file.getInputStream(), StandardCharsets.UTF_8))) {
            String headerLine = reader.readLine();
            Map<String, Integer> headerPositions = readHeaders(headerLine);
            job = jobRepository.save(new SalesImportJob(safeFileName(file)));

            String line;
            int rowNumber = 1;
            while ((line = reader.readLine()) != null) {
                rowNumber++;
                if (line.isBlank()) {
                    addError(job, rowNumber, "The row is empty.", rejected, errorViews);
                    continue;
                }
                try {
                    SalesTransaction transaction = validateRow(line, headerPositions, transactionIdsInFile);
                    accepted.add(transaction);
                } catch (IllegalArgumentException ex) {
                    addError(job, rowNumber, ex.getMessage(), rejected, errorViews);
                }
            }
        } catch (IOException ex) {
            throw new IllegalArgumentException("Could not read the CSV file.");
        }

        if (!accepted.isEmpty()) {
            transactionRepository.saveAll(accepted);
        }
        if (!rejected.isEmpty()) {
            errorRepository.saveAll(rejected);
        }

        job.setTotalRows(accepted.size() + rejected.size());
        job.setAcceptedRows(accepted.size());
        job.setRejectedRows(rejected.size());
        job.setStatus("COMPLETED");
        jobRepository.save(job);
        return new SalesImportResult(toView(job), errorViews);
    }

    @Transactional(readOnly = true)
    public List<SalesImportView> recentImports() {
        return jobRepository.findTop20ByOrderByCreatedAtDesc().stream().map(this::toView).toList();
    }

    private void validateFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Choose a non-empty CSV file.");
        }
        String name = safeFileName(file).toLowerCase(Locale.ROOT);
        if (!name.endsWith(".csv")) {
            throw new IllegalArgumentException("Only .csv files can be imported.");
        }
        if (file.getSize() > MAX_FILE_SIZE_BYTES) {
            throw new IllegalArgumentException("The CSV file must be 5 MB or smaller.");
        }
    }

    private Map<String, Integer> readHeaders(String headerLine) {
        if (headerLine == null || headerLine.isBlank()) {
            throw new IllegalArgumentException("The CSV file needs a header row.");
        }
        List<String> headers = parseCsvLine(headerLine);
        Map<String, Integer> positions = new HashMap<>();
        for (int index = 0; index < headers.size(); index++) {
            String header = headers.get(index).replace("\uFEFF", "").trim().toLowerCase(Locale.ROOT);
            if (positions.put(header, index) != null) {
                throw new IllegalArgumentException("The header '" + header + "' appears more than once.");
            }
        }
        List<String> missing = REQUIRED_HEADERS.stream().filter(header -> !positions.containsKey(header)).toList();
        if (!missing.isEmpty()) {
            throw new IllegalArgumentException("Missing required CSV headers: " + String.join(", ", missing) + ".");
        }
        return positions;
    }

    private SalesTransaction validateRow(String line, Map<String, Integer> headers, Set<String> transactionIdsInFile) {
        List<String> values = parseCsvLine(line);
        String sourceId = required(values, headers, "transaction_id");
        String dateText = required(values, headers, "sales_date");
        String zipCode = required(values, headers, "zip_code");
        String productName = required(values, headers, "product_name");
        String repId = required(values, headers, "employee_code");
        int newRx = nonNegativeInteger(required(values, headers, "new_rx"), "new_rx");
        int continueRx = nonNegativeInteger(required(values, headers, "continue_rx"), "continue_rx");

        LocalDate saleDate;
        try {
            saleDate = LocalDate.parse(dateText);
        } catch (DateTimeParseException ex) {
            throw new IllegalArgumentException("sales_date must use YYYY-MM-DD.");
        }
        if (transactionIdsInFile.contains(sourceId)) {
            throw new IllegalArgumentException("transaction_id '" + sourceId + "' is duplicated in this file.");
        }
        if (transactionRepository.existsBySourceTransactionId(sourceId)) {
            throw new IllegalArgumentException("transaction_id '" + sourceId + "' was imported previously.");
        }
        if (!zipMappingRepository.existsByZipCode(zipCode)) {
            throw new IllegalArgumentException("ZIP code '" + zipCode + "' is not mapped to a territory.");
        }
        SalesRep representative = repRepository.findByRepId(repId)
                .orElseThrow(() -> new IllegalArgumentException("employee_code '" + repId + "' does not exist."));
        if (!"ACTIVE".equals(representative.getStatus())) {
            throw new IllegalArgumentException("employee_code '" + repId + "' is inactive.");
        }
        if (!transactionRepository.existsByDrugName(productName)) {
            throw new IllegalArgumentException("product_name '" + productName + "' is not in the demo product list.");
        }

        int totalRx;
        try {
            totalRx = Math.addExact(newRx, continueRx);
        } catch (ArithmeticException ex) {
            throw new IllegalArgumentException("new_rx and continue_rx are too large when added together.");
        }
        transactionIdsInFile.add(sourceId);

        SalesTransaction transaction = new SalesTransaction(zipCode, productName, newRx, continueRx,
                totalRx, saleDate, repId);
        transaction.setSourceTransactionId(sourceId);
        return transaction;
    }

    private String required(List<String> values, Map<String, Integer> headers, String header) {
        Integer position = headers.get(header);
        if (position == null || position >= values.size()) {
            throw new IllegalArgumentException("Missing value for " + header + ".");
        }
        String value = values.get(position).trim();
        if (value.isEmpty()) {
            throw new IllegalArgumentException(header + " is required.");
        }
        return value;
    }

    private int nonNegativeInteger(String value, String fieldName) {
        try {
            int number = Integer.parseInt(value);
            if (number < 0) {
                throw new IllegalArgumentException(fieldName + " must be zero or greater.");
            }
            return number;
        } catch (NumberFormatException ex) {
            throw new IllegalArgumentException(fieldName + " must be a whole number.");
        }
    }

    /** Handles commas inside quoted text without bringing a CSV library into this minor version. */
    private List<String> parseCsvLine(String line) {
        List<String> values = new ArrayList<>();
        StringBuilder current = new StringBuilder();
        boolean insideQuotes = false;
        for (int index = 0; index < line.length(); index++) {
            char character = line.charAt(index);
            if (character == '"') {
                if (insideQuotes && index + 1 < line.length() && line.charAt(index + 1) == '"') {
                    current.append('"');
                    index++;
                } else {
                    insideQuotes = !insideQuotes;
                }
            } else if (character == ',' && !insideQuotes) {
                values.add(current.toString());
                current.setLength(0);
            } else {
                current.append(character);
            }
        }
        if (insideQuotes) {
            throw new IllegalArgumentException("A quoted value is not closed.");
        }
        values.add(current.toString());
        return values;
    }

    private void addError(SalesImportJob job, int rowNumber, String message, List<SalesImportError> rejected,
                          List<SalesImportErrorView> errorViews) {
        rejected.add(new SalesImportError(job, rowNumber, message));
        errorViews.add(new SalesImportErrorView(rowNumber, message));
    }

    private SalesImportView toView(SalesImportJob job) {
        return new SalesImportView(job.getId(), job.getFileName(), job.getStatus(), job.getTotalRows(),
                job.getAcceptedRows(), job.getRejectedRows(), job.getCreatedAt().toString());
    }

    private String safeFileName(MultipartFile file) {
        String name = file.getOriginalFilename();
        if (name == null || name.isBlank()) {
            return "sales-import.csv";
        }
        return name.replace('\\', '/').substring(name.replace('\\', '/').lastIndexOf('/') + 1);
    }
}
