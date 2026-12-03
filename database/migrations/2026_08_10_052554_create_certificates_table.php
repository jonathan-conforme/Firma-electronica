<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('certificates', function (Blueprint $table) {
            $table->id();

            $table->foreignId('user_id')
                ->constrained()
                ->cascadeOnDelete();

            $table->string('name');
            $table->string('serial_number')->nullable();
            $table->json('subject')->nullable();
            $table->json('issuer')->nullable();

            $table->timestamp('valid_from')->nullable();
            $table->timestamp('valid_to')->nullable();

            $table->string('certificate_path');

            $table->string('status')
                ->default('active');

            $table->timestamps();

            $table->index([
                'user_id',
                'status',
            ]);

            $table->index('valid_to');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('certificates');
    }
};
