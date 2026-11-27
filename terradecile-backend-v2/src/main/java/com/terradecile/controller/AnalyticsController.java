package com.terradecile.controller;

import com.terradecile.dto.Dtos.SummaryView;
import com.terradecile.dto.Dtos.WeeklyProducts;
import com.terradecile.service.AnalyticsService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

// Lets the React app (port 4200) call this API from the browser.
@RestController
@RequestMapping("/api/analytics")
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    public AnalyticsController(AnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    @GetMapping("/summary")
    public SummaryView summary() {
        return analyticsService.summary();
    }

    @GetMapping("/weekly-products")
    public WeeklyProducts weeklyProducts() {
        return analyticsService.weeklyProducts();
    }
}
