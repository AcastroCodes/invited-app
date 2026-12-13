<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('events', function (Blueprint $table) {
            $table->string('code', 20)->nullable()->unique()->after('id');
        });

        $events = DB::table('events')->whereNull('code')->get(['id']);
        foreach ($events as $event) {
            do {
                $code = strtoupper(Str::random(6));
            } while (DB::table('events')->where('code', $code)->exists());

            DB::table('events')->where('id', $event->id)->update(['code' => $code]);
        }
    }

    public function down(): void
    {
        Schema::table('events', function (Blueprint $table) {
            $table->dropUnique(['code']);
            $table->dropColumn('code');
        });
    }
};
