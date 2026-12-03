<?php

namespace App\Http\Controllers;

use App\Services\ElectronicSignature\PdfVerificationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class VerificationController extends Controller
{
    public function __construct(
        private PdfVerificationService $verificationService
    ) {}

    public function index(): Response
    {
        $certResult = session('certResult') ?? session('certificateResult');

        return Inertia::render('Verification/Index', [
            'activeTab'         => session('activeTab', 'certificate'),
            'certResult'        => $certResult,
            'certificateResult' => $certResult,
            'result'            => session('result'),
        ]);
    }

    public function verify(Request $request): RedirectResponse
    {
        $request->validate([
            'document' => ['required', 'file', 'mimes:pdf', 'max:20480'],
        ], [
            'document.required' => 'Selecciona un archivo PDF para analizar.',
            'document.mimes'    => 'El archivo seleccionado debe ser un documento PDF.',
            'document.max'      => 'El documento PDF no debe superar los 20 MB.',
        ]);

        $result = $this->verificationService->verify($request->file('document'));

        return redirect()
            ->route('verification.index')
            ->with([
                'activeTab' => 'document',
                'result'    => $result,
            ]);
    }

    public function verifyCertificate(Request $request): RedirectResponse
    {
        $request->validate([
            'certificate' => ['required', 'file', 'max:5120'],
            'password'    => ['required', 'string'],
        ], [
            'certificate.required' => 'Selecciona un archivo de certificado (.p12 o .pfx).',
            'password.required'    => 'Ingresa la contraseña del certificado.',
        ]);

        $certResult = $this->verificationService->verifyCertificate(
            $request->file('certificate'),
            $request->input('password')
        );

        if (! ($certResult['success'] ?? false)) {
            return redirect()
                ->route('verification.index')
                ->with('activeTab', 'certificate')
                ->withErrors([
                    'password' => $certResult['message'] ?? 'No se pudo abrir el certificado.',
                ]);
        }

        return redirect()
            ->route('verification.index')
            ->with([
                'activeTab'  => 'certificate',
                'certResult' => $certResult,
            ]);
    }
}
