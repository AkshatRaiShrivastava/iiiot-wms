import React, { useState, useMemo } from "react";
import {
  Building2, MapPin, Boxes, Layers, Warehouse, Package, ClipboardList,
  Tag, GitBranch, Users, Wrench, ListChecks, Building, Printer, Link2,
  Route, Shuffle, Target, SlidersHorizontal, Inbox, Send, Truck,
  Plus, Pencil, Trash2, X, Search, ChevronRight, Check, ChevronDown
} from "lucide-react";

/* ============================================================
   FIELD-DRIVEN SCREEN CONFIG
   Each config = one Oracle WMS "Setup" window, rebuilt as a
   real, functional form for ColdChain Nexus.
   ============================================================ */

const uid = () => Math.random().toString(36).slice(2, 9);

const CONFIGS = {
  organizations: {
    title: "Organizations", subtitle: "Define Warehouses",
    idKey: "code",
    columns: [["code","Code"],["name","Name"],["timezone","Timezone"],["wmsEnabled","WMS Enabled"]],
    fields: [
      { key:"code", label:"Organization Code", type:"text", required:true },
      { key:"name", label:"Organization Name", type:"text", required:true },
      { key:"address", label:"Address", type:"textarea" },
      { key:"timezone", label:"Timezone", type:"select", options:["IST (UTC+5:30)","UTC","EST","PST"] },
      { key:"wmsEnabled", label:"WMS Enabled", type:"checkbox" },
    ],
    seed: [
      { code:"CFS-DEL", name:"Delhi Cold Chain CFS", address:"Dadri, UP", timezone:"IST (UTC+5:30)", wmsEnabled:true },
      { code:"3PL-MUM", name:"Mumbai 3PL Facility", address:"JNPT, Mumbai", timezone:"IST (UTC+5:30)", wmsEnabled:true },
    ],
  },

  orgParameters: {
    title: "Organization Parameters", subtitle: "Warehouse Setup — per-org WMS settings", single:true,
    fields: [
      { key:"org", label:"Organization", type:"select", options:["CFS-DEL","3PL-MUM"], required:true },
      { key:"defaultCostGroup", label:"Default Cost Group", type:"text" },
      { key:"lpnPrefix", label:"LPN Number Prefix", type:"text" },
      { key:"locatorControl", label:"Locator Control", type:"select", options:["Prespecified","Dynamic Entry","None"] },
      { key:"wmsEnabled", label:"WMS Enabled Flag", type:"checkbox" },
    ],
    seed: { org:"CFS-DEL", defaultCostGroup:"COLD-STD", lpnPrefix:"LPN", locatorControl:"Prespecified", wmsEnabled:true },
  },

  subinventories: {
    title: "Subinventories", subtitle: "Warehouse Setup",
    idKey:"code",
    columns: [["code","Code"],["description","Description"],["type","Type"],["defaultCostGroup","Default Cost Group"]],
    fields: [
      { key:"code", label:"Subinventory Code", type:"text", required:true },
      { key:"description", label:"Description", type:"text" },
      { key:"type", label:"Type", type:"select", options:["Storage","Receiving","Staging","Quarantine"] },
      { key:"defaultCostGroup", label:"Default Cost Group", type:"text" },
      { key:"locatorControlled", label:"Locator Controlled", type:"checkbox" },
    ],
    seed: [
      { code:"CHILL-01", description:"Chiller Zone 1 (2–8°C)", type:"Storage", defaultCostGroup:"COLD-STD", locatorControlled:true },
      { code:"FRZ-01", description:"Freezer Zone 1 (-18°C)", type:"Storage", defaultCostGroup:"COLD-STD", locatorControlled:true },
      { code:"RCV-DOCK", description:"Receiving Dock", type:"Receiving", defaultCostGroup:"", locatorControlled:false },
    ],
  },

  locators: {
    title: "Stock Locators", subtitle: "Warehouse Setup",
    idKey:"code",
    columns: [["code","Locator Code"],["subinventory","Subinventory"],["capacityUnits","Capacity"],["status","Status"]],
    fields: [
      { key:"code", label:"Locator Code", type:"text", required:true, placeholder:"A-01-02-03" },
      { key:"subinventory", label:"Subinventory", type:"select", options:["CHILL-01","FRZ-01","RCV-DOCK"], required:true },
      { key:"capacityUnits", label:"Pallet Capacity", type:"number" },
      { key:"status", label:"Status", type:"select", options:["Active","Inactive","Blocked"] },
    ],
    seed: [
      { code:"A-01-01-01", subinventory:"CHILL-01", capacityUnits:2, status:"Active" },
      { code:"A-01-01-02", subinventory:"CHILL-01", capacityUnits:2, status:"Active" },
      { code:"F-02-01-01", subinventory:"FRZ-01", capacityUnits:1, status:"Active" },
    ],
  },

  dockStaging: {
    title: "Dock Door ↔ Staging Lane", subtitle: "Warehouse Setup — Associate Staging Lanes to Dock Door",
    idKey:"dockDoor",
    columns: [["dockDoor","Dock Door"],["stagingLane","Staging Lane"],["direction","Direction"]],
    fields: [
      { key:"dockDoor", label:"Dock Door", type:"text", required:true },
      { key:"stagingLane", label:"Staging Lane", type:"text", required:true },
      { key:"direction", label:"Direction", type:"select", options:["Inbound","Outbound","Both"] },
    ],
    seed: [
      { dockDoor:"DOCK-01", stagingLane:"STG-IN-A", direction:"Inbound" },
      { dockDoor:"DOCK-02", stagingLane:"STG-OUT-B", direction:"Outbound" },
    ],
  },

  masterItems: {
    title: "Master Items", subtitle: "Material Setup",
    idKey:"sku",
    columns: [["sku","SKU"],["description","Description"],["uom","UOM"],["lotControlled","Lot"],["tempZone","Temp Zone"]],
    fields: [
      { key:"sku", label:"Item / SKU Code", type:"text", required:true },
      { key:"description", label:"Description", type:"text", required:true },
      { key:"uom", label:"Primary UOM", type:"select", options:["EA","CS","PLT","KG"] },
      { key:"tempZone", label:"Temperature Zone", type:"select", options:["Ambient","Chilled 2–8°C","Frozen -18°C"] },
      { key:"lotControlled", label:"Lot Controlled", type:"checkbox" },
      { key:"serialControlled", label:"Serial Controlled", type:"checkbox" },
      { key:"weightKg", label:"Unit Weight (kg)", type:"number" },
    ],
    seed: [
      { sku:"DAIRY-2KG", description:"Cheese Block 2kg", uom:"CS", tempZone:"Chilled 2–8°C", lotControlled:true, serialControlled:false, weightKg:2 },
      { sku:"FRZ-CHK-1KG", description:"Frozen Chicken 1kg", uom:"CS", tempZone:"Frozen -18°C", lotControlled:true, serialControlled:false, weightKg:1 },
    ],
  },

  materialStatus: {
    title: "Material Status Definition", subtitle: "Material Setup",
    idKey:"code",
    columns: [["code","Status Code"],["description","Description"],["allowPick","Allow Pick"],["allowShip","Allow Ship"]],
    fields: [
      { key:"code", label:"Status Code", type:"text", required:true },
      { key:"description", label:"Description", type:"text" },
      { key:"allowPick", label:"Allow Pick", type:"checkbox" },
      { key:"allowShip", label:"Allow Ship", type:"checkbox" },
      { key:"allowReceive", label:"Allow Receive", type:"checkbox" },
    ],
    seed: [
      { code:"AVAILABLE", description:"Available for use", allowPick:true, allowShip:true, allowReceive:true },
      { code:"QC-HOLD", description:"Quality hold — cold chain excursion", allowPick:false, allowShip:false, allowReceive:true },
      { code:"EXPIRED", description:"Past expiry date", allowPick:false, allowShip:false, allowReceive:false },
    ],
  },

  valueSets: {
    title: "Value Sets & Values", subtitle: "Material Setup — Lot / Serial Attributes", nested:true,
    idKey:"code",
    columns: [["code","Value Set"],["valueCount","# Values"],["format","Format"]],
    fields: [
      { key:"code", label:"Value Set Code", type:"text", required:true },
      { key:"format", label:"Format Type", type:"select", options:["Char","Number","Date"] },
      { key:"values", label:"Values (comma separated)", type:"textarea", derived:"values" },
    ],
    seed: [
      { code:"TEMP_EXCURSION_REASON", format:"Char", values:["Door left open","Reefer failure","Loading delay"] },
      { code:"QUALITY_GRADE", format:"Char", values:["Grade A","Grade B","Reject"] },
    ],
  },

  flexSegments: {
    title: "Descriptive Flexfields Segments", subtitle: "Material Setup",
    idKey:"segmentName",
    columns: [["segmentName","Segment Name"],["valueSet","Value Set"],["enabled","Enabled"]],
    fields: [
      { key:"segmentName", label:"Segment Name", type:"text", required:true },
      { key:"valueSet", label:"Value Set", type:"select", options:["TEMP_EXCURSION_REASON","QUALITY_GRADE"] },
      { key:"enabled", label:"Enabled", type:"checkbox" },
    ],
    seed: [
      { segmentName:"Excursion Reason", valueSet:"TEMP_EXCURSION_REASON", enabled:true },
      { segmentName:"Quality Grade", valueSet:"QUALITY_GRADE", enabled:true },
    ],
  },

  flexContext: {
    title: "Flexfield Context Mapping", subtitle: "Material Setup",
    idKey:"contextName",
    columns: [["contextName","Context"],["appliesTo","Applies To"],["segment","Segment"]],
    fields: [
      { key:"contextName", label:"Context Name", type:"text", required:true },
      { key:"appliesTo", label:"Applies To (Item Category)", type:"text" },
      { key:"segment", label:"Segment", type:"select", options:["Excursion Reason","Quality Grade"] },
    ],
    seed: [
      { contextName:"COLD_CHAIN_ITEMS", appliesTo:"Dairy / Frozen", segment:"Quality Grade" },
    ],
  },

  categories: {
    title: "Categories", subtitle: "Material Setup",
    idKey:"code",
    columns: [["code","Category Code"],["description","Description"],["categorySet","Category Set"]],
    fields: [
      { key:"code", label:"Category Code", type:"text", required:true },
      { key:"description", label:"Description", type:"text" },
      { key:"categorySet", label:"Category Set", type:"select", options:["Storage Class","Handling Class"] },
    ],
    seed: [
      { code:"DAIRY", description:"Dairy products", categorySet:"Storage Class" },
      { code:"FROZEN", description:"Frozen goods", categorySet:"Storage Class" },
      { code:"FRAGILE", description:"Handle with care", categorySet:"Handling Class" },
    ],
  },

  categorySets: {
    title: "Category Sets", subtitle: "Material Setup",
    idKey:"name",
    columns: [["name","Category Set"],["controlLevel","Control Level"],["mandatory","Mandatory"]],
    fields: [
      { key:"name", label:"Category Set Name", type:"text", required:true },
      { key:"controlLevel", label:"Control Level", type:"select", options:["Item","Item / Org"] },
      { key:"mandatory", label:"Mandatory", type:"checkbox" },
    ],
    seed: [
      { name:"Storage Class", controlLevel:"Item / Org", mandatory:true },
      { name:"Handling Class", controlLevel:"Item", mandatory:false },
    ],
  },

  containerItem: {
    title: "Container-Item Relationships", subtitle: "Material Setup",
    idKey:"container",
    columns: [["container","Container Type"],["item","Item / SKU"],["maxQty","Max Qty per Container"]],
    fields: [
      { key:"container", label:"Container Type", type:"select", options:["Pallet - EURO","Pallet - CHEP","Tote - 40L","Reefer Cage"], required:true },
      { key:"item", label:"Item / SKU", type:"text", required:true },
      { key:"maxQty", label:"Max Qty per Container", type:"number" },
    ],
    seed: [
      { container:"Pallet - EURO", item:"DAIRY-2KG", maxQty:480 },
      { container:"Reefer Cage", item:"FRZ-CHK-1KG", maxQty:200 },
    ],
  },

  resources: {
    title: "Resources", subtitle: "Task Management Setup",
    idKey:"code",
    columns: [["code","Resource Code"],["type","Type"],["department","Department"]],
    fields: [
      { key:"code", label:"Resource Code", type:"text", required:true },
      { key:"type", label:"Type", type:"select", options:["Employee","Equipment"] },
      { key:"department", label:"Department", type:"text" },
    ],
    seed: [
      { code:"FL-01", type:"Equipment", department:"Chilled Ops" },
      { code:"EMP-1042", type:"Employee", department:"Frozen Ops" },
    ],
  },

  standardOperations: {
    title: "Standard Operations", subtitle: "Task Management Setup — Task Types",
    idKey:"code",
    columns: [["code","Task Type"],["description","Description"],["defaultUom","Default UOM"]],
    fields: [
      { key:"code", label:"Task Type Code", type:"text", required:true },
      { key:"description", label:"Description", type:"text" },
      { key:"defaultUom", label:"Default UOM", type:"select", options:["EA","CS","PLT"] },
    ],
    seed: [
      { code:"PUTAWAY", description:"Directed put-away", defaultUom:"PLT" },
      { code:"PICK", description:"Directed pick", defaultUom:"CS" },
      { code:"REPLEN", description:"Replenishment", defaultUom:"PLT" },
    ],
  },

  departments: {
    title: "Departments", subtitle: "Task Management Setup",
    idKey:"code",
    columns: [["code","Department"],["subinventory","Assigned Subinventory"],["shift","Shift"]],
    fields: [
      { key:"code", label:"Department Code", type:"text", required:true },
      { key:"subinventory", label:"Assigned Subinventory", type:"select", options:["CHILL-01","FRZ-01","RCV-DOCK"] },
      { key:"shift", label:"Shift", type:"select", options:["Day","Night","Rotating"] },
    ],
    seed: [
      { code:"Chilled Ops", subinventory:"CHILL-01", shift:"Rotating" },
      { code:"Frozen Ops", subinventory:"FRZ-01", shift:"Night" },
    ],
  },

  labelFormats: {
    title: "Define Label Formats", subtitle: "Compliance Labeling Setup",
    idKey:"name",
    columns: [["name","Label Format"],["labelType","Label Type"],["fields","Fields"]],
    fields: [
      { key:"name", label:"Label Format Name", type:"text", required:true },
      { key:"labelType", label:"Label Type", type:"select", options:["LPN Content","Shipping","Shipping Content","Materials","Serial"] },
      { key:"fields", label:"Fields on Label (comma separated)", type:"textarea", derived:"fields" },
    ],
    seed: [
      { name:"COLD-LPN-01", labelType:"LPN Content", fields:["SKU","Lot","Expiry","Temp Zone","Qty"] },
    ],
  },

  labelAssignment: {
    title: "Assign Label Types to Business Flows", subtitle: "Compliance Labeling Setup", matrix:true,
    rows: ["Receipt","Inspection","Put Away Drop","Pick Release","Shipping","LPN Correction"],
    cols: ["Materials","Serial","LPN","LPN Contents","Shipping","Shipping Content"],
    seedGrid: {
      "Receipt":["Materials","Serial","LPN","LPN Contents"],
      "Inspection":["Materials","LPN"],
      "Put Away Drop":["Materials","LPN"],
      "Pick Release":["LPN"],
      "Shipping":["Shipping","Shipping Content"],
      "LPN Correction":["LPN","LPN Contents"],
    },
  },

  strategySearchOrder: {
    title: "Strategy Search Order", subtitle: "WMS Rules Engine",
    idKey:"businessObject",
    columns: [["businessObject","Business Object"],["searchLevel1","1st"],["searchLevel2","2nd"],["searchLevel3","3rd"]],
    fields: [
      { key:"businessObject", label:"Business Object", type:"select", options:["Put Away","Pick Release","Cost Group","Task Type"], required:true },
      { key:"searchLevel1", label:"1st Search Level", type:"select", options:["Item","Subinventory","Organization"] },
      { key:"searchLevel2", label:"2nd Search Level", type:"select", options:["Item","Subinventory","Organization"] },
      { key:"searchLevel3", label:"3rd Search Level", type:"select", options:["Item","Subinventory","Organization"] },
    ],
    seed: [
      { businessObject:"Put Away", searchLevel1:"Item", searchLevel2:"Subinventory", searchLevel3:"Organization" },
    ],
  },

  wmsStrategies: {
    title: "WMS Strategies", subtitle: "WMS Rules Engine",
    idKey:"name",
    columns: [["name","Strategy"],["businessObject","Business Object"],["ruleCount","Rules in Sequence"]],
    fields: [
      { key:"name", label:"Strategy Name", type:"text", required:true },
      { key:"businessObject", label:"Business Object", type:"select", options:["Put Away","Pick Release","Cost Group","Task Type"] },
      { key:"rules", label:"Rule Sequence (comma separated)", type:"textarea", derived:"rules" },
    ],
    seed: [
      { name:"COLD-PUTAWAY-STD", businessObject:"Put Away", rules:["Match Temp Zone","Nearest Empty Locator","Fixed Locator"] },
    ],
  },

  strategyAssignment: {
    title: "Strategy Assignment", subtitle: "WMS Rules Engine", matrix:true,
    rows: ["CFS-DEL / CHILL-01","CFS-DEL / FRZ-01","3PL-MUM / CHILL-01"],
    cols: ["COLD-PUTAWAY-STD","STD-PICK-FEFO"],
    seedGrid: {
      "CFS-DEL / CHILL-01": ["COLD-PUTAWAY-STD","STD-PICK-FEFO"],
      "CFS-DEL / FRZ-01": ["COLD-PUTAWAY-STD"],
      "3PL-MUM / CHILL-01": ["STD-PICK-FEFO"],
    },
  },

  wmsRules: {
    title: "WMS Rules", subtitle: "WMS Rules Engine", ruleEngine:true,
    ruleTypes: ["Put Away","Picking","Task Type","Cost Group","Label Format"],
    idKey:"name",
    columns: [["name","Rule Name"],["restriction","Restriction"],["sortCriteria","Sort Criteria"]],
    fields: [
      { key:"name", label:"Rule Name", type:"text", required:true },
      { key:"restriction", label:"Restriction (Consistency)", type:"text", placeholder:"e.g. Temp Zone = Item Temp Zone" },
      { key:"sortCriteria", label:"Sort Criteria", type:"select", options:["Nearest Locator","FEFO (First Expiry First Out)","FIFO","Fixed Sequence"] },
    ],
    seedByType: {
      "Put Away": [{ name:"Match Temp Zone", restriction:"Locator Temp Zone = Item Temp Zone", sortCriteria:"Nearest Locator" }],
      "Picking": [{ name:"FEFO Cold Chain", restriction:"Lot Status = Available", sortCriteria:"FEFO (First Expiry First Out)" }],
      "Task Type": [{ name:"Auto-assign Putaway", restriction:"", sortCriteria:"Fixed Sequence" }],
      "Cost Group": [{ name:"Default Cold Storage", restriction:"Subinventory = CHILL-01", sortCriteria:"Fixed Sequence" }],
      "Label Format": [{ name:"Cold LPN Label", restriction:"Temp Zone is set", sortCriteria:"Fixed Sequence" }],
    },
  },

  receivingOptions: {
    title: "Receiving Options", subtitle: "Inbound Setup", single:true,
    fields: [
      { key:"org", label:"Organization", type:"select", options:["CFS-DEL","3PL-MUM"] },
      { key:"receiptNumbering", label:"Receipt Numbering", type:"select", options:["Automatic"] },
      { key:"overReceiptTolerancePct", label:"Over-Receipt Tolerance (%)", type:"number" },
      { key:"inspectionRequired", label:"Inspection Required by Default", type:"checkbox" },
      { key:"asnMatchingEnabled", label:"ASN Auto-Matching Enabled", type:"checkbox" },
    ],
    seed: { org:"CFS-DEL", receiptNumbering:"Automatic", overReceiptTolerancePct:5, inspectionRequired:true, asnMatchingEnabled:true },
  },

  releaseRules: {
    title: "Release Rules", subtitle: "Outbound Setup", twoTab:true,
    tabs: [
      { key:"pickSlip", label:"Pick Slip Grouping Rules", idKey:"name",
        columns:[["name","Rule Name"],["groupBy","Group By"]],
        fields:[
          { key:"name", label:"Rule Name", type:"text", required:true },
          { key:"groupBy", label:"Group By", type:"select", options:["Order","Zone","Carrier Route"] },
        ],
        seed:[{ name:"Group by Route", groupBy:"Carrier Route" }] },
      { key:"releaseSeq", label:"Release Sequence Rules", idKey:"name",
        columns:[["name","Rule Name"],["priority","Priority Basis"]],
        fields:[
          { key:"name", label:"Rule Name", type:"text", required:true },
          { key:"priority", label:"Priority Basis", type:"select", options:["Ship Date","Order Priority","Temp-Sensitive First"] },
        ],
        seed:[{ name:"Cold chain priority", priority:"Temp-Sensitive First" }] },
    ],
  },

  shippingParameters: {
    title: "Shipping Parameters", subtitle: "Outbound Setup", single:true,
    fields: [
      { key:"org", label:"Organization", type:"select", options:["CFS-DEL","3PL-MUM"] },
      { key:"defaultCarrier", label:"Default Carrier", type:"text" },
      { key:"docSetPrinting", label:"Auto-Print Doc Set", type:"checkbox" },
      { key:"coldChainSealRequired", label:"Cold Chain Seal Required", type:"checkbox" },
    ],
    seed: { org:"CFS-DEL", defaultCarrier:"", docSetPrinting:true, coldChainSealRequired:true },
  },
};

/* ============================================================
   NAV TREE
   ============================================================ */

const NAV = [
  { group:"Warehouse Setup", icon: Warehouse, items:[
    { id:"organizations", label:"Organizations", icon: Building2 },
    { id:"orgParameters", label:"Org Parameters", icon: SlidersHorizontal },
    { id:"subinventories", label:"Subinventories", icon: Boxes },
    { id:"locators", label:"Stock Locators", icon: MapPin },
    { id:"dockStaging", label:"Dock ↔ Staging Lane", icon: Truck },
  ]},
  { group:"Material Setup", icon: Package, items:[
    { id:"masterItems", label:"Master Items", icon: Package },
    { id:"materialStatus", label:"Material Status", icon: ClipboardList },
    { id:"valueSets", label:"Value Sets & Values", icon: ListChecks },
    { id:"flexSegments", label:"Flexfield Segments", icon: Layers },
    { id:"flexContext", label:"Flexfield Context Map", icon: Link2 },
    { id:"categories", label:"Categories", icon: Tag },
    { id:"categorySets", label:"Category Sets", icon: Tag },
    { id:"containerItem", label:"Container-Item Rel.", icon: Boxes },
  ]},
  { group:"Task Management Setup", icon: Users, items:[
    { id:"resources", label:"Resources", icon: Wrench },
    { id:"standardOperations", label:"Standard Operations", icon: ListChecks },
    { id:"departments", label:"Departments", icon: Building },
  ]},
  { group:"Compliance Labeling Setup", icon: Printer, items:[
    { id:"labelFormats", label:"Define Label Formats", icon: Printer },
    { id:"labelAssignment", label:"Assign Labels to Flows", icon: GitBranch },
  ]},
  { group:"WMS Rules Engine", icon: Route, items:[
    { id:"strategySearchOrder", label:"Strategy Search Order", icon: Route },
    { id:"wmsStrategies", label:"WMS Strategies", icon: Shuffle },
    { id:"strategyAssignment", label:"Strategy Assignment", icon: Target },
    { id:"wmsRules", label:"WMS Rules", icon: SlidersHorizontal },
  ]},
  { group:"Inbound Setup", icon: Inbox, items:[
    { id:"receivingOptions", label:"Receiving Options", icon: Inbox },
  ]},
  { group:"Outbound Setup", icon: Send, items:[
    { id:"releaseRules", label:"Release Rules", icon: Route },
    { id:"shippingParameters", label:"Shipping Parameters", icon: Send },
  ]},
];

/* ============================================================
   GENERIC PIECES
   ============================================================ */

function FieldInput({ field, value, onChange }) {
  const base = "w-full bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm text-slate-100 placeholder-slate-600 outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500/40 transition";
  if (field.type === "textarea") {
    const strVal = Array.isArray(value) ? value.join(", ") : (value ?? "");
    return (
      <textarea rows={2} className={base} placeholder={field.placeholder}
        value={strVal}
        onChange={e => onChange(field.derived ? e.target.value.split(",").map(s=>s.trim()).filter(Boolean) : e.target.value)} />
    );
  }
  if (field.type === "select") {
    return (
      <select className={base} value={value ?? ""} onChange={e => onChange(e.target.value)}>
        <option value="">— select —</option>
        {field.options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    );
  }
  if (field.type === "checkbox") {
    return (
      <button type="button" onClick={() => onChange(!value)}
        className={`flex items-center gap-2 px-3 py-2 rounded-md border text-sm transition ${value ? "bg-amber-500/10 border-amber-600 text-amber-400" : "bg-slate-900 border-slate-700 text-slate-500"}`}>
        <span className={`w-4 h-4 rounded flex items-center justify-center border ${value ? "bg-amber-500 border-amber-500" : "border-slate-600"}`}>
          {value && <Check size={12} className="text-slate-950" />}
        </span>
        {value ? "Yes" : "No"}
      </button>
    );
  }
  if (field.type === "number") {
    return <input type="number" className={base} placeholder={field.placeholder} value={value ?? ""} onChange={e => onChange(e.target.value === "" ? "" : Number(e.target.value))} />;
  }
  return <input type="text" className={base} placeholder={field.placeholder} value={value ?? ""} onChange={e => onChange(e.target.value)} />;
}

function RecordForm({ config, record, onCancel, onSave, onDelete }) {
  const [draft, setDraft] = useState(record || {});
  const [errors, setErrors] = useState({});

  function set(key, val) { setDraft(d => ({ ...d, [key]: val })); }

  function handleSave() {
    const errs = {};
    config.fields.forEach(f => { if (f.required && !draft[f.key]) errs[f.key] = "Required"; });
    if (Object.keys(errs).length) { setErrors(errs); return; }
    onSave(draft);
  }

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <div className="absolute inset-0 bg-slate-950/70" onClick={onCancel} />
      <div className="relative w-full max-w-md h-full bg-slate-900 border-l border-slate-700 shadow-2xl flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-amber-500 font-mono">{record ? "Edit record" : "New record"}</div>
            <h3 className="text-slate-100 font-semibold text-lg">{config.title}</h3>
          </div>
          <button onClick={onCancel} className="text-slate-500 hover:text-slate-200"><X size={18} /></button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
          {config.fields.map(f => (
            <div key={f.key}>
              <label className="block text-xs font-mono uppercase tracking-wide text-slate-400 mb-1.5">
                {f.label}{f.required && <span className="text-amber-500"> *</span>}
              </label>
              <FieldInput field={f} value={draft[f.key]} onChange={v => set(f.key, v)} />
              {errors[f.key] && <div className="text-xs text-red-400 mt-1">{errors[f.key]}</div>}
            </div>
          ))}
        </div>
        <div className="px-5 py-4 border-t border-slate-800 flex items-center justify-between gap-3">
          {record && onDelete ? (
            <button onClick={() => onDelete(record)} className="text-sm text-red-400 hover:text-red-300 flex items-center gap-1.5">
              <Trash2 size={14} /> Delete
            </button>
          ) : <span />}
          <div className="flex gap-2">
            <button onClick={onCancel} className="px-4 py-2 text-sm rounded-md border border-slate-700 text-slate-300 hover:bg-slate-800">Cancel</button>
            <button onClick={handleSave} className="px-4 py-2 text-sm rounded-md bg-amber-500 text-slate-950 font-medium hover:bg-amber-400">Save</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ListScreen({ config, records, setRecords }) {
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(null); // record being edited, or {} for new
  const idKey = config.idKey;

  const filtered = useMemo(() => {
    if (!query) return records;
    const q = query.toLowerCase();
    return records.filter(r => JSON.stringify(r).toLowerCase().includes(q));
  }, [records, query]);

  function handleSave(draft) {
    setRecords(prev => {
      const exists = prev.some(r => r[idKey] === (editing?.[idKey]));
      if (exists) return prev.map(r => r[idKey] === editing[idKey] ? draft : r);
      return [...prev, draft];
    });
    setEditing(null);
  }
  function handleDelete(rec) {
    setRecords(prev => prev.filter(r => r[idKey] !== rec[idKey]));
    setEditing(null);
  }

  return (
    <div>
      <ScreenHeader title={config.title} subtitle={config.subtitle} count={records.length} />
      <div className="flex items-center gap-3 mb-4">
        <div className="relative flex-1 max-w-xs">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600" />
          <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search records…"
            className="w-full bg-slate-900 border border-slate-700 rounded-md pl-8 pr-3 py-2 text-sm text-slate-200 placeholder-slate-600 outline-none focus:border-amber-500" />
        </div>
        <button onClick={() => setEditing({})} className="ml-auto flex items-center gap-1.5 bg-amber-500 text-slate-950 text-sm font-medium px-3.5 py-2 rounded-md hover:bg-amber-400">
          <Plus size={15} /> New
        </button>
      </div>

      <div className="border border-slate-800 rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-900 text-slate-500 text-xs uppercase tracking-wide font-mono">
              {config.columns.map(([k,label]) => <th key={k} className="text-left px-4 py-2.5 font-medium">{label}</th>)}
              <th className="w-10"></th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr><td colSpan={config.columns.length+1} className="text-center py-10 text-slate-600 text-sm font-mono">No records match.</td></tr>
            )}
            {filtered.map(r => (
              <tr key={r[idKey]} onClick={() => setEditing(r)} className="border-t border-slate-800 hover:bg-slate-900/70 cursor-pointer transition">
                {config.columns.map(([k]) => (
                  <td key={k} className="px-4 py-2.5 text-slate-300">
                    {typeof r[k] === "boolean" ? (r[k] ? <span className="text-cyan-400">Yes</span> : <span className="text-slate-600">No</span>)
                      : Array.isArray(r[k]) ? `${r[k].length} value${r[k].length===1?"":"s"}` : (r[k] ?? "—")}
                  </td>
                ))}
                <td className="px-3"><Pencil size={13} className="text-slate-600" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing !== null && (
        <RecordForm config={config} record={Object.keys(editing).length ? editing : null}
          onCancel={() => setEditing(null)} onSave={handleSave} onDelete={handleDelete} />
      )}
    </div>
  );
}

function SettingsScreen({ config, record, setRecord }) {
  const [draft, setDraft] = useState(record);
  const [saved, setSaved] = useState(false);
  function set(k,v){ setDraft(d=>({...d,[k]:v})); setSaved(false); }
  function save(){ setRecord(draft); setSaved(true); setTimeout(()=>setSaved(false), 1800); }
  return (
    <div>
      <ScreenHeader title={config.title} subtitle={config.subtitle} />
      <div className="max-w-lg border border-slate-800 rounded-lg bg-slate-900/40 p-6 space-y-4">
        {config.fields.map(f => (
          <div key={f.key}>
            <label className="block text-xs font-mono uppercase tracking-wide text-slate-400 mb-1.5">{f.label}</label>
            <FieldInput field={f} value={draft[f.key]} onChange={v=>set(f.key,v)} />
          </div>
        ))}
        <div className="pt-2 flex items-center gap-3">
          <button onClick={save} className="px-4 py-2 text-sm rounded-md bg-amber-500 text-slate-950 font-medium hover:bg-amber-400">Save Settings</button>
          {saved && <span className="text-xs text-cyan-400 font-mono flex items-center gap-1"><Check size={13}/> Saved</span>}
        </div>
      </div>
    </div>
  );
}

function MatrixScreen({ config, grid, setGrid }) {
  function toggle(row, col) {
    setGrid(g => {
      const current = g[row] || [];
      const next = current.includes(col) ? current.filter(c=>c!==col) : [...current, col];
      return { ...g, [row]: next };
    });
  }
  return (
    <div>
      <ScreenHeader title={config.title} subtitle={config.subtitle} />
      <div className="border border-slate-800 rounded-lg overflow-x-auto">
        <table className="text-sm min-w-full">
          <thead>
            <tr>
              <th className="bg-slate-900 text-left px-4 py-2.5 text-xs uppercase tracking-wide text-slate-500 font-mono sticky left-0">—</th>
              {config.cols.map(c => <th key={c} className="bg-slate-900 px-4 py-2.5 text-xs uppercase tracking-wide text-slate-500 font-mono whitespace-nowrap">{c}</th>)}
            </tr>
          </thead>
          <tbody>
            {config.rows.map(r => (
              <tr key={r} className="border-t border-slate-800">
                <td className="px-4 py-2.5 text-slate-300 font-medium bg-slate-950/40 sticky left-0 whitespace-nowrap">{r}</td>
                {config.cols.map(c => {
                  const on = (grid[r]||[]).includes(c);
                  return (
                    <td key={c} className="px-4 py-2.5 text-center">
                      <button onClick={()=>toggle(r,c)} className={`w-6 h-6 rounded-md border flex items-center justify-center mx-auto transition ${on ? "bg-amber-500 border-amber-500" : "border-slate-700 hover:border-slate-500"}`}>
                        {on && <Check size={13} className="text-slate-950" />}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-600 font-mono mt-3">Click a cell to toggle the assignment. {config.rows.length} rows × {config.cols.length} columns.</p>
    </div>
  );
}

function RulesEngineScreen({ config, byType, setByType }) {
  const [activeType, setActiveType] = useState(config.ruleTypes[0]);
  const records = byType[activeType] || [];
  function setRecordsForType(updater) {
    setByType(prev => ({ ...prev, [activeType]: typeof updater === "function" ? updater(prev[activeType]||[]) : updater }));
  }
  return (
    <div>
      <ScreenHeader title={config.title} subtitle={config.subtitle} />
      <div className="flex gap-1.5 mb-5 flex-wrap">
        {config.ruleTypes.map(t => (
          <button key={t} onClick={()=>setActiveType(t)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-mono uppercase tracking-wide border transition ${activeType===t ? "bg-amber-500 border-amber-500 text-slate-950 font-semibold" : "border-slate-700 text-slate-400 hover:border-slate-500"}`}>
            {t}
          </button>
        ))}
      </div>
      <ListScreen config={{ ...config, title: `${activeType} Rules`, subtitle: null }} records={records} setRecords={setRecordsForType} />
    </div>
  );
}

function TwoTabScreen({ config, tabState, setTabState }) {
  const [activeTab, setActiveTab] = useState(config.tabs[0].key);
  const tabCfg = config.tabs.find(t => t.key === activeTab);
  const records = tabState[activeTab];
  function setRecordsForTab(updater) {
    setTabState(prev => ({ ...prev, [activeTab]: typeof updater === "function" ? updater(prev[activeTab]) : updater }));
  }
  return (
    <div>
      <ScreenHeader title={config.title} subtitle={config.subtitle} />
      <div className="flex gap-1.5 mb-5">
        {config.tabs.map(t => (
          <button key={t.key} onClick={()=>setActiveTab(t.key)}
            className={`px-3.5 py-1.5 rounded-md text-xs font-mono uppercase tracking-wide border transition ${activeTab===t.key ? "bg-cyan-500/10 border-cyan-500 text-cyan-400 font-semibold" : "border-slate-700 text-slate-400 hover:border-slate-500"}`}>
            {t.label}
          </button>
        ))}
      </div>
      <ListScreen config={tabCfg} records={records} setRecords={setRecordsForTab} />
    </div>
  );
}

function ScreenHeader({ title, subtitle, count }) {
  return (
    <div className="mb-5">
      <div className="flex items-baseline gap-3 flex-wrap">
        <h2 className="text-xl font-semibold text-slate-100 tracking-tight">{title}</h2>
        {typeof count === "number" && <span className="text-xs font-mono text-slate-500">{count} record{count===1?"":"s"}</span>}
      </div>
      {subtitle && <p className="text-xs font-mono uppercase tracking-wider text-cyan-500 mt-1">{subtitle}</p>}
    </div>
  );
}

/* ============================================================
   APP
   ============================================================ */

export default function SetupModule() {
  const [activeId, setActiveId] = useState("organizations");
  const [openGroups, setOpenGroups] = useState(() => new Set(NAV.map(g => g.group)));

  // one state bucket per screen id, seeded from CONFIGS
  const [store, setStore] = useState(() => {
    const s = {};
    Object.entries(CONFIGS).forEach(([id, cfg]) => {
      if (cfg.matrix) s[id] = cfg.seedGrid;
      else if (cfg.single) s[id] = cfg.seed;
      else if (cfg.ruleEngine) s[id] = cfg.seedByType;
      else if (cfg.twoTab) { const t = {}; cfg.tabs.forEach(tab => t[tab.key] = tab.seed); s[id] = t; }
      else s[id] = cfg.seed;
    });
    return s;
  });

  function toggleGroup(g) {
    setOpenGroups(prev => {
      const next = new Set(prev);
      next.has(g) ? next.delete(g) : next.add(g);
      return next;
    });
  }

  const config = CONFIGS[activeId];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans flex">
      <style>{`
        .font-mono-nav { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
      `}</style>

      {/* SIDEBAR */}
      <aside className="w-72 shrink-0 border-r border-slate-800 bg-slate-900/40 h-screen sticky top-0 overflow-y-auto">
        <div className="px-5 py-5 border-b border-slate-800">
          <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-amber-500 flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" /> ColdChain Nexus
          </div>
          <h1 className="text-slate-100 font-semibold text-lg mt-1">Setup Module</h1>
          <p className="text-xs text-slate-500 mt-1">24 configuration screens · WMS core setup</p>
        </div>
        <nav className="p-3">
          {NAV.map(group => {
            const GIcon = group.icon;
            const open = openGroups.has(group.group);
            return (
              <div key={group.group} className="mb-1">
                <button onClick={() => toggleGroup(group.group)}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-md text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 transition text-left">
                  <ChevronRight size={13} className={`transition-transform shrink-0 ${open ? "rotate-90 text-amber-500" : "text-slate-600"}`} />
                  <GIcon size={14} className="shrink-0 text-slate-500" />
                  <span className="text-xs font-mono uppercase tracking-wide truncate">{group.group}</span>
                </button>
                {open && (
                  <div className="ml-4 border-l border-slate-800 pl-2 mt-0.5 mb-1.5">
                    {group.items.map(item => {
                      const Icon = item.icon;
                      const active = activeId === item.id;
                      return (
                        <button key={item.id} onClick={() => setActiveId(item.id)}
                          className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm text-left transition ${active ? "bg-amber-500/10 text-amber-400 font-medium" : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"}`}>
                          <Icon size={13} className="shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
      </aside>

      {/* MAIN */}
      <main className="flex-1 min-w-0 px-8 py-7">
        {config.matrix && (
          <MatrixScreen config={config} grid={store[activeId]} setGrid={(u)=>setStore(s=>({...s,[activeId]: typeof u==="function"?u(s[activeId]):u}))} />
        )}
        {config.single && (
          <SettingsScreen config={config} record={store[activeId]} setRecord={(r)=>setStore(s=>({...s,[activeId]:r}))} />
        )}
        {config.ruleEngine && (
          <RulesEngineScreen config={config} byType={store[activeId]} setByType={(u)=>setStore(s=>({...s,[activeId]: typeof u==="function"?u(s[activeId]):u}))} />
        )}
        {config.twoTab && (
          <TwoTabScreen config={config} tabState={store[activeId]} setTabState={(u)=>setStore(s=>({...s,[activeId]: typeof u==="function"?u(s[activeId]):u}))} />
        )}
        {!config.matrix && !config.single && !config.ruleEngine && !config.twoTab && (
          <ListScreen config={config} records={store[activeId]} setRecords={(u)=>setStore(s=>({...s,[activeId]: typeof u==="function"?u(s[activeId]):u}))} />
        )}
      </main>
    </div>
  );
}
