<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Certificate extends Model
{
    protected $fillable = [
        'user_id',
        'name',
        'serial_number',
        'subject',
        'issuer',
        'valid_from',
        'valid_to',
        'certificate_path',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'subject' => 'array',
            'issuer' => 'array',
            'valid_from' => 'datetime',
            'valid_to' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function isValid(): bool
    {
        if (! $this->valid_from || ! $this->valid_to) {
            return false;
        }

        return now()->between(
            $this->valid_from,
            $this->valid_to
        );
    }
}
