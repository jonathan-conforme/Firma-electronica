<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class SignDocumentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {

        return [
            'certificate_id' => ['required', 'exists:certificates,id'],
            'password' => ['required', 'string'],
            'document' => ['required', 'file', 'mimes:pdf', 'max:10240'],
            'page' => ['nullable', 'integer', 'min:1'],
            'x' => ['nullable', 'numeric', 'min:0'],
            'y' => ['nullable', 'numeric', 'min:0'],
            'scale' => ['nullable', 'numeric', 'min:0.6', 'max:1.5'],
            'stamps' => ['nullable', 'array', 'min:1', 'max:30'],
            'stamps.*.page' => ['required_with:stamps', 'integer', 'min:1'],
            'stamps.*.x' => ['required_with:stamps', 'numeric', 'min:0'],
            'stamps.*.y' => ['required_with:stamps', 'numeric', 'min:0'],
            'stamps.*.scale' => ['nullable', 'numeric', 'min:0.6', 'max:1.5'],
        ];
    }
}
