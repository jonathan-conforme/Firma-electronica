<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreCertificateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return auth()->check();
    }

    public function rules(): array
    {
        return [
            'name' => [
                'required',
                'string',
                'max:100',
            ],

            'certificate' => [
                'required',
                'file',
                'max:5120',
                function ($attribute, $value, $fail) {
                    $extension = strtolower(
                        $value->getClientOriginalExtension()
                    );

                    if (! in_array($extension, ['p12', 'pfx'], true)) {
                        $fail(
                            'El certificado debe tener extensión .p12 o .pfx.'
                        );
                    }
                },
            ],

            'password' => [
                'required',
                'string',
                'max:255',
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'Debes indicar un nombre para el certificado.',

            'certificate.required' => 'Debes seleccionar un certificado.',

            'certificate.max' => 'El certificado no puede superar los 5 MB.',

            'password.required' => 'Debes introducir la contraseña del certificado.',
        ];
    }
}
