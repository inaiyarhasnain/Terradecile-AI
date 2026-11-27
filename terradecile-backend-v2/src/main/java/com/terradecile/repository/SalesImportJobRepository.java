package com.terradecile.repository;

import com.terradecile.entity.SalesImportJob;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SalesImportJobRepository extends JpaRepository<SalesImportJob, Long> {
    List<SalesImportJob> findTop20ByOrderByCreatedAtDesc();
}
