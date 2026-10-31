using System.Text.Json.Serialization;

namespace WmsBackend.Api.Dtos;

/// <summary>
/// Root container representing the Oracle WMS Cloud Stage Order REST API payload (/wms/api/v2/stage_order/)
/// </summary>
public class OracleStageOrderRequest
{
    [JsonPropertyName("order_hdr")]
    public OracleStageOrderHdr? OrderHdr { get; set; }

    [JsonPropertyName("order_dtl")]
    public List<OracleStageOrderDtl> OrderDtl { get; set; } = new();

    // Optional metadata to indicate source integration platform
    [JsonPropertyName("source_platform")]
    public string? SourcePlatform { get; set; } // "SHOPIFY", "NETSUITE", "SAP", "FUSION_OMS", "GENERIC"
}

/// <summary>
/// Oracle WMS Cloud Order Header entity
/// </summary>
public class OracleStageOrderHdr
{
    [JsonPropertyName("order_nbr")]
    public string OrderNbr { get; set; } = string.Empty;

    [JsonPropertyName("company_code")]
    public string? CompanyCode { get; set; }

    [JsonPropertyName("facility_code")]
    public string? FacilityCode { get; set; }

    [JsonPropertyName("order_type")]
    public string? OrderType { get; set; } = "B2C_STANDARD"; // B2C_STANDARD, B2B_RETAIL, EXPEDITE, RMA

    [JsonPropertyName("ship_to_name")]
    public string? ShipToName { get; set; }

    [JsonPropertyName("ship_to_addr_line1")]
    public string? ShipToAddrLine1 { get; set; }

    [JsonPropertyName("ship_to_addr_line2")]
    public string? ShipToAddrLine2 { get; set; }

    [JsonPropertyName("ship_to_city")]
    public string? ShipToCity { get; set; }

    [JsonPropertyName("ship_to_state")]
    public string? ShipToState { get; set; }

    [JsonPropertyName("ship_to_postal_code")]
    public string? ShipToPostalCode { get; set; }

    [JsonPropertyName("ship_to_country_code")]
    public string? ShipToCountryCode { get; set; } = "IN";

    [JsonPropertyName("carrier_code")]
    public string? CarrierCode { get; set; }

    [JsonPropertyName("ship_via_code")]
    public string? ShipViaCode { get; set; }

    [JsonPropertyName("priority")]
    public string? Priority { get; set; } = "Standard";

    [JsonPropertyName("sales_channel")]
    public string? SalesChannel { get; set; }

    [JsonPropertyName("required_ship_date")]
    public DateTime? RequiredShipDate { get; set; }

    [JsonPropertyName("cancel_date")]
    public DateTime? CancelDate { get; set; }

    [JsonPropertyName("gift_message")]
    public string? GiftMessage { get; set; }

    [JsonPropertyName("special_instructions")]
    public string? SpecialInstructions { get; set; }

    // Nested line items if sent inside header (alternative Oracle WMS schema structure)
    [JsonPropertyName("order_dtl")]
    public List<OracleStageOrderDtl>? NestedOrderDtl { get; set; }

    // Standard Oracle WMS Cloud Custom Fields
    [JsonPropertyName("cust_field_1")]
    public string? CustField1 { get; set; } // E.g., Shopify Order ID, SAP Customer PO (BSTNK)

    [JsonPropertyName("cust_field_2")]
    public string? CustField2 { get; set; } // E.g., NetSuite Internal ID

    [JsonPropertyName("cust_field_3")]
    public string? CustField3 { get; set; }

    [JsonPropertyName("cust_field_4")]
    public string? CustField4 { get; set; }

    [JsonPropertyName("cust_field_5")]
    public string? CustField5 { get; set; }
}

/// <summary>
/// Oracle WMS Cloud Order Detail / Line item
/// </summary>
public class OracleStageOrderDtl
{
    [JsonPropertyName("seq_nbr")]
    public int SeqNbr { get; set; } = 1;

    [JsonPropertyName("item_code")]
    public string ItemCode { get; set; } = string.Empty;

    [JsonPropertyName("item_description")]
    public string? ItemDescription { get; set; }

    [JsonPropertyName("qty_ordered")]
    public double QtyOrdered { get; set; }

    [JsonPropertyName("uom")]
    public string? Uom { get; set; } = "Units";

    [JsonPropertyName("unit_price")]
    public double? UnitPrice { get; set; }

    [JsonPropertyName("inventory_status_to_pick")]
    public string? InventoryStatusToPick { get; set; } = "AVAILABLE";

    [JsonPropertyName("lot_number")]
    public string? LotNumber { get; set; }

    [JsonPropertyName("cust_field_1")]
    public string? CustField1 { get; set; }

    [JsonPropertyName("cust_field_2")]
    public string? CustField2 { get; set; }
}

/// <summary>
/// Response payload for Oracle Stage Order REST API
/// </summary>
public class OracleStageOrderResponse
{
    [JsonPropertyName("status")]
    public string Status { get; set; } = "SUCCESS"; // SUCCESS, VALIDATION_ERROR, REJECTED

    [JsonPropertyName("message")]
    public string Message { get; set; } = string.Empty;

    [JsonPropertyName("order_nbr")]
    public string OrderNbr { get; set; } = string.Empty;

    [JsonPropertyName("internal_order_id")]
    public string InternalOrderId { get; set; } = string.Empty;

    [JsonPropertyName("lines_staged")]
    public int LinesStaged { get; set; }

    [JsonPropertyName("total_units")]
    public double TotalUnits { get; set; }

    [JsonPropertyName("facility_code")]
    public string FacilityCode { get; set; } = string.Empty;

    [JsonPropertyName("source_platform")]
    public string SourcePlatform { get; set; } = "ORACLE_WMS_REST";

    [JsonPropertyName("validation_warnings")]
    public List<string> ValidationWarnings { get; set; } = new();
}

/// <summary>
/// Batch stage response
/// </summary>
public class OracleStageBatchResponse
{
    [JsonPropertyName("status")]
    public string Status { get; set; } = "SUCCESS";

    [JsonPropertyName("total_orders_received")]
    public int TotalOrdersReceived { get; set; }

    [JsonPropertyName("orders_succeeded")]
    public int OrdersSucceeded { get; set; }

    [JsonPropertyName("orders_failed")]
    public int OrdersFailed { get; set; }

    [JsonPropertyName("results")]
    public List<OracleStageOrderResponse> Results { get; set; } = new();

    [JsonPropertyName("errors")]
    public List<string> Errors { get; set; } = new();
}
