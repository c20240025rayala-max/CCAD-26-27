<?php

namespace App\Models;

use App\Services\PowerReadingService;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PowerReading extends Model
{
    protected $primaryKey = 'reading_id';

    protected $appends = [
        'reading_timestamp_display',
        'reading_timestamp_local',
    ];

    protected $fillable = [
        'station_code',
        'kwh_generated',
        'peak_mw',
        'reading_timestamp',
        'feed_in_tariff_rate',
        'peak_drop_alert',
    ];

    protected function casts(): array
    {
        return [
            'kwh_generated' => 'decimal:3',
            'peak_mw' => 'decimal:3',
            'reading_timestamp' => 'datetime',
            'feed_in_tariff_rate' => 'decimal:4',
            'gross_payout' => 'decimal:2',
            'peak_drop_alert' => 'boolean',
        ];
    }

    protected static function booted(): void
    {
        static::saving(function (PowerReading $reading) {
            if ($reading->kwh_generated !== null && $reading->feed_in_tariff_rate !== null) {
                $reading->gross_payout = PowerReadingService::calculateGrossPayout(
                    (string) $reading->kwh_generated,
                    (string) $reading->feed_in_tariff_rate
                );
            }
        });
    }

    public function station(): BelongsTo
    {
        return $this->belongsTo(
            PowerStation::class,
            'station_code',
            'station_code'
        );
    }

    public function getReadingTimestampDisplayAttribute(): ?string
    {
        return $this->reading_timestamp?->format('Y-m-d H:i');
    }

    public function getReadingTimestampLocalAttribute(): ?string
    {
        return $this->reading_timestamp?->format('Y-m-d\TH:i');
    }
}
