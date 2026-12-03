<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreCertificateRequest;
use App\Models\Certificate;
use App\Services\ElectronicSignature\CertificateManager;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Illuminate\Support\Str;

class CertificateController extends Controller
{
    public function __construct(
        private readonly CertificateManager $certificateManager,
    ) {}

    public function index(): Response
    {
        $certificates = auth()->user()
            ->certificates()
            ->latest()
            ->get([
                'id',
                'name',
                'serial_number',
                'subject',
                'issuer',
                'valid_from',
                'valid_to',
                'status',
                'created_at',
            ]);

        return Inertia::render('Certificates/Index', [
            'certificates' => $certificates,
        ]);
    }

    public function store(
        StoreCertificateRequest $request
    ): RedirectResponse {
        try {
            $this->certificateManager->import(
                user: $request->user(),
                file: $request->file('certificate'),
                password: $request->string('password')->toString(),
                name: $request->string('name')->toString(),
            );

            return redirect()
                ->route('certificates.index')
                ->with(
                    'success',
                    'Certificado importado correctamente.'
                );
        } catch (\Throwable $e) {
            return back()
                ->withInput($request->only('name'))
                ->withErrors([
                    'certificate' => $e->getMessage(),
                ]);
        }
    }

    public function destroy(Certificate $certificate): RedirectResponse
    {
        Gate::authorize('delete', $certificate);

        if ($certificate->certificate_path) {
            Storage::disk('local')->delete(
                $certificate->certificate_path
            );
        }

        $certificate->delete();

        return redirect()
            ->route('certificates.index')
            ->with(
                'success',
                'Certificado eliminado correctamente.'
            );
    }

    public function create(): Response
    {
        return Inertia::render('Certificates/Create', [
            'issuerName' => config(
                'signature.ca_common_name',
                'AUTORIDAD DE CERTIFICACION AQUARUTATECH S.A.S.'
            ),
        ]);
    }

    // Guardar y redireccionar a la lista
    public function generate(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name'           => 'required|string|max:255',
            'given_name'     => 'required|string|max:120',
            'surname'        => 'required|string|max:120',
            'organization'   => 'nullable|string|max:255',
            'title'          => 'nullable|string|max:120',
            'email'          => 'required|email|max:255',
            'password'       => 'required|string|min:4',
            'identification' => 'required|string|digits_between:10,13',

        ]);

        try {
            $this->certificateManager->createTestCertificate(
                user: $request->user(),
                name: $validated['name'],
                givenName: $validated['given_name'],
                surname: $validated['surname'],
                organization: $validated['organization'],
                title: $validated['title'],
                email: $validated['email'],
                password: $validated['password'],
                identification: $validated['identification']
            );

            return redirect()
                ->route('certificates.index')
                ->with('success', 'Certificado de prueba generado correctamente.');
        } catch (\Throwable $e) {
            return back()
                ->withInput($request->except('password'))
                ->withErrors(['generate' => $e->getMessage()]);
        }
    }

   public function download(Certificate $certificate): StreamedResponse
    {
        Gate::authorize('view', $certificate);

        return $this->certificateManager->download($certificate);
    }
}
