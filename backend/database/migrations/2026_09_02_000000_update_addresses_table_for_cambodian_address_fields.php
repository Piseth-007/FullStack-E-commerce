<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Replace the legacy address fields with the fields used by App\Models\Address.
     */
    public function up(): void
    {
        Schema::table('addresses', function (Blueprint $table) {
            $table->string('telephone', 30)->nullable();
            $table->string('city_province', 100)->nullable();
            $table->string('district', 100)->nullable();
            $table->string('commune', 100)->nullable();
            $table->string('street')->nullable();
            $table->string('label', 100)->nullable();
        });

        DB::table('addresses')->orderBy('id')->chunkById(100, function ($addresses) {
            foreach ($addresses as $address) {
                $cityProvince = implode(', ', array_filter([
                    $address->city,
                    $address->province_state,
                ]));

                $street = implode(', ', array_filter([
                    $address->street_address,
                    $address->complex_unit,
                    $address->suburb,
                ]));

                DB::table('addresses')->where('id', $address->id)->update([
                    'telephone' => $address->phone,
                    'city_province' => $cityProvince,
                    'district' => $address->suburb,
                    'commune' => $address->complex_unit,
                    'street' => $street,
                    'label' => $address->type,
                ]);
            }
        });

        Schema::table('addresses', function (Blueprint $table) {
            $table->dropColumn([
                'type',
                'phone',
                'street_address',
                'complex_unit',
                'suburb',
                'city',
                'province_state',
                'postal_code',
                'country',
                'delivery_instructions',
            ]);
        });
    }

    public function down(): void
    {
        Schema::table('addresses', function (Blueprint $table) {
            $table->enum('type', ['home', 'work', 'other'])->default('home');
            $table->string('phone', 30)->nullable();
            $table->string('street_address')->nullable();
            $table->string('complex_unit')->nullable();
            $table->string('suburb')->nullable();
            $table->string('city', 100)->nullable();
            $table->string('province_state', 100)->nullable();
            $table->string('postal_code', 20)->nullable();
            $table->string('country', 100)->nullable();
            $table->text('delivery_instructions')->nullable();
        });

        DB::table('addresses')->orderBy('id')->chunkById(100, function ($addresses) {
            foreach ($addresses as $address) {
                DB::table('addresses')->where('id', $address->id)->update([
                    'type' => in_array($address->label, ['home', 'work', 'other'], true)
                        ? $address->label
                        : 'home',
                    'phone' => $address->telephone,
                    'street_address' => $address->street,
                    'complex_unit' => $address->commune,
                    'suburb' => $address->district,
                    'city' => $address->city_province,
                    'province_state' => $address->city_province,
                    'country' => 'Cambodia',
                ]);
            }
        });

        Schema::table('addresses', function (Blueprint $table) {
            $table->dropColumn([
                'telephone',
                'city_province',
                'district',
                'commune',
                'street',
                'label',
            ]);
        });
    }
};
