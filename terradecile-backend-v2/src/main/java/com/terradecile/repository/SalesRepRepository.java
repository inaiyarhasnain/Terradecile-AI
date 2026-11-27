package com.terradecile.repository;

import com.terradecile.entity.SalesRep;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface SalesRepRepository extends JpaRepository<SalesRep, Long> {
    Optional<SalesRep> findByRepId(String repId);

    boolean existsByTerrNbrAndRepIdNot(String terrNbr, String repId);
}
