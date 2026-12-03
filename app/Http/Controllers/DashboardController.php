<?php

namespace App\Http\Controllers;

use App\Services\DashboardMetricsService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __construct(
        private DashboardMetricsService $metricsService
    ) {}

    public function index(Request $request): Response
    {
        $range = in_array($request->input('range'), ['7d', '30d', '12m'], true)
            ? $request->input('range')
            : '30d';

        $metrics = $this->metricsService->getMetricsForUser(
            $request->user()->id,
            $range
        );

        return Inertia::render('Dashboard', [
            'range' => $range,
            ...$metrics,
        ]);
    }
}
