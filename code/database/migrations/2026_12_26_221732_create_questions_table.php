<?php

use App\Enums\QuestionType;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('questions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('question_component_id')->constrained()->cascadeOnDelete();
            $table->text('question');
            $table->string('type')->default(QuestionType::Text->value);
            $table->boolean('is_archived')->default(false)->index();
            $table->unsignedInteger('order')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['question_component_id', 'order']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('questions');
    }
};
