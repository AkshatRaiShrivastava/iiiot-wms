using System.Text;
using WmsBackend.Api.Models;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Services.Implementations
{
    public class HtmlEmailTemplateEngine : IEmailTemplateEngine
    {
        public string RenderGrnReceiptHtml(GrnItem grn, ClientCompany? client)
        {
            var supplierName = client?.Name ?? grn.SupplierName ?? "Valued Supplier";
            var damagedCount = grn.LineItems?.Sum(i => i.DamagedQty ?? 0) ?? 0;
            var varianceCount = (grn.ReceivedQty) - (grn.ExpectedQty);
            var varianceBadge = varianceCount == 0 
                ? "<span style='background:#000000;color:#FFFFFF;padding:3px 8px;border-radius:4px;font-size:11px;font-weight:bold;'>✓ Exact Match</span>"
                : varianceCount < 0 
                    ? $"<span style='background:#71717A;color:#FFFFFF;padding:3px 8px;border-radius:4px;font-size:11px;font-weight:bold;'>⚠ Shortage ({varianceCount})</span>"
                    : $"<span style='background:#27272A;color:#FFFFFF;padding:3px 8px;border-radius:4px;font-size:11px;font-weight:bold;'>⚠ Excess (+{varianceCount})</span>";

            var rowsHtml = new StringBuilder();
            if (grn.LineItems != null && grn.LineItems.Count > 0)
            {
                int index = 1;
                foreach (var line in grn.LineItems)
                {
                    var lineDamaged = (line.DamagedQty ?? 0) > 0 
                        ? $"<strong style='color:#000000;'>⚠ {line.DamagedQty}</strong>" 
                        : "<span style='color:#71717A;'>0</span>";

                    rowsHtml.Append($@"
                    <tr style='border-bottom: 1px solid #E4E4E7; font-size: 12px;'>
                        <td style='padding: 8px; text-align: center; font-weight: bold;'>#{index++}</td>
                        <td style='padding: 8px; font-family: monospace; font-weight: bold;'>{line.SkuCode}</td>
                        <td style='padding: 8px;'>{line.Description}</td>
                        <td style='padding: 8px; text-align: center;'>{line.ExpectedQty}</td>
                        <td style='padding: 8px; text-align: center; font-weight: bold;'>{line.ReceivedQty}</td>
                        <td style='padding: 8px; text-align: center;'>{line.ConversionFactor ?? 25} / PLT</td>
                        <td style='padding: 8px; text-align: center;'>{lineDamaged}</td>
                        <td style='padding: 8px; font-family: monospace;'>{line.Lot}</td>
                        <td style='padding: 8px; text-align: center;'>{line.Expiry}</td>
                    </tr>");
                }
            }
            else
            {
                rowsHtml.Append("<tr><td colspan='9' style='text-align:center;padding:12px;color:#71717A;'>No line items recorded.</td></tr>");
            }

            var bodyContent = $@"
            <div style='margin-bottom: 20px;'>
                <p style='font-size: 14px; margin-top: 0;'>Dear <strong>{supplierName}</strong>,</p>
                <p style='font-size: 13px; color: #27272A; line-height: 1.5;'>
                    Your shipment receipt has been officially verified and logged into our Warehouse Management System at <strong>{grn.Site}</strong>. 
                    Below is the verified Goods Receipt Note (GRN) manifest and intake breakdown.
                </p>
            </div>

            <!-- Header Info Cards -->
            <table style='width: 100%; border-collapse: collapse; margin-bottom: 20px; background: #F4F4F5; border-radius: 6px; border: 1px solid #E4E4E7;'>
                <tr>
                    <td style='padding: 12px; font-size: 12px; width: 33%;'>
                        <span style='color: #71717A; text-transform: uppercase; font-size: 10px; font-weight: bold;'>GRN Number</span><br/>
                        <strong style='font-size: 14px; color: #000000;'>{grn.GrnNumber}</strong>
                    </td>
                    <td style='padding: 12px; font-size: 12px; width: 33%;'>
                        <span style='color: #71717A; text-transform: uppercase; font-size: 10px; font-weight: bold;'>Date & Time</span><br/>
                        <strong>{grn.Date}</strong>
                    </td>
                    <td style='padding: 12px; font-size: 12px; width: 33%;'>
                        <span style='color: #71717A; text-transform: uppercase; font-size: 10px; font-weight: bold;'>Dock / Gate</span><br/>
                        <strong>{grn.Dock} ({grn.AssignedGateNumber})</strong>
                    </td>
                </tr>
                <tr>
                    <td style='padding: 12px; font-size: 12px;'>
                        <span style='color: #71717A; text-transform: uppercase; font-size: 10px; font-weight: bold;'>Truck Plate</span><br/>
                        <span style='font-family: monospace; font-weight: bold; background: #FFFFFF; padding: 2px 6px; border: 1px solid #000; border-radius: 4px;'>{grn.TruckPlate}</span>
                    </td>
                    <td style='padding: 12px; font-size: 12px;'>
                        <span style='color: #71717A; text-transform: uppercase; font-size: 10px; font-weight: bold;'>Variance Status</span><br/>
                        {varianceBadge}
                    </td>
                    <td style='padding: 12px; font-size: 12px;'>
                        <span style='color: #71717A; text-transform: uppercase; font-size: 10px; font-weight: bold;'>QC Status</span><br/>
                        <span style='font-weight: bold; color: #000000;'>{grn.QcStatus}</span>
                    </td>
                </tr>
            </table>

            <!-- Line Items Table -->
            <h4 style='font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 8px; color: #000000;'>
                📋 Itemized Manifest & Pallet Count ({grn.PalletCount ?? 0} Pallets)
            </h4>
            <table style='width: 100%; border-collapse: collapse; border: 1px solid #000000; margin-bottom: 20px;'>
                <thead>
                    <tr style='background-color: #000000; color: #FFFFFF; font-size: 11px; text-transform: uppercase;'>
                        <th style='padding: 8px; text-align: center;'>#</th>
                        <th style='padding: 8px; text-align: left;'>SKU Code</th>
                        <th style='padding: 8px; text-align: left;'>Description</th>
                        <th style='padding: 8px; text-align: center;'>Expected</th>
                        <th style='padding: 8px; text-align: center;'>Received</th>
                        <th style='padding: 8px; text-align: center;'>Conv. Factor</th>
                        <th style='padding: 8px; text-align: center;'>Damaged</th>
                        <th style='padding: 8px; text-align: left;'>Lot Code</th>
                        <th style='padding: 8px; text-align: center;'>Expiry</th>
                    </tr>
                </thead>
                <tbody>
                    {rowsHtml}
                </tbody>
            </table>

            <!-- Totals & QC Remarks Box -->
            <div style='background: #000000; color: #FFFFFF; border-radius: 6px; padding: 14px 16px; margin-bottom: 16px;'>
                <div style='display: flex; justify-content: space-between; font-size: 13px;'>
                    <span>Total Expected: <strong>{grn.ExpectedQty} units</strong></span>
                    <span>Total Received: <strong>{grn.ReceivedQty} units</strong></span>
                    <span>Total Damaged: <strong>{damagedCount} units</strong></span>
                </div>
                {(string.IsNullOrWhiteSpace(grn.QcRemarks) ? "" : $"<div style='margin-top: 10px; padding-top: 8px; border-top: 1px solid #3F3F46; font-size: 12px; color: #D4D4D8;'><strong>QC Remarks:</strong> \"{grn.QcRemarks}\"</div>")}
            </div>";

            return WrapInBaseLayout(
                title: $"Goods Receipt Note (GRN): {grn.GrnNumber}",
                preheader: $"Official Verified GRN Receipt for {grn.GrnNumber} at {grn.Site}",
                bodyContent: bodyContent
            );
        }

        public string RenderPoDispatchHtml(PurchaseOrder po, ClientCompany? client)
        {
            var supplierName = client?.Name ?? po.SupplierName ?? "Valued Supplier";
            var rowsHtml = new StringBuilder();

            if (po.LineItems != null && po.LineItems.Count > 0)
            {
                int index = 1;
                foreach (var line in po.LineItems)
                {
                    rowsHtml.Append($@"
                    <tr style='border-bottom: 1px solid #E4E4E7; font-size: 12px;'>
                        <td style='padding: 8px; text-align: center; font-weight: bold;'>#{index++}</td>
                        <td style='padding: 8px; font-family: monospace; font-weight: bold;'>{line.SkuCode}</td>
                        <td style='padding: 8px;'>{line.SkuDescription}</td>
                        <td style='padding: 8px; text-align: center;'>{line.OrderedQty} {line.Uom}</td>
                        <td style='padding: 8px; text-align: right;'>₹{line.UnitPrice:N2}</td>
                        <td style='padding: 8px; text-align: right; font-weight: bold;'>₹{line.TotalAmount:N2}</td>
                        <td style='padding: 8px; text-align: center;'>{line.ExpectedDeliveryDate}</td>
                    </tr>");
                }
            }

            var bodyContent = $@"
            <div style='margin-bottom: 20px;'>
                <p style='font-size: 14px; margin-top: 0;'>Dear <strong>{supplierName}</strong>,</p>
                <p style='font-size: 13px; color: #27272A; line-height: 1.5;'>
                    Please find attached the official Purchase Order <strong>{po.PoNumber}</strong> issued by CFS Cold-Chain Logistics Hub for delivery to site <strong>{po.Site}</strong>.
                </p>
            </div>

            <!-- Header Info Cards -->
            <table style='width: 100%; border-collapse: collapse; margin-bottom: 20px; background: #F4F4F5; border-radius: 6px; border: 1px solid #E4E4E7;'>
                <tr>
                    <td style='padding: 12px; font-size: 12px; width: 33%;'>
                        <span style='color: #71717A; text-transform: uppercase; font-size: 10px; font-weight: bold;'>PO Number</span><br/>
                        <strong style='font-size: 14px; color: #000000;'>{po.PoNumber}</strong>
                    </td>
                    <td style='padding: 12px; font-size: 12px; width: 33%;'>
                        <span style='color: #71717A; text-transform: uppercase; font-size: 10px; font-weight: bold;'>Order Date</span><br/>
                        <strong>{po.OrderDate}</strong>
                    </td>
                    <td style='padding: 12px; font-size: 12px; width: 33%;'>
                        <span style='color: #71717A; text-transform: uppercase; font-size: 10px; font-weight: bold;'>Expected Delivery</span><br/>
                        <strong>{po.ExpectedDeliveryDate}</strong>
                    </td>
                </tr>
                <tr>
                    <td style='padding: 12px; font-size: 12px;'>
                        <span style='color: #71717A; text-transform: uppercase; font-size: 10px; font-weight: bold;'>Destination Site</span><br/>
                        <strong>{po.Site}</strong>
                    </td>
                    <td style='padding: 12px; font-size: 12px;'>
                        <span style='color: #71717A; text-transform: uppercase; font-size: 10px; font-weight: bold;'>Payment Terms</span><br/>
                        <strong>{po.PaymentTerms}</strong>
                    </td>
                    <td style='padding: 12px; font-size: 12px;'>
                        <span style='color: #71717A; text-transform: uppercase; font-size: 10px; font-weight: bold;'>Order Status</span><br/>
                        <span style='background: #000000; color: #FFFFFF; padding: 2px 6px; border-radius: 4px; font-size: 11px; font-weight: bold;'>{po.Status}</span>
                    </td>
                </tr>
            </table>

            <!-- Order Line Table -->
            <h4 style='font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 8px; color: #000000;'>
                📦 Order Line Items ({po.TotalItems} SKUs)
            </h4>
            <table style='width: 100%; border-collapse: collapse; border: 1px solid #000000; margin-bottom: 20px;'>
                <thead>
                    <tr style='background-color: #000000; color: #FFFFFF; font-size: 11px; text-transform: uppercase;'>
                        <th style='padding: 8px; text-align: center;'>#</th>
                        <th style='padding: 8px; text-align: left;'>SKU Code</th>
                        <th style='padding: 8px; text-align: left;'>Description</th>
                        <th style='padding: 8px; text-align: center;'>Ordered Qty</th>
                        <th style='padding: 8px; text-align: right;'>Unit Price</th>
                        <th style='padding: 8px; text-align: right;'>Total Amount</th>
                        <th style='padding: 8px; text-align: center;'>Exp Date</th>
                    </tr>
                </thead>
                <tbody>
                    {rowsHtml}
                </tbody>
            </table>

            <!-- Order Total Card -->
            <div style='background: #000000; color: #FFFFFF; border-radius: 6px; padding: 14px 16px; margin-bottom: 16px; text-align: right;'>
                <div style='font-size: 12px; color: #A1A1AA;'>Total Order Valuation (INR)</div>
                <div style='font-size: 20px; font-weight: bold; color: #FFFFFF;'>₹{po.TotalAmount:N2}</div>
            </div>";

            return WrapInBaseLayout(
                title: $"Purchase Order: {po.PoNumber}",
                preheader: $"Official Purchase Order {po.PoNumber} from CFS Logistics Hub",
                bodyContent: bodyContent
            );
        }

        public string RenderVarianceAlertHtml(GrnItem grn, ClientCompany? client, string varianceSummary)
        {
            var bodyContent = $@"
            <div style='background: #F4F4F5; border-left: 4px solid #000000; padding: 14px 16px; border-radius: 0 6px 6px 0; margin-bottom: 20px;'>
                <h3 style='margin: 0 0 6px 0; font-size: 16px; color: #000000;'>⚠ Inbound Shipment Variance Notice</h3>
                <p style='margin: 0; font-size: 13px; color: #27272A;'>
                    A physical intake discrepancy has been recorded during dock unloading for <strong>{grn.GrnNumber}</strong>.
                </p>
            </div>

            <table style='width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 13px;'>
                <tr style='border-bottom: 1px solid #E4E4E7;'>
                    <td style='padding: 8px 0; font-weight: bold; color: #71717A; width: 140px;'>GRN Number:</td>
                    <td style='padding: 8px 0; font-weight: bold; color: #000000;'>{grn.GrnNumber}</td>
                </tr>
                <tr style='border-bottom: 1px solid #E4E4E7;'>
                    <td style='padding: 8px 0; font-weight: bold; color: #71717A;'>Supplier / Vendor:</td>
                    <td style='padding: 8px 0;'>{client?.Name ?? grn.SupplierName}</td>
                </tr>
                <tr style='border-bottom: 1px solid #E4E4E7;'>
                    <td style='padding: 8px 0; font-weight: bold; color: #71717A;'>Expected vs Received:</td>
                    <td style='padding: 8px 0;'>Expected {grn.ExpectedQty} units | Received <strong>{grn.ReceivedQty} units</strong></td>
                </tr>
                <tr style='border-bottom: 1px solid #E4E4E7;'>
                    <td style='padding: 8px 0; font-weight: bold; color: #71717A;'>Variance Detail:</td>
                    <td style='padding: 8px 0; font-weight: bold; color: #000000;'>{varianceSummary}</td>
                </tr>
                <tr style='border-bottom: 1px solid #E4E4E7;'>
                    <td style='padding: 8px 0; font-weight: bold; color: #71717A;'>Gate & Dock:</td>
                    <td style='padding: 8px 0;'>{grn.Dock} ({grn.AssignedGateNumber}) | Plate: {grn.TruckPlate}</td>
                </tr>
            </table>

            <p style='font-size: 12px; color: #71717A;'>
                This record is currently marked as <strong>{grn.QcStatus}</strong> and awaiting Manager Verification before release into the QC workflow.
            </p>";

            return WrapInBaseLayout(
                title: $"Variance Notice: {grn.GrnNumber}",
                preheader: $"Variance Alert for GRN {grn.GrnNumber}",
                bodyContent: bodyContent
            );
        }

        public string RenderAsnNoticeHtml(AsnNotice asn, ClientCompany? client, string actionType = "ASN_DISPATCH")
        {
            var supplierName = client?.Name ?? asn.SupplierName ?? "Valued Partner";
            var isApproval = actionType.Equals("ASN_APPROVAL", StringComparison.OrdinalIgnoreCase);
            var headerTitle = isApproval ? "Advanced Shipping Notice (ASN) Approved" : "Advance Shipping Notice (ASN) Intake Manifest";
            var statusBadge = $"<span style='background:#000000;color:#FFFFFF;padding:3px 8px;border-radius:4px;font-size:11px;font-weight:bold;'>{asn.Status}</span>";

            var rowsHtml = new StringBuilder();
            if (asn.Items != null && asn.Items.Count > 0)
            {
                int index = 1;
                foreach (var line in asn.Items)
                {
                    rowsHtml.Append($@"
                    <tr style='border-bottom: 1px solid #E4E4E7; font-size: 12px;'>
                        <td style='padding: 8px; text-align: center; font-weight: bold;'>#{index++}</td>
                        <td style='padding: 8px; font-family: monospace; font-weight: bold;'>{line.SkuCode}</td>
                        <td style='padding: 8px;'>{line.SkuDescription}</td>
                        <td style='padding: 8px; text-align: center; font-weight: bold;'>{line.ShippedQty}</td>
                        <td style='padding: 8px; text-align: center;'>{line.Uom}</td>
                        <td style='padding: 8px; font-family: monospace;'>{line.LotNumber ?? "N/A"}</td>
                        <td style='padding: 8px; text-align: center;'>{line.ExpiryDate ?? "N/A"}</td>
                    </tr>");
                }
            }
            else
            {
                rowsHtml.Append("<tr><td colspan='7' style='text-align:center;padding:12px;color:#71717A;'>No cargo items recorded.</td></tr>");
            }

            var bodyContent = $@"
            <div style='margin-bottom: 20px;'>
                <p style='font-size: 14px; margin-top: 0;'>Dear <strong>{supplierName}</strong>,</p>
                <p style='font-size: 13px; color: #27272A; line-height: 1.5;'>
                    {(isApproval ? $"Your Advance Shipping Notice <strong>{asn.AsnNumber}</strong> has been officially approved for dock intake and vehicle arrival scheduling." : $"An Advance Shipping Notice <strong>{asn.AsnNumber}</strong> has been logged in the WMS system.")}
                </p>
            </div>

            <!-- ASN Details Card -->
            <table style='width: 100%; border-collapse: collapse; margin-bottom: 20px; background: #F4F4F5; border-radius: 6px; border: 1px solid #E4E4E7;'>
                <tr>
                    <td style='padding: 12px; font-size: 12px; width: 33%;'>
                        <span style='color: #71717A; text-transform: uppercase; font-size: 10px; font-weight: bold;'>ASN Number</span><br/>
                        <strong style='font-size: 14px; color: #000000;'>{asn.AsnNumber}</strong>
                    </td>
                    <td style='padding: 12px; font-size: 12px; width: 33%;'>
                        <span style='color: #71717A; text-transform: uppercase; font-size: 10px; font-weight: bold;'>Associated PO</span><br/>
                        <strong style='font-size: 13px; color: #000000;'>{asn.PoNumber}</strong>
                    </td>
                    <td style='padding: 12px; font-size: 12px; width: 33%;'>
                        <span style='color: #71717A; text-transform: uppercase; font-size: 10px; font-weight: bold;'>Status</span><br/>
                        {statusBadge}
                    </td>
                </tr>
                <tr style='border-top: 1px solid #E4E4E7;'>
                    <td style='padding: 12px; font-size: 12px;'>
                        <span style='color: #71717A; text-transform: uppercase; font-size: 10px; font-weight: bold;'>Carrier & Truck</span><br/>
                        <strong>{asn.CarrierName}</strong> ({asn.TruckPlateNumber})
                    </td>
                    <td style='padding: 12px; font-size: 12px;'>
                        <span style='color: #71717A; text-transform: uppercase; font-size: 10px; font-weight: bold;'>Driver Info</span><br/>
                        <strong>{asn.DriverName}</strong> ({asn.DriverPhone})
                    </td>
                    <td style='padding: 12px; font-size: 12px;'>
                        <span style='color: #71717A; text-transform: uppercase; font-size: 10px; font-weight: bold;'>Expected Arrival</span><br/>
                        <strong>{asn.ExpectedArrivalDate} {asn.ExpectedArrivalTime}</strong>
                    </td>
                </tr>
                <tr style='border-top: 1px solid #E4E4E7;'>
                    <td style='padding: 12px; font-size: 12px;'>
                        <span style='color: #71717A; text-transform: uppercase; font-size: 10px; font-weight: bold;'>Target Site / Gate</span><br/>
                        <strong>{asn.DestinationSite}</strong> {(string.IsNullOrEmpty(asn.AssignedGateNumber) ? "" : $"• Gate {asn.AssignedGateNumber}")}
                    </td>
                    <td style='padding: 12px; font-size: 12px;'>
                        <span style='color: #71717A; text-transform: uppercase; font-size: 10px; font-weight: bold;'>Total Cargo</span><br/>
                        <strong>{asn.TotalPackagesCount} Pkgs</strong> • {asn.TotalWeightKg} kg
                    </td>
                    <td style='padding: 12px; font-size: 12px;'>
                        <span style='color: #71717A; text-transform: uppercase; font-size: 10px; font-weight: bold;'>Reefer Temp Target</span><br/>
                        <strong>{(asn.ReeferTempTargetC.HasValue ? $"{asn.ReeferTempTargetC.Value}°C" : "Ambient")}</strong>
                    </td>
                </tr>
            </table>

            <!-- Line Items Table -->
            <h4 style='font-size: 14px; margin: 0 0 10px 0; color: #000000; text-transform: uppercase; letter-spacing: 0.5px;'>Cargo Manifest Breakdown</h4>
            <table style='width: 100%; border-collapse: collapse; margin-bottom: 20px;'>
                <thead>
                    <tr style='background-color: #000000; color: #FFFFFF; font-size: 11px; text-transform: uppercase;'>
                        <th style='padding: 8px; text-align: center;'>#</th>
                        <th style='padding: 8px; text-align: left;'>SKU</th>
                        <th style='padding: 8px; text-align: left;'>Description</th>
                        <th style='padding: 8px; text-align: center;'>Qty</th>
                        <th style='padding: 8px; text-align: center;'>UOM</th>
                        <th style='padding: 8px; text-align: left;'>Lot #</th>
                        <th style='padding: 8px; text-align: center;'>Expiry</th>
                    </tr>
                </thead>
                <tbody>
                    {rowsHtml}
                </tbody>
            </table>";

            return WrapInBaseLayout(
                title: $"[ASN] {asn.AsnNumber} Notice - {asn.DestinationSite}",
                preheader: $"ASN {asn.AsnNumber} from {supplierName}",
                bodyContent: bodyContent
            );
        }

        public string RenderGenericHtml(string title, string subtitle, string contentHtml)
        {
            var bodyContent = $@"
            <div style='margin-bottom: 16px;'>
                <h3 style='margin: 0 0 4px 0; font-size: 16px; color: #000000;'>{title}</h3>
                <p style='margin: 0; font-size: 13px; color: #71717A;'>{subtitle}</p>
            </div>
            <div style='font-size: 13px; color: #27272A; line-height: 1.6;'>
                {contentHtml}
            </div>";

            return WrapInBaseLayout(title, subtitle, bodyContent);
        }

        private string WrapInBaseLayout(string title, string preheader, string bodyContent)
        {
            return $@"<!DOCTYPE html>
<html lang='en'>
<head>
    <meta charset='UTF-8'>
    <meta name='viewport' content='width=device-width, initial-scale=1.0'>
    <title>{title}</title>
    <!--[if mso]>
    <noscript>
        <xml>
            <o:OfficeDocumentSettings>
                <o:PixelsPerInch>96</o:PixelsPerInch>
            </o:OfficeDocumentSettings>
        </xml>
    </noscript>
    <![endif]-->
</head>
<body style='margin: 0; padding: 20px 10px; background-color: #F8FAFC; font-family: -apple-system, BlinkMacSystemFont, ""Segoe UI"", Roboto, Helvetica, Arial, sans-serif; color: #000000;'>
    <div style='display: none; max-height: 0px; overflow: hidden;'>{preheader}</div>
    <div style='max-width: 680px; margin: 0 auto; background-color: #FFFFFF; border: 1px solid #000000; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.08);'>
        <!-- Header Branding Bar -->
        <div style='background-color: #000000; color: #FFFFFF; padding: 18px 24px; display: flex; align-items: center; justify-content: space-between;'>
            <div>
                <div style='font-size: 11px; letter-spacing: 1.5px; text-transform: uppercase; color: #A1A1AA; font-weight: bold;'>WMS Enterprise Hub</div>
                <div style='font-size: 18px; font-weight: 800; color: #FFFFFF; margin-top: 2px;'>CFS Cold-Chain Logistics</div>
            </div>
            <div style='text-align: right;'>
                <span style='background: #27272A; border: 1px solid #3F3F46; padding: 4px 8px; border-radius: 4px; font-size: 11px; font-family: monospace; color: #FFFFFF;'>
                    🔒 Verified Dispatch
                </span>
            </div>
        </div>

        <!-- Body Content -->
        <div style='padding: 24px;'>
            {bodyContent}
        </div>

        <!-- Footer -->
        <div style='background-color: #F4F4F5; border-top: 1px solid #E4E4E7; padding: 16px 24px; font-size: 11px; color: #71717A; text-align: center; line-height: 1.5;'>
            <div><strong>CFS Cold-Chain Logistics Operations</strong> • Automated Notification System</div>
            <div>This is an official transaction document generated automatically from the WMS platform. Please do not reply directly to this automated email.</div>
            <div style='margin-top: 6px; font-size: 10px; color: #A1A1AA;'>Generated on {DateTime.UtcNow:yyyy-MM-dd HH:mm:ss} UTC</div>
        </div>
    </div>
</body>
</html>";
        }
    }
}
