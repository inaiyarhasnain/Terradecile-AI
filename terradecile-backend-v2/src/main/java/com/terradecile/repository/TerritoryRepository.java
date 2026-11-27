package com.terradecile.repository;

import com.terradecile.entity.Territory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface TerritoryRepository extends JpaRepository<Territory, Long> {
    Optional<Territory> findByTerrNbr(String terrNbr);
}
