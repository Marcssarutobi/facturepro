@if ($invoice->aib_rate)
    <tr>
        <td class="muted">AIB {{ (float) $invoice->aib_rate }} % (hors total)</td>
        <td class="text-right">{{ $formatMoney($invoice->aib_amount) }}</td>
    </tr>
@endif
