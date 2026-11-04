import re

path = 'dotent_backend/WmsBackend.Api/Services/Implementations/OutboundService.cs'
with open(path, 'r', encoding='utf-8') as f:
    text = f.read()

target = '''    public async Task<ComplianceLabelRenderResultDto> RenderComplianceLabelAsync(ComplianceLabelRenderRequestDto request)
    {
        var rules = await _db.ComplianceLabelRules
            .Where(r => r.IsActive && r.IsDeleted != true)
            .ToListAsync();

        // Priority matching: CustomerId -> CustomerTier -> Carrier -> Default GS1
        var matched = rules.FirstOrDefault(r => !string.IsNullOrEmpty(request.CustomerId) && r.CustomerId == request.CustomerId)
                   ?? rules.FirstOrDefault(r => !string.IsNullOrEmpty(request.CustomerTier) && r.CustomerTier == request.CustomerTier)
                   ?? rules.FirstOrDefault(r => !string.IsNullOrEmpty(request.Carrier) && r.Carrier == request.Carrier)
                   ?? rules.FirstOrDefault(r => r.FormatType == "GS1_128_STANDARD")
                   ?? rules.FirstOrDefault();

        if (matched == null)
        {
            return new ComplianceLabelRenderResultDto
            {
                RuleCode = "DEFAULT",
                FormatType = "GS1_128_STANDARD",
                TemplateCode = "TPL-GENERIC-ZPL",
                RenderedZpl = "^XA^FO50,50^A0N,40,40^FDSTANDARD SHIPPING LABEL^FS^XZ",
                Message = "No matching compliance rule found. Used generic standard format."
            };
        }

        var zpl = matched.ZplTemplate ?? string.Empty;
        var sscc = request.Sscc18 ?? $"00{new Random().Next(10000000, 99999999)}00000000";
        var zip = request.DestinationZip ?? "421302";
        var sku = request.SkuCode ?? "SKU-GENERIC";
        var lot = request.LotNumber ?? "LOT-DEF";

        zpl = zpl.Replace("(00)008500012345678901", sscc)
                 .Replace("001085000123456780", sscc)
                 .Replace("420421302", $"420{zip}")
                 .Replace("SKU-GENERIC", sku)
                 .Replace("LOT202610A", lot);

        return new ComplianceLabelRenderResultDto
        {
            RuleCode = matched.RuleCode,
            FormatType = matched.FormatType,
            TemplateCode = matched.TemplateCode,
            BarcodeSymbology = matched.BarcodeSymbology,
            RenderedZpl = zpl,
            Message = $"Rendered compliant label using {matched.RuleName} ({matched.FormatType})."
        };
    }'''

replacement = '''    public async Task<ComplianceLabelRenderResultDto> RenderComplianceLabelAsync(ComplianceLabelRenderRequestDto request)
    {
        request ??= new ComplianceLabelRenderRequestDto();

        var rules = await _db.ComplianceLabelRules
            .Where(r => r.IsActive && r.IsDeleted != true)
            .ToListAsync();

        // Priority matching: CustomerId -> CustomerTier -> Format/Rule Match -> Carrier -> Default GS1
        var matched = rules.FirstOrDefault(r => !string.IsNullOrEmpty(request.CustomerId) && !string.IsNullOrEmpty(r.CustomerId) && r.CustomerId.Equals(request.CustomerId, StringComparison.OrdinalIgnoreCase))
                   ?? rules.FirstOrDefault(r => !string.IsNullOrEmpty(request.CustomerTier) && !string.IsNullOrEmpty(r.CustomerTier) && r.CustomerTier.Equals(request.CustomerTier, StringComparison.OrdinalIgnoreCase))
                   ?? rules.FirstOrDefault(r => !string.IsNullOrEmpty(request.CustomerTier) && ((r.RuleCode != null && r.RuleCode.Contains(request.CustomerTier, StringComparison.OrdinalIgnoreCase)) || (r.FormatType != null && r.FormatType.Contains(request.CustomerTier, StringComparison.OrdinalIgnoreCase))))
                   ?? rules.FirstOrDefault(r => !string.IsNullOrEmpty(request.Carrier) && !string.IsNullOrEmpty(r.Carrier) && r.Carrier.Equals(request.Carrier, StringComparison.OrdinalIgnoreCase))
                   ?? rules.FirstOrDefault(r => r.FormatType == "GS1_128_STANDARD")
                   ?? rules.FirstOrDefault();

        if (matched == null)
        {
            return new ComplianceLabelRenderResultDto
            {
                RuleCode = "DEFAULT",
                FormatType = "GS1_128_STANDARD",
                TemplateCode = "TPL-GENERIC-ZPL",
                RenderedZpl = "^XA^FO50,50^A0N,40,40^FDSTANDARD SHIPPING LABEL^FS^XZ",
                Message = "No matching compliance rule found. Used generic standard format."
            };
        }

        var zpl = matched.ZplTemplate ?? string.Empty;
        var sscc = !string.IsNullOrEmpty(request.Sscc18) ? request.Sscc18 : $"(00)0085000{new Random().Next(10000000, 99999999)}00000000";
        var zip = !string.IsNullOrEmpty(request.DestinationZip) ? request.DestinationZip : "421302";
        var sku = !string.IsNullOrEmpty(request.SkuCode) ? request.SkuCode : "SKU-GENERIC";
        var lot = !string.IsNullOrEmpty(request.LotNumber) ? request.LotNumber : "LOT-DEF";

        zpl = zpl.Replace("(00)008500012345678901", sscc)
                 .Replace("001085000123456780", sscc)
                 .Replace("420421302", $"420{zip}")
                 .Replace("SKU-GENERIC", sku)
                 .Replace("LOT202610A", lot);

        return new ComplianceLabelRenderResultDto
        {
            RuleCode = matched.RuleCode,
            FormatType = matched.FormatType,
            TemplateCode = matched.TemplateCode,
            BarcodeSymbology = matched.BarcodeSymbology,
            RenderedZpl = zpl,
            Message = $"Rendered compliant label using {matched.RuleName} ({matched.FormatType})."
        };
    }'''

norm_text = text.replace('\r\n', '\n')
norm_target = target.replace('\r\n', '\n')
norm_replacement = replacement.replace('\r\n', '\n')

if norm_target in norm_text:
    new_text = norm_text.replace(norm_target, norm_replacement)
    if '\r\n' in text:
        new_text = new_text.replace('\n', '\r\n')
    with open(path, 'w', encoding='utf-8') as f:
        f.write(new_text)
    print("SUCCESS: Updated OutboundService.cs")
else:
    print("ERROR: Target block not found in OutboundService.cs")

