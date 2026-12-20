<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('guests')) {
            Schema::table('guests', function (Blueprint $table) {
                if (!Schema::hasColumn('guests', 'device_token')) {
                    $table->string('device_token', 100)->nullable()->index();
                }
                if (!Schema::hasColumn('guests', 'google_id')) {
                    $table->string('google_id', 120)->nullable()->index();
                }
                if (!Schema::hasColumn('guests', 'avatar_url')) {
                    $table->string('avatar_url', 500)->nullable();
                }
            });
        }

        if (!Schema::hasTable('webauthn_credentials')) {
            Schema::create('webauthn_credentials', function (Blueprint $table) {
                $table->id();
                $table->string('credential_id', 255)->unique();
                $table->text('public_key');
                $table->unsignedBigInteger('counter')->default(0);
                $table->string('device_token', 100)->nullable()->index();
                $table->string('google_id', 120)->nullable()->index();
                $table->string('email', 191)->nullable()->index();
                $table->string('display_name', 191)->nullable();
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('webauthn_credentials');

        if (Schema::hasTable('guests')) {
            Schema::table('guests', function (Blueprint $table) {
                foreach (['device_token', 'google_id', 'avatar_url'] as $col) {
                    if (Schema::hasColumn('guests', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }
    }
};
