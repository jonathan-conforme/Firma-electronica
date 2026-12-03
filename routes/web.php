<?php

use App\Http\Controllers\CertificateController;
use App\Http\Controllers\VerificationController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DocumentController;
use App\Http\Controllers\ProfileController;
use Illuminate\Foundation\Application;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return Inertia::render('Welcome', [
        'canLogin' => Route::has('login'),
        'canRegister' => Route::has('register'),
        'laravelVersion' => Application::VERSION,
        'phpVersion' => PHP_VERSION,
    ]);
});

Route::get('/dashboard', [DashboardController::class, 'index'])
    ->middleware(['auth', 'verified'])
    ->name('dashboard');

Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');


    Route::resource('certificates', CertificateController::class);

    Route::post('/certificates/generate', [CertificateController::class, 'generate'])->name('certificates.generate');
    Route::get('/certificates/{certificate}/download', [CertificateController::class, 'download'])
        ->name('certificates.download');

        //
        Route::get('/documents', [DocumentController::class, 'index'])->name('documents.index');
    Route::post('/documents/sign', [DocumentController::class, 'store'])->name('documents.store');
    Route::get('/documents/{document}/download/{type}', [DocumentController::class, 'download'])->name('documents.download');

    Route::get('/verify', [VerificationController::class, 'index'])->name('verification.index');
Route::post('/verify', [VerificationController::class, 'verify'])->name('verification.verify');
Route::post('/verify-certificate', [VerificationController::class, 'verifyCertificate'])->name('verification.certificate');
});

require __DIR__.'/auth.php';
