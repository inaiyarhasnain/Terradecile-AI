package com.terradecile.controller;

import com.terradecile.dto.Dtos.OverviewView;
import com.terradecile.service.AnalyticsService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Endpoints that need no login. They only return harmless totals for the public landing page. */
@RestController
@RequestMapping("/api/public")
public class PublicController {

    private final AnalyticsService analyticsService;

    public PublicController(AnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    @GetMapping("/overview")
    public OverviewView overview() {
        return analyticsService.overview();
    }
}
