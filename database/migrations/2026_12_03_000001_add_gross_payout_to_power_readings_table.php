<?php

use App\Services\PowerReadingService;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('power_readings', function (Blueprint $table) {
            $table->decimal('gross_payout', 21, 2)->nullable();
        });

        DB::table('power_readings')
            ->select(['reading_id', 'kwh_generated', 'feed_in_tariff_rate'])
            ->orderBy('reading_id')
            ->chunkById(500, function ($readings) {
                foreach ($readings as $reading) {
                    DB::table('power_readings')
                        ->where('reading_id', $reading->reading_id)
                        ->update([
                            'gross_payout' => PowerReadingService::calculateGrossPayout(
                                (string) $reading->kwh_generated,
                                (string) $reading->feed_in_tariff_rate
                            ),
                        ]);
                }
            }, 'reading_id');
    }

    public function down(): void
    {
        Schema::table('power_readings', function (Blueprint $table) {
            $table->dropColumn('gross_payout');
        });
    }
};
