<?php
namespace App\Http\Controllers;

use App\Http\Requests\SignDocumentRequest;
use App\Models\Certificate;
use App\Models\Document;
use App\Services\ElectronicSignature\PdfSignatureService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class DocumentController extends Controller
{
    public function __construct(
        private readonly PdfSignatureService $pdfSignatureService,
    ) {}

    public function index(): Response
    {
        $documents = auth()->user()
            ->documents()
            ->with('certificate:id,name')
            ->latest()
            ->get();

        $certificates = auth()->user()
            ->certificates()
            ->where('status', 'active')
            ->get(['id', 'name']);

        return Inertia::render('Documents/Index', [
            'documents' => $documents,
            'certificates' => $certificates,
        ]);
    }

    public function store(SignDocumentRequest $request): RedirectResponse
    {
        $user = $request->user();
        $certificate = Certificate::where('user_id', $user->id)
            ->findOrFail($request->validated('certificate_id'));

        // 1. Guardar PDF original
        $originalPath = $request->file('document')->store('documents/original', 'local');

        try {
            // 2. Procesar firma mediante el Service
            $signedPath = $this->pdfSignatureService->signPdf(
                pdfPath: $originalPath,
                certificate: $certificate,
                password: $request->validated('password'),
                pageNum: $request->input('page') ? (int) $request->input('page') : null,
                posX: $request->has('x') && $request->input('x') !== null ? (float) $request->input('x') : null,
                posY: $request->has('y') && $request->input('y') !== null ? (float) $request->input('y') : null,
                signatureImageBase64: $request->input('signature'),
                scale: $request->filled('scale') ? (float) $request->input('scale') : 1.0,
                stamps: $request->input('stamps', []),
            );

            // 3. Crear registro en BD
            $user->documents()->create([
                'certificate_id' => $certificate->id,
                'name' => $request->file('document')->getClientOriginalName(),
                'original_path' => $originalPath,
                'signed_path' => $signedPath,
                'status' => 'signed',
                'signed_at' => now(),
            ]);

            return redirect()
                ->route('documents.index')
                ->with('success', 'Documento firmado correctamente.');

        } catch (\Throwable $e) {
            // Si falla, se borra el original para no dejar basura
            Storage::disk('local')->delete($originalPath);

            return back()->withErrors([
                'signature' => $e->getMessage(),
            ]);
        }
    }

    public function download(Document $document, string $type)
    {
        Gate::authorize('view', $document);

        $path = $type === 'signed' ? $document->signed_path : $document->original_path;

        if (! $path || ! Storage::disk('local')->exists($path)) {
            return back()->withErrors(['download' => 'El archivo solicitado no existe.']);
        }

        $filename = \Str::slug(pathinfo($document->name, PATHINFO_FILENAME))
            . ($type === 'signed' ? '-firmado.pdf' : '.pdf');

        return Storage::disk('local')->download($path, $filename);
    }
}
