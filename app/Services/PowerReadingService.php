<?php

namespace App\Services;

use App\Models\PowerReading;
use App\Models\PowerStation;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class PowerReadingService
{
    private const PEAK_DROP_ALERT_PERCENT = 20;

    private const NUMERIC_FIELD_LIMITS = [
        'kwh_generated' => ['maximum' => 99999999999.999, 'formatted' => '99,999,999,999.999'],
        'peak_mw' => ['maximum' => 999999999.999, 'formatted' => '999,999,999.999'],
        'feed_in_tariff_rate' => ['maximum' => 99999999.9999, 'formatted' => '99,999,999.9999'],
    ];

    private function sanitize(array $data): array
    {
        unset($data['gross_payout']);

        if (isset($data['station_code'])) {
            $data['station_code'] = strtoupper(trim(strip_tags($data['station_code'])));
        }

        return $data;
    }

    public static function calculateGrossPayout(
        string|int|float $kwhGenerated,
        string|int|float $tariffRate
    ): string {
        [$energyDigits, $energyScale] = self::decimalParts((string) $kwhGenerated);
        [$tariffDigits, $tariffScale] = self::decimalParts((string) $tariffRate);
        $digits = self::multiplyDigits($energyDigits, $tariffDigits);
        $productScale = $energyScale + $tariffScale;

        if ($productScale < 2) {
            $digits .= str_repeat('0', 2 - $productScale);
        } elseif ($productScale > 2) {
            $discardedDigits = $productScale - 2;
            $digits = str_pad($digits, $discardedDigits + 1, '0', STR_PAD_LEFT);
            $roundDigit = (int) $digits[strlen($digits) - $discardedDigits];
            $digits = substr($digits, 0, -$discardedDigits);

            if ($roundDigit >= 5) {
                $digits = self::incrementDigits($digits);
            }
        }

        $digits = str_pad($digits, 3, '0', STR_PAD_LEFT);

        return substr($digits, 0, -2) . '.' . substr($digits, -2);
    }

    private static function decimalParts(string $value): array
    {
        $value = trim($value);

        if (! preg_match('/^(\d+)(?:\.(\d+))?$/', $value, $matches)) {
            throw new \InvalidArgumentException('Gross payout inputs must be non-negative decimal values.');
        }

        $fraction = $matches[2] ?? '';
        $digits = ltrim($matches[1] . $fraction, '0');

        return [$digits === '' ? '0' : $digits, strlen($fraction)];
    }

    private static function multiplyDigits(string $left, string $right): string
    {
        if ($left === '0' || $right === '0') {
            return '0';
        }

        $result = array_fill(0, strlen($left) + strlen($right), 0);

        for ($leftIndex = strlen($left) - 1; $leftIndex >= 0; $leftIndex--) {
            for ($rightIndex = strlen($right) - 1; $rightIndex >= 0; $rightIndex--) {
                $position = $leftIndex + $rightIndex + 1;
                $product = ((int) $left[$leftIndex] * (int) $right[$rightIndex])
                    + $result[$position];
                $result[$position] = $product % 10;
                $result[$position - 1] += intdiv($product, 10);
            }
        }

        return ltrim(implode('', $result), '0');
    }

    private static function incrementDigits(string $digits): string
    {
        for ($index = strlen($digits) - 1; $index >= 0; $index--) {
            if ($digits[$index] !== '9') {
                $digits[$index] = (string) ((int) $digits[$index] + 1);

                return $digits;
            }

            $digits[$index] = '0';
        }

        return '1' . $digits;
    }

    private function checkConstraints(array $data): void
    {
        foreach (self::NUMERIC_FIELD_LIMITS as $field => $limits) {
            if (isset($data[$field]) && (!is_numeric($data[$field]) || (float) $data[$field] < 0)) {
                throw ValidationException::withMessages([
                    $field => ucfirst(str_replace('_', ' ', $field)) .
                        ' must be a non-negative number.',
                ]);
            }

            if (isset($data[$field]) && (float) $data[$field] > $limits['maximum']) {
                throw ValidationException::withMessages([
                    $field => ucfirst(str_replace('_', ' ', $field)) .
                        ' cannot exceed ' . $limits['formatted'] . '.',
                ]);
            }
        }

        if (isset($data['station_code']) && $data['station_code'] === '') {
            throw ValidationException::withMessages([
                'station_code' => 'Station code cannot be empty.',
            ]);
        }

        if (isset($data['station_code'], $data['peak_mw'])) {
            $installedCapacity = PowerStation::query()
                ->whereKey($data['station_code'])
                ->value('installed_capacity_mw');

            if ($installedCapacity === null) {
                throw ValidationException::withMessages([
                    'station_code' => 'Set the station installed capacity before adding readings.',
                ]);
            }

            if ((float) $data['peak_mw'] > (float) $installedCapacity) {
                throw ValidationException::withMessages([
                    'peak_mw' => 'Peak output cannot exceed the station installed capacity.',
                ]);
            }
        }
    }

    private function shouldFlagPeakDrop(array $data, ?PowerReading $reading = null): bool
    {
        $stationCode = $data['station_code'] ?? $reading?->station_code;
        $timestamp = $data['reading_timestamp'] ?? $reading?->reading_timestamp;
        $peakMw = (float) ($data['peak_mw'] ?? $reading?->peak_mw);

        $previousPeakMw = PowerReading::query()
            ->where('station_code', $stationCode)
            ->where('reading_timestamp', '<', $timestamp)
            ->orderByDesc('reading_timestamp')
            ->lockForUpdate()
            ->value('peak_mw');

        if ($previousPeakMw === null || (float) $previousPeakMw <= 0) {
            return false;
        }

        $dropPercent = ((float) $previousPeakMw - $peakMw)
            / (float) $previousPeakMw * 100;

        return $dropPercent >= self::PEAK_DROP_ALERT_PERCENT;
    }

    public function create(array $data): PowerReading
    {
        return DB::transaction(function () use ($data) {
            $data = $this->sanitize($data);
            $this->checkConstraints($data);
            $data['peak_drop_alert'] = $this->shouldFlagPeakDrop($data);

            return PowerReading::create($data);
        });
    }

    public function update(PowerReading $reading, array $data): PowerReading
    {
        return DB::transaction(function () use ($reading, $data) {
            $data = $this->sanitize($data);
            $this->checkConstraints($data);
            $data['peak_drop_alert'] = $this->shouldFlagPeakDrop($data, $reading);

            $reading->update($data);

            return $reading->refresh();
        });
    }

    public function delete(PowerReading $reading): void
    {
        DB::transaction(fn () => $reading->delete());
    }
}
