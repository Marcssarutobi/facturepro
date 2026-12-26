<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProductBatch extends Model
{
    protected $fillable = ['product_id', 'location_id', 'batch_number', 'expiry_date', 'quantity'];

    protected $casts = ['expiry_date' => 'date:Y-m-d'];

    public function product(): BelongsTo { return $this->belongsTo(Product::class); }
    public function location(): BelongsTo { return $this->belongsTo(Location::class); }
}
