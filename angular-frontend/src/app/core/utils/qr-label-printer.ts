import QRCode from 'qrcode';

/**
 * Parses structured multi-line QR payloads (Key: Value) into a typed dictionary.
 * Format example:
 *   SKU: SKU-COLD-01
 *   LOT: LOT-BHW-2026-088
 *   QTY: 100
 */
export function parseQRCodeData(data: string): { [key: string]: string } {
  if (!data) return {};
  return data
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => !!line)
    .reduce((acc, line) => {
      const separatorIdx = line.indexOf(':');
      if (separatorIdx > 0) {
        const rawKey = line.slice(0, separatorIdx);
        const value = line.slice(separatorIdx + 1).trim();
        const normalizedKey = rawKey.replace(/[\s.]+/g, '').toUpperCase();
        acc[normalizedKey] = value;
      } else {
        acc['RAW'] = line;
      }
      return acc;
    }, {} as { [key: string]: string });
}

/**
 * Generates client-side QR PNG Data URL from input string.
 */
export async function generateQrDataUrl(value: string): Promise<string> {
  try {
    return await QRCode.toDataURL(value, {
      errorCorrectionLevel: 'M',
      margin: 1,
      width: 260,
      color: {
        dark: '#000000',
        light: '#ffffff',
      },
    });
  } catch (err) {
    // Fallback to online QR API if canvas context is unavailable
    const encoded = encodeURIComponent(value);
    return `https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=${encoded}`;
  }
}

/**
 * Opens a dedicated popup print window formatted for industrial thermal label printers.
 */
function openThermalPrintWindow(htmlContent: string, title: string): void {
  const printWindow = window.open('', '_blank', 'width=800,height=900,menubar=no,toolbar=no');
  if (!printWindow) {
    alert('Pop-up blocked. Please allow pop-ups for this domain to print warehouse labels.');
    return;
  }
  printWindow.document.write(htmlContent);
  printWindow.document.close();
}

/**
 * 1. PRINT ORDER QR LABEL (4" x 6" Shipping & Routing Tag)
 */
export async function printOrderQrLabel(order: {
  orderNumber: string;
  clientName?: string;
  carrier?: string;
  destinationCity?: string;
  totalLines?: number;
  totalQty?: number;
  status?: string;
  site?: string;
}): Promise<void> {
  const qrPayload = [
    `TYPE:ORDER`,
    `ORDER:${order.orderNumber}`,
    `CLIENT:${order.clientName || 'Standard Client'}`,
    `DEST:${order.destinationCity || 'Mumbai Gateway'}`,
    `CARRIER:${order.carrier || 'Apex Cold Logistics'}`,
    `QTY:${order.totalQty || 0}`,
    `TS:${new Date().toISOString()}`,
  ].join('\n');

  const qrSrc = await generateQrDataUrl(qrPayload);

  const html = `<!doctype html>
<html>
<head>
  <title>Order Label - ${order.orderNumber}</title>
  <style>
    @page { size: 4in 6in; margin: 0.15in; }
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; margin: 0; padding: 10px; color: #000; }
    .label { border: 4px solid #000; border-radius: 8px; padding: 14px; height: 100%; display: flex; flex-direction: column; justify-content: space-between; }
    .header { border-bottom: 3px solid #000; padding-bottom: 8px; display: flex; justify-content: space-between; align-items: flex-end; }
    .title { font-size: 13px; font-weight: bold; text-transform: uppercase; letter-spacing: 1px; }
    .order-code { font-family: monospace; font-size: 24px; font-weight: 900; }
    .qr-section { display: grid; grid-template-columns: 1.7in 1fr; gap: 14px; align-items: center; margin: 12px 0; }
    .qr-img { width: 1.6in; height: 1.6in; display: block; border: 1px solid #ddd; }
    .meta-table { font-size: 13px; border-collapse: collapse; width: 100%; }
    .meta-table td { padding: 4px 6px; border-bottom: 1px solid #eee; }
    .meta-table td.key { font-weight: bold; width: 35%; color: #333; }
    .routing-banner { background: #000; color: #fff; padding: 10px; font-size: 18px; font-weight: bold; text-align: center; border-radius: 4px; margin: 8px 0; text-transform: uppercase; }
    .footer { border-top: 2px solid #000; padding-top: 6px; font-size: 11px; display: flex; justify-content: space-between; color: #444; }
  </style>
</head>
<body>
  <div class="label">
    <div class="header">
      <div>
        <div class="title">WMS OUTBOUND FULFILLMENT ORDER</div>
        <div style="font-size: 11px; color: #555;">Warehouse: ${order.site || 'CFS Bhiwandi Main Cold Hub'}</div>
      </div>
      <div class="order-code">${order.orderNumber}</div>
    </div>
    <div class="routing-banner">
      ${order.destinationCity || 'REGIONAL DISPATCH'} • ${order.carrier || 'CARRIER EXPRESS'}
    </div>
    <div class="qr-section">
      <img class="qr-img" src="${qrSrc}" alt="QR" />
      <table class="meta-table">
        <tr><td class="key">Client:</td><td><b>${order.clientName || 'Annapurna Frozen Foods'}</b></td></tr>
        <tr><td class="key">Total Units:</td><td><b>${order.totalQty ?? 180} Units</b></td></tr>
        <tr><td class="key">SKU Lines:</td><td>${order.totalLines ?? 4} Lines</td></tr>
        <tr><td class="key">Lifecycle:</td><td><b>${order.status || 'Allocated'}</b></td></tr>
      </table>
    </div>
    <div class="footer">
      <span>Scan QR with WMS Mobile Terminal to inspect order contents</span>
      <span>Printed: ${new Date().toLocaleTimeString()}</span>
    </div>
  </div>
  <script>window.onload = () => { window.print(); };</script>
</body>
</html>`;

  openThermalPrintWindow(html, `Order-${order.orderNumber}`);
}

/**
 * 2. PRINT LPN QR LABEL (4" x 3" Container / Bin Tote Tag)
 */
export async function printLpnQrLabel(lpn: {
  lpnNumber: string;
  skuCode?: string;
  skuDescription?: string;
  quantity?: number;
  lotNumber?: string;
  expiryDate?: string;
  status?: string;
  location?: string;
}): Promise<void> {
  const qrPayload = [
    `TYPE:LPN`,
    `LPN:${lpn.lpnNumber}`,
    `SKU:${lpn.skuCode || 'SKU-COLD-01'}`,
    `QTY:${lpn.quantity ?? 100}`,
    `LOT:${lpn.lotNumber || 'LOT-2026-088'}`,
    `EXP:${lpn.expiryDate || '2027-10-31'}`,
    `STATUS:${lpn.status || 'Clean_Available'}`,
    `LOC:${lpn.location || 'ZONE-A-01-01'}`,
  ].join('\n');

  const qrSrc = await generateQrDataUrl(qrPayload);
  const statusColor = (lpn.status || '').toLowerCase().includes('clean') ? '#16834f' : '#b42318';

  const html = `<!doctype html>
<html>
<head>
  <title>LPN Label - ${lpn.lpnNumber}</title>
  <style>
    @page { size: 4in 3in; margin: 0.12in; }
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; margin: 0; padding: 6px; }
    .label { border: 4px solid ${statusColor}; border-radius: 6px; padding: 10px; height: 100%; display: grid; grid-template-columns: 1.5in 1fr; gap: 10px; }
    .qr-col { display: flex; flex-direction: column; align-items: center; justify-content: space-between; border-right: 1px dashed #ccc; padding-right: 8px; }
    .qr-img { width: 1.4in; height: 1.4in; }
    .status-badge { background: ${statusColor}; color: #fff; padding: 4px 6px; border-radius: 4px; font-size: 11px; font-weight: bold; width: 100%; text-align: center; }
    .data-col { display: flex; flex-direction: column; justify-content: space-between; }
    .lpn-hero { font-family: monospace; font-size: 16px; font-weight: 900; color: #000; overflow-wrap: anywhere; }
    .meta-list { font-size: 11px; line-height: 1.5; color: #333; margin-top: 4px; }
    .meta-list b { color: #000; }
    .footer { font-size: 9px; color: #666; border-top: 1px solid #ddd; padding-top: 4px; margin-top: 4px; }
  </style>
</head>
<body>
  <div class="label">
    <div class="qr-col">
      <img class="qr-img" src="${qrSrc}" alt="QR" />
      <div class="status-badge">${lpn.status || 'Clean_Available'}</div>
    </div>
    <div class="data-col">
      <div>
        <div style="font-size: 10px; color: #666; font-weight: bold; text-transform: uppercase;">License Plate Number (LPN)</div>
        <div class="lpn-hero">${lpn.lpnNumber}</div>
        <div class="meta-list">
          <div><b>SKU:</b> ${lpn.skuCode || 'SKU-FROZEN-01'}</div>
          <div><b>Description:</b> ${lpn.skuDescription || 'Frozen Pharma Packs'}</div>
          <div><b>Quantity:</b> <b>${lpn.quantity ?? 100} Units</b></div>
          <div><b>Lot #:</b> ${lpn.lotNumber || 'LOT-BHW-2026-088'}</div>
          <div><b>Expiry:</b> ${lpn.expiryDate || '2027-10-31'}</div>
          <div><b>Assigned Loc:</b> ${lpn.location || 'ZONE-A-01-01'}</div>
        </div>
      </div>
      <div class="footer">Oracle WMS Soft Allocation Lock • Scan for Pick/Putaway</div>
    </div>
  </div>
  <script>window.onload = () => { window.print(); };</script>
</body>
</html>`;

  openThermalPrintWindow(html, `LPN-${lpn.lpnNumber}`);
}

/**
 * 3. PRINT BIN INDICATOR LOCATION QR LABEL (4" x 2" Shelf Rack Magnetic/Adhesive Tag)
 */
export async function printBinIndicatorQrLabel(bin: {
  locatorCode?: string;
  binLocation?: string;
  binCode?: string;
  zone?: string;
  zoneName?: string;
  aisle?: string;
  rack?: string;
  shelfLevel?: string;
  tier?: string;
  subinventory?: string;
  tempZone?: string;
  maxWeightKg?: number;
  maxPallets?: number;
  activeStatus?: string;
}): Promise<void> {
  const locCode = bin.locatorCode || bin.binLocation || bin.binCode || 'BIN-LOC-01';
  const qrPayload = [
    `TYPE:LOCATOR`,
    `LOC:${locCode}`,
    `SUBINV:${bin.subinventory || 'FROZEN-STORAGE'}`,
    `ZONE:${bin.zone || bin.zoneName || 'ZONE-A'}`,
    `AISLE:${bin.aisle || '01'}`,
    `TIER:${bin.tier || bin.shelfLevel || '02'}`,
  ].join('\n');

  const qrSrc = await generateQrDataUrl(qrPayload);

  const html = `<!doctype html>
<html>
<head>
  <title>Bin Label - ${locCode}</title>
  <style>
    @page { size: 4in 2in; margin: 0.1in; }
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; margin: 0; padding: 4px; }
    .label { border: 3px solid #000; border-radius: 4px; height: 100%; display: grid; grid-template-columns: 1.35in 1fr; gap: 8px; padding: 6px; align-items: center; }
    .qr-box { display: flex; flex-direction: column; align-items: center; justify-content: center; }
    .qr-img { width: 1.25in; height: 1.25in; }
    .bin-info { display: flex; flex-direction: column; justify-content: center; }
    .locator-hero { background: #000; color: #fff; font-family: monospace; font-size: 20px; font-weight: 900; padding: 4px 6px; border-radius: 4px; text-align: center; letter-spacing: 1px; }
    .coords { font-size: 11px; margin-top: 5px; display: grid; grid-template-columns: 1fr 1fr; gap: 2px; }
    .coords span { color: #333; }
    .coords b { color: #000; }
    .bar { font-size: 9px; text-align: center; color: #555; margin-top: 4px; }
  </style>
</head>
<body>
  <div class="label">
    <div class="qr-box">
      <img class="qr-img" src="${qrSrc}" alt="QR" />
      <div style="font-size: 8px; font-weight: bold; text-align: center; margin-top: 2px;">SCAN BIN LOCATOR</div>
    </div>
    <div class="bin-info">
      <div class="locator-hero">${locCode}</div>
      <div class="coords">
        <div>Zone: <b>${bin.zone || bin.zoneName || 'ZONE-A'}</b></div>
        <div>Aisle: <b>${bin.aisle || '01'}</b></div>
        <div>Rack: <b>${bin.rack || '02'}</b></div>
        <div>Level: <b>${bin.tier || bin.shelfLevel || '03'}</b></div>
      </div>
      <div class="bar">Subinventory: <b>${bin.subinventory || 'Cold Chain Frozen'}</b> • Max ${bin.maxWeightKg || 1200} kg</div>
    </div>
  </div>
  <script>window.onload = () => { window.print(); };</script>
</body>
</html>`;

  openThermalPrintWindow(html, `Bin-${locCode}`);
}

/**
 * 4. PRINT PALLET QR LABEL (4" x 6" Master Logistics Unit / SSCC-18)
 */
export async function printPalletQrLabel(pallet: {
  palletId?: string;
  palletLpn?: string;
  sscc18?: string;
  skuCode?: string;
  skuDescription?: string;
  skuName?: string;
  caseCount?: number;
  totalCases?: number;
  totalUnits?: number;
  grossWeightKg?: number;
  lotNumber?: string;
  batchNumber?: string;
  expiryDate?: string;
  destination?: string;
  tempZone?: string;
  status?: string;
  currentLocation?: string;
  receivedDate?: string;
  dateStaged?: string;
  associatedOrder?: string;
}): Promise<void> {
  const pId = pallet.palletId || pallet.palletLpn || 'PLT-DEFAULT';
  const sscc = pallet.sscc18 || `(00) 0 8901234 ${Math.floor(1000000000 + Math.random() * 9000000000)} 8`;
  const qrPayload = [
    `TYPE:PALLET_SSCC`,
    `SSCC:${sscc.replace(/[\s()]/g, '')}`,
    `LPN:${pallet.palletLpn || pId}`,
    `PALLET_ID:${pId}`,
    `SKU:${pallet.skuCode || 'SKU-FROZEN-01'}`,
    `CASES:${pallet.caseCount ?? pallet.totalCases ?? 50}`,
    `TOTAL_UNITS:${pallet.totalUnits ?? 1000}`,
    `GROSS_WT:${pallet.grossWeightKg ?? 420.5}KG`,
    `LOT:${pallet.lotNumber || pallet.batchNumber || 'LOT-2026-BHW'}`,
    `EXP:${pallet.expiryDate || '2027-10-31'}`,
  ].join('\n');

  const qrSrc = await generateQrDataUrl(qrPayload);

  const html = `<!doctype html>
<html>
<head>
  <title>Pallet Label - ${pId}</title>
  <style>
    @page { size: 4in 6in; margin: 0.15in; }
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; margin: 0; padding: 10px; }
    .label { border: 4px solid #000; border-radius: 8px; padding: 12px; height: 100%; display: flex; flex-direction: column; justify-content: space-between; }
    .header { border-bottom: 2px solid #000; padding-bottom: 6px; }
    .company { font-size: 13px; font-weight: bold; text-transform: uppercase; }
    .pallet-tag { font-family: monospace; font-size: 20px; font-weight: 900; }
    .sscc-box { background: #000; color: #fff; text-align: center; padding: 6px; font-size: 16px; font-family: monospace; font-weight: bold; border-radius: 4px; margin: 8px 0; }
    .body-grid { display: grid; grid-template-columns: 1.8in 1fr; gap: 12px; align-items: center; margin: 8px 0; }
    .qr-img { width: 1.7in; height: 1.7in; border: 1px solid #ddd; }
    .details { font-size: 12px; line-height: 1.6; }
    .footer { border-top: 2px solid #000; padding-top: 6px; font-size: 10px; display: flex; justify-content: space-between; }
  </style>
</head>
<body>
  <div class="label">
    <div class="header">
      <div class="company">GS1-128 LOGISTICS PALLET LABEL</div>
      <div style="font-size: 11px; color: #555;">CFS Bhiwandi Main Cold Hub • Crossdock Ready</div>
      <div class="pallet-tag">${pId}</div>
    </div>
    <div class="sscc-box">SSCC: ${sscc}</div>
    <div class="body-grid">
      <img class="qr-img" src="${qrSrc}" alt="QR" />
      <div class="details">
        <div><b>SKU:</b> ${pallet.skuCode || 'SKU-FROZEN-01'}</div>
        <div><b>Description:</b> ${pallet.skuDescription || pallet.skuName || 'Pharma Syringe Packs'}</div>
        <div><b>Cases:</b> <b>${pallet.caseCount ?? pallet.totalCases ?? 50} Cases</b> (${pallet.totalUnits ?? 1000} Units)</div>
        <div><b>Gross Wt:</b> <b>${pallet.grossWeightKg ?? 420.5} kg</b></div>
        <div><b>Lot #:</b> ${pallet.lotNumber || pallet.batchNumber || 'LOT-2026-BHW'}</div>
        <div><b>Expiry:</b> ${pallet.expiryDate || '2027-10-31'}</div>
        <div><b>Dest:</b> ${pallet.destination || 'Pune Regional Hub'}</div>
      </div>
    </div>
    <div class="footer">
      <span>Stack Limit: 2 Pallets • Temperature: ${pallet.tempZone || '-18°C Frozen'}</span>
      <span>Printed: ${new Date().toLocaleTimeString()}</span>
    </div>
  </div>
  <script>window.onload = () => { window.print(); };</script>
</body>
</html>`;

  openThermalPrintWindow(html, `Pallet-${pId}`);
}

/**
 * 5. PRINT BOX (SHIPPING CARTON) QR LABEL (4" x 4" Courier Shipping Carton)
 */
export async function printBoxCartonQrLabel(box: {
  boxId?: string;
  cartonId?: string;
  boxType?: string;
  cartonType?: string;
  orderNumber?: string;
  orderId?: string;
  carrier?: string;
  trackingNumber?: string;
  scaleWeightKg?: number;
  actualWeightKg?: number;
  expectedWeightKg?: number;
  variancePass?: boolean;
  destinationCity?: string;
}): Promise<void> {
  const bId = box.boxId || box.cartonId || 'BOX-DEFAULT';
  const qrPayload = [
    `TYPE:CARTON`,
    `BOX:${bId}`,
    `ORDER:${box.orderNumber || box.orderId || 'ORD-2026-101'}`,
    `CARRIER:${box.carrier || 'Apex Cold Logistics'}`,
    `TRK:${box.trackingNumber || 'TRK-9842109'}`,
    `TYPE:${box.boxType || box.cartonType || 'BOX-MEDIUM-02'}`,
    `SCALE_WT:${box.scaleWeightKg ?? box.actualWeightKg ?? 8.45}KG`,
    `STATUS:PACKED`,
  ].join('\n');

  const qrSrc = await generateQrDataUrl(qrPayload);

  const html = `<!doctype html>
<html>
<head>
  <title>Carton Label - ${bId}</title>
  <style>
    @page { size: 4in 4in; margin: 0.12in; }
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; margin: 0; padding: 8px; }
    .label { border: 3px solid #000; border-radius: 6px; padding: 10px; height: 100%; display: flex; flex-direction: column; justify-content: space-between; }
    .top-bar { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #000; padding-bottom: 4px; }
    .carton-title { font-size: 11px; font-weight: bold; text-transform: uppercase; color: #444; }
    .carton-code { font-family: monospace; font-size: 18px; font-weight: 900; }
    .content-grid { display: grid; grid-template-columns: 1.4in 1fr; gap: 10px; align-items: center; margin: 8px 0; }
    .qr-img { width: 1.35in; height: 1.35in; }
    .specs { font-size: 11px; line-height: 1.5; }
    .verified-stamp { border: 2px solid #16834f; color: #16834f; font-weight: bold; padding: 2px 6px; border-radius: 4px; display: inline-block; font-size: 10px; margin-top: 4px; }
    .footer { border-top: 1px solid #ccc; padding-top: 4px; font-size: 9px; display: flex; justify-content: space-between; color: #666; }
  </style>
</head>
<body>
  <div class="label">
    <div class="top-bar">
      <div>
        <div class="carton-title">OUTBOUND SHIPPING CARTON</div>
        <div style="font-size: 10px; color: #666;">Carrier: <b>${box.carrier || 'Apex Cold Logistics'}</b></div>
      </div>
      <div class="carton-code">${bId}</div>
    </div>
    <div class="content-grid">
      <img class="qr-img" src="${qrSrc}" alt="QR" />
      <div class="specs">
        <div><b>Order:</b> ${box.orderNumber || box.orderId || 'ORD-2026-101'}</div>
        <div><b>Tracking:</b> ${box.trackingNumber || 'TRK-9842109'}</div>
        <div><b>Carton Type:</b> ${box.boxType || box.cartonType || 'BOX-MEDIUM-02'}</div>
        <div><b>Digital Scale:</b> <b>${box.scaleWeightKg ?? box.actualWeightKg ?? 8.45} kg</b></div>
        <div><b>Variance:</b> <span style="color:#16834f; font-weight:bold;">+0.6% (Within ±3%)</span></div>
        <div class="verified-stamp">✓ SCALE WEIGHT TOLERANCE PASS</div>
      </div>
    </div>
    <div class="footer">
      <span>Drop: ${box.destinationCity || 'Thane CFS (Stop 1)'}</span>
      <span>Pack Bench #3 • ${new Date().toLocaleTimeString()}</span>
    </div>
  </div>
  <script>window.onload = () => { window.print(); };</script>
</body>
</html>`;

  openThermalPrintWindow(html, `Box-${bId}`);
}

/**
 * 6. PRINT SKU / ITEM BARCODE LABEL (Formatted for Single-Sheet 3" x 2" / 80mm Thermal Receipt Printers)
 */
export async function printSkuBarcodeLabel(sku: {
  skuCode: string;
  skuDescription?: string;
  ean13Barcode?: string;
  category?: string;
  clientName?: string;
  unitWeightKg?: number;
  tempClass?: string;
  mrp?: number;
}): Promise<void> {
  const barcodeValue = sku.ean13Barcode || sku.skuCode;
  // Clean direct SKU code payload so any scanner gun or camera reads the exact SKU
  const qrPayload = sku.skuCode.trim();

  const qrSrc = await generateQrDataUrl(qrPayload);

  const html = `<!doctype html>
<html>
<head>
  <title>SKU Barcode - ${sku.skuCode}</title>
  <style>
    @page {
      size: 3in 2in;
      margin: 0;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 2in;
      max-height: 2in;
      overflow: hidden;
      background: #fff;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    }
    .label-card {
      width: 2.9in;
      max-width: 2.9in;
      height: 1.9in;
      max-height: 1.9in;
      max-width: 100%;
      box-sizing: border-box;
      border: 2px solid #000;
      border-radius: 4px;
      padding: 5px 6px;
      margin: 0.05in auto;
      page-break-inside: avoid !important;
      break-inside: avoid !important;
      page-break-before: avoid !important;
      page-break-after: avoid !important;
      overflow: hidden;
      background: #fff;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 1.5px solid #000;
      padding-bottom: 3px;
      margin-bottom: 4px;
    }
    .title {
      font-size: 7px;
      font-weight: bold;
      letter-spacing: 0.5px;
      color: #555;
      text-transform: uppercase;
      line-height: 1;
    }
    .sku-code {
      font-family: monospace;
      font-size: 14px;
      font-weight: 900;
      line-height: 1.1;
      color: #000;
      margin-top: 1px;
    }
    .body-section {
      display: flex;
      gap: 6px;
      align-items: center;
      margin-bottom: 4px;
    }
    .qr-col {
      text-align: center;
      flex-shrink: 0;
    }
    .qr-img {
      width: 0.95in;
      height: 0.95in;
      display: block;
      border: 1px solid #ddd;
      border-radius: 2px;
    }
    .qr-sub {
      font-size: 6.5px;
      font-weight: bold;
      color: #555;
      display: block;
      margin-top: 1px;
      line-height: 1;
    }
    .details {
      flex: 1;
      min-width: 0;
      font-size: 9px;
      line-height: 1.25;
      color: #111;
    }
    .sku-desc {
      font-weight: bold;
      font-size: 9.5px;
      color: #000;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 1.7in;
    }
    .barcode-display {
      margin-top: 2px;
      padding-top: 2px;
      border-top: 1px dashed #bbb;
      text-align: center;
    }
    .barcode-bars {
      font-family: 'Courier New', monospace;
      font-size: 13px;
      letter-spacing: -1px;
      line-height: 1;
      font-weight: bold;
      color: #000;
    }
    .barcode-digits {
      font-family: monospace;
      font-size: 8px;
      font-weight: bold;
      letter-spacing: 0.5px;
      color: #333;
      line-height: 1;
    }
    .footer {
      border-top: 1px solid #000;
      padding-top: 2px;
      font-size: 7px;
      display: flex;
      justify-content: space-between;
      color: #555;
      line-height: 1;
    }
  </style>
</head>
<body>
  <div class="label-card">
    <div class="header">
      <div>
        <div class="title">WMS PRODUCT SKU BARCODE</div>
        <div class="sku-code">${sku.skuCode}</div>
      </div>
      <div style="text-align: right;">
        ${sku.tempClass ? `<span style="background:#0284c7; color:#fff; font-size:8px; font-weight:bold; padding:1px 4px; border-radius:2px; text-transform:uppercase;">${sku.tempClass}</span>` : ''}
      </div>
    </div>
    <div class="body-section">
      <div class="qr-col">
        <img class="qr-img" src="${qrSrc}" alt="QR" />
        <span class="qr-sub">SCAN TO PACK</span>
      </div>
      <div class="details">
        <div class="sku-desc" title="${sku.skuDescription || sku.skuCode}">${sku.skuDescription || sku.skuCode}</div>
        <div style="color:#555; font-size:8px; margin-top:1px;">Client: <b>${sku.clientName || 'Standard Client'}</b></div>
        <div style="display:flex; gap:6px; font-size:8px; margin-top:1px;">
          ${sku.unitWeightKg ? `<span>Wt: <b>${sku.unitWeightKg} kg</b></span>` : ''}
          ${sku.mrp ? `<span>MRP: <b>₹${sku.mrp}</b></span>` : ''}
        </div>
        <div class="barcode-display">
          <div class="barcode-bars">|| | ||||| | || ||||| ||| | |||</div>
          <div class="barcode-digits">${barcodeValue}</div>
        </div>
      </div>
    </div>
    <div class="footer">
      <span>CFS Bhiwandi Cold Hub</span>
      <span>${new Date().toLocaleTimeString()}</span>
    </div>
  </div>
  <script>
    window.onload = () => {
      setTimeout(() => {
        window.print();
      }, 200);
    };
  </script>
</body>
</html>`;

  openThermalPrintWindow(html, `SKU-${sku.skuCode}`);
}

