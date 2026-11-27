package com.terradecile.repository;

import com.terradecile.entity.ZipMapping;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ZipMappingRepository extends JpaRepository<ZipMapping, Long> {
    boolean existsByZipCode(String zipCode);
}
