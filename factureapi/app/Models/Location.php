<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Location extends Model
{
    use HasFactory;

    protected $fillable = ['organization_id', 'name', 'type', 'address', 'is_default'];

    protected $casts = ['is_default' => 'boolean'];

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    public function stocks(): HasMany
    {
        return $this->hasMany(ProductStock::class);
    }

    // Utilisateurs autorisés à opérer sur cet emplacement (vendeurs/magasiniers assignés)
    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class);
    }
}
