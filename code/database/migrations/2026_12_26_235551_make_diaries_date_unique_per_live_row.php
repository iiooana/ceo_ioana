<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * A deleted entry must not keep its date reserved, so the one entry per day
     * rule only covers the rows that have not been deleted.
     */
    public function up(): void
    {
        Schema::table('diaries', function (Blueprint $table) {
            $table->dropUnique('diaries_date_unique');
        });

        DB::statement('CREATE UNIQUE INDEX diaries_date_unique ON diaries (date) WHERE deleted_at IS NULL');
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::statement('DROP INDEX diaries_date_unique');

        Schema::table('diaries', function (Blueprint $table) {
            $table->unique('date');
        });
    }
};
