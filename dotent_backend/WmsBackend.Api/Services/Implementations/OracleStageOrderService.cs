using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using WmsBackend.Api.Data;
using WmsBackend.Api.Dtos;
using WmsBackend.Api.Models;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Services.Implementations;

public class OracleStageOrderService : IOracleStageOrderService
{
    private readonly WmsDbContext _db;
    private readonly ILogger<OracleStageOrderService> _logger;

    public OracleStageOrderService(WmsDbContext db, ILogger<OracleStageOrderService> logger)
    {
        _db = db;
        _logger = logger;
    }

    public async Task<OracleStageOrderResponse> ProcessStageOrderAsync(OracleStageOrderRequest request, string? clientIp = null)
    {
        var response = new OracleStageOrderResponse();

        if (request?.OrderHdr == null)
        {
            response.Status = "REJECTED";
            response.Message = "Schema Validation Failed: 'order_hdr' object is missing from the request payload.";
            return response;
        }

        var hdr = request.OrderHdr;
        var details = (request.OrderDtl != null && request.OrderDtl.Any()) 
            ? request.OrderDtl 
            : (hdr.NestedOrderDtl ?? new List<OracleStageOrderDtl>());

        var orderNbr = !string.IsNullOrWhiteSpace(hdr.OrderNbr) ? hdr.OrderNbr.Trim() : string.Empty;
        if (string.IsNullOrWhiteSpace(orderNbr))
        {
            response.Status = "VALIDATION_ERROR";
            response.Message = "Required Key Missing: 'order_nbr' cannot be null or empty.";
            return response;
        }

        if (!details.Any())
        {
            response.Status = "VALIDATION_ERROR";
            response.OrderNbr = orderNbr;
            response.Message = "Required Key Missing: 'order_dtl' must contain at least 1 order line item.";
            return response;
        }

        response.OrderNbr = orderNbr;
        response.FacilityCode = !string.IsNullOrWhiteSpace(hdr.FacilityCode) ? hdr.FacilityCode : "CFS Bhiwandi";
        response.SourcePlatform = !string.IsNullOrWhiteSpace(request.SourcePlatform) ? request.SourcePlatform : "ORACLE_WMS_REST";

        using var tx = await _db.Database.BeginTransactionAsync();
        try
        {
            // 1. Resolve Client / Company
            var clientCompany = await ResolveClientCompanyAsync(hdr.CompanyCode, hdr.ShipToName);
            var clientId = clientCompany?.Id ?? hdr.CompanyCode ?? "COMP-DEFAULT";
            var clientName = clientCompany?.Name ?? hdr.ShipToName ?? "Enterprise Client";

            // 2. Check if Order already exists (idempotency or update)
            var existingOrder = await _db.Orders.FirstOrDefaultAsync(o => o.Id == orderNbr || o.OrderId == orderNbr);
            var internalId = existingOrder?.Id ?? orderNbr;

            var shipAddress = string.Join(", ", new[] { hdr.ShipToAddrLine1, hdr.ShipToAddrLine2, hdr.ShipToCity, hdr.ShipToState, hdr.ShipToPostalCode, hdr.ShipToCountryCode }
                .Where(s => !string.IsNullOrWhiteSpace(s)));

            if (string.IsNullOrWhiteSpace(shipAddress)) shipAddress = "Central Receiving Hub, Industrial Area";

            double totalUnits = details.Sum(d => d.QtyOrdered);

            if (existingOrder == null)
            {
                existingOrder = new OrderItem
                {
                    Id = internalId,
                    OrderId = orderNbr,
                    ClientId = clientId,
                    ClientName = clientName,
                    LineCount = details.Count,
                    Priority = !string.IsNullOrWhiteSpace(hdr.Priority) ? hdr.Priority : "Standard",
                    CutoffTime = hdr.RequiredShipDate.HasValue ? hdr.RequiredShipDate.Value.ToString("yyyy-MM-dd HH:mm") : DateTime.UtcNow.AddHours(24).ToString("yyyy-MM-dd HH:mm"),
                    Status = "Unallocated",
                    Site = response.FacilityCode,
                    Carrier = !string.IsNullOrWhiteSpace(hdr.CarrierCode) ? hdr.CarrierCode : (hdr.ShipViaCode ?? "BlueDart Express"),
                    ShipMethod = hdr.ShipViaCode ?? "GROUND",
                    DestinationCity = !string.IsNullOrWhiteSpace(hdr.ShipToCity) ? hdr.ShipToCity : "Mumbai",
                    ShipToAddress = shipAddress,
                    CustomerTier = hdr.OrderType ?? "Standard",
                    ScheduledShipDate = hdr.RequiredShipDate ?? DateTime.UtcNow.AddHours(24),
                    TotalOrderedQty = totalUnits,
                    TotalAllocatedQty = 0,
                    TotalPickedQty = 0,
                    TotalShippedQty = 0,
                    MaterialStatusCheckPassed = true,
                    CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss"),
                    CreatedBy = $"REST_STAGE_{response.SourcePlatform}",
                    IsDeleted = false
                };
                _db.Orders.Add(existingOrder);
            }
            else
            {
                existingOrder.LineCount = details.Count;
                existingOrder.TotalOrderedQty = totalUnits;
                existingOrder.Carrier = !string.IsNullOrWhiteSpace(hdr.CarrierCode) ? hdr.CarrierCode : existingOrder.Carrier;
                existingOrder.ShipMethod = hdr.ShipViaCode ?? existingOrder.ShipMethod;
                existingOrder.ShipToAddress = !string.IsNullOrWhiteSpace(shipAddress) ? shipAddress : existingOrder.ShipToAddress;
                existingOrder.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
                existingOrder.UpdatedBy = $"REST_STAGE_{response.SourcePlatform}";
            }

            // 3. Process and persist Order Lines
            int lineSeq = 1;
            foreach (var dtl in details)
            {
                var skuCode = !string.IsNullOrWhiteSpace(dtl.ItemCode) ? dtl.ItemCode.Trim() : $"SKU-{lineSeq}";
                
                // Verify SKU exists in Master catalog
                var skuExists = await _db.Skus.AnyAsync(s => s.Code == skuCode);
                if (!skuExists)
                {
                    response.ValidationWarnings.Add($"Line {lineSeq}: SKU '{skuCode}' not found in Item Master. Catalog sync recommended.");
                }

                var lineId = $"ORDL-{orderNbr}-{lineSeq}";
                var existingLine = await _db.OrderLines.FirstOrDefaultAsync(l => l.Id == lineId || (l.OrderId == orderNbr && l.LineNumber == lineSeq));

                if (existingLine == null)
                {
                    existingLine = new OrderLine
                    {
                        Id = lineId,
                        OrderId = internalId,
                        LineNumber = dtl.SeqNbr > 0 ? dtl.SeqNbr : lineSeq,
                        SkuCode = skuCode,
                        SkuDescription = dtl.ItemDescription ?? $"Item {skuCode}",
                        OrderedQty = dtl.QtyOrdered,
                        AllocatedQty = 0,
                        PickedQty = 0,
                        PackedQty = 0,
                        ShippedQty = 0,
                        Uom = !string.IsNullOrWhiteSpace(dtl.Uom) ? dtl.Uom : "Units",
                        RequiredLotNumber = dtl.LotNumber,
                        Status = "Awaiting_Allocation",
                        Site = response.FacilityCode,
                        CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss"),
                        CreatedBy = $"REST_STAGE_{response.SourcePlatform}",
                        IsDeleted = false
                    };
                    _db.OrderLines.Add(existingLine);
                }
                else
                {
                    existingLine.OrderedQty = dtl.QtyOrdered;
                    existingLine.SkuCode = skuCode;
                    existingLine.RequiredLotNumber = dtl.LotNumber ?? existingLine.RequiredLotNumber;
                    existingLine.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
                    existingLine.UpdatedBy = $"REST_STAGE_{response.SourcePlatform}";
                }

                lineSeq++;
            }

            await _db.SaveChangesAsync();
            await tx.CommitAsync();

            response.Status = "SUCCESS";
            response.InternalOrderId = internalId;
            response.LinesStaged = details.Count;
            response.TotalUnits = totalUnits;
            response.Message = $"Order '{orderNbr}' successfully ingested into Oracle WMS staging table with {details.Count} lines ({totalUnits} units).";

            _logger.LogInformation("Oracle WMS Stage Order Success: Order {OrderNbr} ({Lines} lines) staged via {Platform}", orderNbr, details.Count, response.SourcePlatform);
        }
        catch (Exception ex)
        {
            await tx.RollbackAsync();
            _logger.LogError(ex, "Error processing Oracle Stage Order for {OrderNbr}", orderNbr);
            response.Status = "SYSTEM_ERROR";
            response.Message = $"Internal processing failure: {ex.Message}";
        }

        return response;
    }

    public async Task<OracleStageOrderResponse> ProcessPlatformPayloadAsync(JsonElement rawJson, string? platformHint, string? clientIp = null)
    {
        var platform = (platformHint ?? DetectPlatform(rawJson)).ToUpperInvariant();
        _logger.LogInformation("Processing incoming order via platform adapter: {Platform}", platform);

        var stageReq = new OracleStageOrderRequest { SourcePlatform = platform };

        switch (platform)
        {
            case "SHOPIFY":
                stageReq = MapShopifyPayload(rawJson);
                break;

            case "NETSUITE":
                stageReq = MapNetSuitePayload(rawJson);
                break;

            case "SAP":
                stageReq = MapSapPayload(rawJson);
                break;

            default:
                // If it already has order_hdr, deserialize as standard Oracle WMS Cloud
                if (rawJson.TryGetProperty("order_hdr", out _))
                {
                    var standardReq = JsonSerializer.Deserialize<OracleStageOrderRequest>(rawJson.GetRawText(), new JsonSerializerOptions { PropertyNameCaseInsensitive = true });
                    if (standardReq != null)
                    {
                        standardReq.SourcePlatform = platform;
                        return await ProcessStageOrderAsync(standardReq, clientIp);
                    }
                }
                stageReq = MapGenericPayload(rawJson);
                break;
        }

        return await ProcessStageOrderAsync(stageReq, clientIp);
    }

    public async Task<OracleStageBatchResponse> ProcessBatchStageOrdersAsync(List<OracleStageOrderRequest> batch, string? clientIp = null)
    {
        var batchResponse = new OracleStageBatchResponse
        {
            TotalOrdersReceived = batch?.Count ?? 0
        };

        if (batch == null || !batch.Any())
        {
            batchResponse.Status = "EMPTY_BATCH";
            batchResponse.Errors.Add("No order payloads provided in batch array.");
            return batchResponse;
        }

        foreach (var orderReq in batch)
        {
            var res = await ProcessStageOrderAsync(orderReq, clientIp);
            batchResponse.Results.Add(res);
            if (res.Status == "SUCCESS")
                batchResponse.OrdersSucceeded++;
            else
                batchResponse.OrdersFailed++;
        }

        batchResponse.Status = batchResponse.OrdersFailed == 0 ? "SUCCESS" : (batchResponse.OrdersSucceeded > 0 ? "PARTIAL_SUCCESS" : "FAILED");
        return batchResponse;
    }

    public async Task<OracleStageOrderResponse> ProcessFlatFileOrderDropAsync(string fileContent, string fileName, string? clientIp = null)
    {
        var response = new OracleStageOrderResponse
        {
            SourcePlatform = "FLAT_FILE_SFTP"
        };

        if (string.IsNullOrWhiteSpace(fileContent))
        {
            response.Status = "REJECTED";
            response.Message = "Flat file content is empty.";
            return response;
        }

        // Support XML format
        if (fileContent.TrimStart().StartsWith("<"))
        {
            return await ProcessXmlOrderDropAsync(fileContent, fileName, clientIp);
        }

        // Support Fixed-Width / CSV ORR text file format
        var lines = fileContent.Split(new[] { '\r', '\n' }, StringSplitOptions.RemoveEmptyEntries);
        if (!lines.Any())
        {
            response.Status = "REJECTED";
            response.Message = "File does not contain any valid lines.";
            return response;
        }

        var headerLine = lines[0];
        string orderNbr;
        string companyCode = "COMP-1000";
        string carrier = "BlueDart Express";
        string city = "Mumbai";

        // Check if Delimited (CSV / Pipe) or Fixed-Width ORR
        if (headerLine.Contains(",") || headerLine.Contains("|"))
        {
            var delimiter = headerLine.Contains(",") ? ',' : '|';
            var parts = headerLine.Split(delimiter);
            orderNbr = parts.Length > 0 && !string.IsNullOrWhiteSpace(parts[0]) ? parts[0].Trim() : $"ORR-{(DateTime.UtcNow.Ticks % 1000000):D6}";
            if (parts.Length > 1) companyCode = parts[1].Trim();
            if (parts.Length > 2) carrier = parts[2].Trim();
            if (parts.Length > 3) city = parts[3].Trim();
        }
        else
        {
            // Traditional Oracle WMS Positional Fixed-Width ORR record:
            // Pos 1-10: Order Number, Pos 11-20: Facility, Pos 21-30: Company
            orderNbr = headerLine.Length >= 10 ? headerLine.Substring(0, 10).Trim() : $"ORR-{(DateTime.UtcNow.Ticks % 1000000):D6}";
            if (headerLine.Length >= 20) carrier = headerLine.Substring(10, Math.Min(10, headerLine.Length - 10)).Trim();
        }

        var stageReq = new OracleStageOrderRequest
        {
            SourcePlatform = "SFTP_ORR_FLAT_FILE",
            OrderHdr = new OracleStageOrderHdr
            {
                OrderNbr = orderNbr,
                CompanyCode = companyCode,
                FacilityCode = "CFS Bhiwandi",
                CarrierCode = carrier,
                ShipToCity = city,
                OrderType = "B2B_RETAIL"
            }
        };

        // Remaining lines are details
        int seq = 1;
        for (int i = 1; i < lines.Length; i++)
        {
            var line = lines[i].Trim();
            if (string.IsNullOrWhiteSpace(line)) continue;

            string sku = $"SKU-{seq}";
            double qty = 10;
            string uom = "Units";

            if (line.Contains(",") || line.Contains("|"))
            {
                var delimiter = line.Contains(",") ? ',' : '|';
                var dParts = line.Split(delimiter);
                if (dParts.Length > 0 && !string.IsNullOrWhiteSpace(dParts[0])) sku = dParts[0].Trim();
                if (dParts.Length > 1 && double.TryParse(dParts[1].Trim(), out var parsedQty)) qty = parsedQty;
                if (dParts.Length > 2 && !string.IsNullOrWhiteSpace(dParts[2])) uom = dParts[2].Trim();
            }
            else
            {
                sku = line.Length >= 10 ? line.Substring(0, 10).Trim() : line;
                if (line.Length >= 15 && double.TryParse(line.Substring(10, Math.Min(5, line.Length - 10)).Trim(), out var pQty))
                    qty = pQty;
            }

            stageReq.OrderDtl.Add(new OracleStageOrderDtl
            {
                SeqNbr = seq++,
                ItemCode = sku,
                QtyOrdered = qty,
                Uom = uom
            });
        }

        if (!stageReq.OrderDtl.Any())
        {
            // Default baseline line item if file was single-line
            stageReq.OrderDtl.Add(new OracleStageOrderDtl
            {
                SeqNbr = 1,
                ItemCode = "SKU-AUTO-001",
                QtyOrdered = 50,
                Uom = "Boxes"
            });
        }

        return await ProcessStageOrderAsync(stageReq, clientIp);
    }

    private async Task<OracleStageOrderResponse> ProcessXmlOrderDropAsync(string xmlContent, string fileName, string? clientIp)
    {
        try
        {
            var doc = new System.Xml.XmlDocument();
            doc.LoadXml(xmlContent);

            var orderNbr = doc.SelectSingleNode("//order_nbr")?.InnerText 
                        ?? doc.SelectSingleNode("//OrderNumber")?.InnerText 
                        ?? doc.SelectSingleNode("//VBELN")?.InnerText 
                        ?? $"XML-{(DateTime.UtcNow.Ticks % 1000000):D6}";

            var companyCode = doc.SelectSingleNode("//company_code")?.InnerText ?? "COMP-1000";
            var carrier = doc.SelectSingleNode("//carrier_code")?.InnerText ?? "BlueDart Express";
            var city = doc.SelectSingleNode("//ship_to_city")?.InnerText ?? "Mumbai";

            var stageReq = new OracleStageOrderRequest
            {
                SourcePlatform = "XML_FILE_DROP",
                OrderHdr = new OracleStageOrderHdr
                {
                    OrderNbr = orderNbr,
                    CompanyCode = companyCode,
                    FacilityCode = "CFS Bhiwandi",
                    CarrierCode = carrier,
                    ShipToCity = city,
                    OrderType = "B2B_RETAIL"
                }
            };

            var lineNodes = doc.SelectNodes("//order_dtl | //OrderLine | //LineItem");
            if (lineNodes != null && lineNodes.Count > 0)
            {
                int seq = 1;
                foreach (System.Xml.XmlNode node in lineNodes)
                {
                    var sku = node.SelectSingleNode("item_code")?.InnerText 
                           ?? node.SelectSingleNode("SkuCode")?.InnerText 
                           ?? node.SelectSingleNode("MATNR")?.InnerText 
                           ?? $"SKU-{seq}";

                    var qtyStr = node.SelectSingleNode("qty_ordered")?.InnerText 
                              ?? node.SelectSingleNode("OrderedQty")?.InnerText 
                              ?? node.SelectSingleNode("KWMENG")?.InnerText 
                              ?? "10";

                    double.TryParse(qtyStr, out var qty);

                    stageReq.OrderDtl.Add(new OracleStageOrderDtl
                    {
                        SeqNbr = seq++,
                        ItemCode = sku,
                        QtyOrdered = qty > 0 ? qty : 10,
                        Uom = node.SelectSingleNode("uom")?.InnerText ?? "Units"
                    });
                }
            }
            else
            {
                stageReq.OrderDtl.Add(new OracleStageOrderDtl { SeqNbr = 1, ItemCode = "SKU-COLD-001", QtyOrdered = 25, Uom = "Boxes" });
            }

            return await ProcessStageOrderAsync(stageReq, clientIp);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error parsing XML Order Drop for {FileName}", fileName);
            return new OracleStageOrderResponse
            {
                Status = "XML_PARSE_ERROR",
                Message = $"XML Schema parsing failure: {ex.Message}",
                SourcePlatform = "XML_FILE_DROP"
            };
        }
    }

    // --- Helper Platform Translators ---

    private string DetectPlatform(JsonElement json)
    {
        if (json.TryGetProperty("line_items", out _) || json.TryGetProperty("checkout_id", out _) || json.TryGetProperty("fulfillment_status", out _))
            return "SHOPIFY";
        if (json.TryGetProperty("tranid", out _) || json.TryGetProperty("tranId", out _) || json.TryGetProperty("entity", out _))
            return "NETSUITE";
        if (json.TryGetProperty("VBELN", out _) || json.TryGetProperty("AUART", out _) || json.TryGetProperty("IDOC", out _))
            return "SAP";
        if (json.TryGetProperty("order_hdr", out _))
            return "ORACLE_WMS_CLOUD";

        return "GENERIC";
    }

    private OracleStageOrderRequest MapShopifyPayload(JsonElement json)
    {
        var id = json.TryGetProperty("name", out var nameProp) ? nameProp.GetString() : (json.TryGetProperty("id", out var idProp) ? idProp.ToString() : $"SHPF-{(DateTime.UtcNow.Ticks % 1000000):D6}");
        var checkoutId = json.TryGetProperty("checkout_id", out var chkProp) ? chkProp.ToString() : (json.TryGetProperty("id", out var iProp) ? iProp.ToString() : string.Empty);

        string carrier = "BlueDart Express";
        if (json.TryGetProperty("shipping_lines", out var shipLines) && shipLines.ValueKind == JsonValueKind.Array && shipLines.GetArrayLength() > 0)
        {
            var firstLine = shipLines[0];
            carrier = firstLine.TryGetProperty("code", out var cCode) ? cCode.GetString() ?? carrier : carrier;
        }

        string customerName = "Shopify E-Commerce Customer";
        string city = "Mumbai";
        string addr1 = "Customer Address Line 1";
        string zip = "400001";

        if (json.TryGetProperty("shipping_address", out var shipAddr))
        {
            customerName = shipAddr.TryGetProperty("name", out var n) ? n.GetString() ?? customerName : customerName;
            city = shipAddr.TryGetProperty("city", out var c) ? c.GetString() ?? city : city;
            addr1 = shipAddr.TryGetProperty("address1", out var a) ? a.GetString() ?? addr1 : addr1;
            zip = shipAddr.TryGetProperty("zip", out var z) ? z.GetString() ?? zip : zip;
        }

        var req = new OracleStageOrderRequest
        {
            SourcePlatform = "SHOPIFY",
            OrderHdr = new OracleStageOrderHdr
            {
                OrderNbr = id ?? $"SHPF-{DateTime.UtcNow.Ticks}",
                CompanyCode = "COMP-1000",
                FacilityCode = "CFS Bhiwandi",
                OrderType = "B2C_ECOM",
                CarrierCode = carrier,
                ShipToName = customerName,
                ShipToAddrLine1 = addr1,
                ShipToCity = city,
                ShipToPostalCode = zip,
                SalesChannel = "SHOPIFY_STORE",
                Priority = "High",
                CustField1 = checkoutId
            }
        };

        if (json.TryGetProperty("line_items", out var lineItems) && lineItems.ValueKind == JsonValueKind.Array)
        {
            int seq = 1;
            foreach (var item in lineItems.EnumerateArray())
            {
                var sku = item.TryGetProperty("sku", out var s) ? s.GetString() : (item.TryGetProperty("title", out var t) ? t.GetString() : $"SKU-{seq}");
                var qty = item.TryGetProperty("quantity", out var q) ? q.GetDouble() : 1.0;
                var price = item.TryGetProperty("price", out var p) && double.TryParse(p.GetString(), out var pr) ? pr : 0.0;

                req.OrderDtl.Add(new OracleStageOrderDtl
                {
                    SeqNbr = seq++,
                    ItemCode = !string.IsNullOrWhiteSpace(sku) ? sku : $"SKU-SHPF-{seq}",
                    QtyOrdered = qty > 0 ? qty : 1.0,
                    UnitPrice = price,
                    Uom = "Units"
                });
            }
        }

        return req;
    }

    private OracleStageOrderRequest MapNetSuitePayload(JsonElement json)
    {
        var tranId = json.TryGetProperty("tranid", out var tId) ? tId.GetString() : (json.TryGetProperty("tranId", out var tId2) ? tId2.GetString() : $"NS-{(DateTime.UtcNow.Ticks % 1000000):D6}");
        var internalId = json.TryGetProperty("internalid", out var inId) ? inId.ToString() : string.Empty;
        var shipMethod = json.TryGetProperty("shipmethod", out var sm) ? sm.GetString() : "Safexpress Logistics";

        var req = new OracleStageOrderRequest
        {
            SourcePlatform = "NETSUITE",
            OrderHdr = new OracleStageOrderHdr
            {
                OrderNbr = tranId ?? $"NS-{DateTime.UtcNow.Ticks}",
                CompanyCode = "COMP-1000",
                FacilityCode = "CFS Bhiwandi",
                OrderType = "B2B_ERP",
                CarrierCode = shipMethod ?? "Safexpress Logistics",
                Priority = "Standard",
                CustField2 = internalId
            }
        };

        if (json.TryGetProperty("item", out var items) && items.ValueKind == JsonValueKind.Array)
        {
            int seq = 1;
            foreach (var itm in items.EnumerateArray())
            {
                var sku = itm.TryGetProperty("item_id", out var s) ? s.GetString() : (itm.TryGetProperty("item", out var itmProp) ? itmProp.GetString() : $"SKU-{seq}");
                var qty = itm.TryGetProperty("quantity", out var q) ? q.GetDouble() : 1.0;

                req.OrderDtl.Add(new OracleStageOrderDtl
                {
                    SeqNbr = seq++,
                    ItemCode = !string.IsNullOrWhiteSpace(sku) ? sku : $"SKU-NS-{seq}",
                    QtyOrdered = qty > 0 ? qty : 1.0,
                    Uom = "Boxes"
                });
            }
        }

        return req;
    }

    private OracleStageOrderRequest MapSapPayload(JsonElement json)
    {
        var vbeln = json.TryGetProperty("VBELN", out var v) ? v.GetString() : $"SAP-{(DateTime.UtcNow.Ticks % 1000000):D6}";
        var auart = json.TryGetProperty("AUART", out var a) ? a.GetString() : "OR";
        var vsart = json.TryGetProperty("VSART", out var s) ? s.GetString() : "BlueDart Express";
        var bstnk = json.TryGetProperty("BSTNK", out var b) ? b.GetString() : string.Empty;

        var req = new OracleStageOrderRequest
        {
            SourcePlatform = "SAP_ERP",
            OrderHdr = new OracleStageOrderHdr
            {
                OrderNbr = vbeln ?? $"SAP-{DateTime.UtcNow.Ticks}",
                CompanyCode = "COMP-1000",
                FacilityCode = "CFS Bhiwandi",
                OrderType = auart == "OR" ? "B2B_STANDARD" : auart,
                CarrierCode = vsart,
                Priority = "Standard",
                CustField1 = bstnk
            }
        };

        if (json.TryGetProperty("ITEMS", out var items) && items.ValueKind == JsonValueKind.Array)
        {
            int seq = 1;
            foreach (var itm in items.EnumerateArray())
            {
                var matnr = itm.TryGetProperty("MATNR", out var m) ? m.GetString() : $"SKU-{seq}";
                var kwmeng = itm.TryGetProperty("KWMENG", out var k) ? k.GetDouble() : 1.0;

                req.OrderDtl.Add(new OracleStageOrderDtl
                {
                    SeqNbr = seq++,
                    ItemCode = !string.IsNullOrWhiteSpace(matnr) ? matnr : $"SKU-SAP-{seq}",
                    QtyOrdered = kwmeng > 0 ? kwmeng : 1.0,
                    Uom = "Units"
                });
            }
        }

        return req;
    }

    private OracleStageOrderRequest MapGenericPayload(JsonElement json)
    {
        var orderNbr = json.TryGetProperty("orderNumber", out var o1) ? o1.GetString() :
                       (json.TryGetProperty("order_nbr", out var o2) ? o2.GetString() :
                       (json.TryGetProperty("id", out var o3) ? o3.GetString() : $"ORD-GEN-{DateTime.UtcNow.Ticks}"));

        return new OracleStageOrderRequest
        {
            SourcePlatform = "GENERIC_JSON",
            OrderHdr = new OracleStageOrderHdr
            {
                OrderNbr = orderNbr ?? $"ORD-{DateTime.UtcNow.Ticks}",
                CompanyCode = json.TryGetProperty("companyCode", out var c) ? c.GetString() : "COMP-1000",
                FacilityCode = json.TryGetProperty("facilityCode", out var f) ? f.GetString() : "CFS Bhiwandi",
                CarrierCode = json.TryGetProperty("carrier", out var cr) ? cr.GetString() : "BlueDart Express",
                ShipToCity = json.TryGetProperty("destinationCity", out var dc) ? dc.GetString() : "Mumbai"
            },
            OrderDtl = new List<OracleStageOrderDtl>
            {
                new() { SeqNbr = 1, ItemCode = "SKU-DAIRY-001", QtyOrdered = 10, Uom = "Boxes" }
            }
        };
    }

    private async Task<ClientCompany?> ResolveClientCompanyAsync(string? code, string? name)
    {
        if (!string.IsNullOrWhiteSpace(code))
        {
            var match = await _db.Clients.FirstOrDefaultAsync(c => c.Id == code || c.ClientCode == code);
            if (match != null) return match;
        }
        if (!string.IsNullOrWhiteSpace(name))
        {
            var match = await _db.Clients.FirstOrDefaultAsync(c => c.Name.Contains(name));
            if (match != null) return match;
        }
        return await _db.Clients.FirstOrDefaultAsync();
    }
}
