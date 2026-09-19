# Cold Storage WMS: Inbound Receiving & QC Disposition Workflows

This document outlines the complete visual workflow diagrams for the Inbound Goods Receipt (GRN), Individual Line Item Quality Check, Automated Zone Isolation, and QC Hold & Quarantine Disposition (Scrape / Return to Vendor) modules.

---

## 1. End-to-End Inbound Receiving & Quality Inspection Flow

```mermaid
flowchart TD
    A["🛒 Purchase Order Creation (Module 25)"] -->|Link PO or Free-Text Manual Entry| B["🚚 Truck Arrival & Dock Intake"]
    B --> C["📦 Inbound GRN Receiving (Module 03)"]
    C -->|Individual Steppers & Checkbox Selection| D["Set Line Item Quantities & Lots"]
    D -->|Submit Inbound GRN| E["Status: Pending QC"]
    
    E --> F["🔬 Quality Check Inspection Modal"]
    F -->|Operator Inspects Each Item| G{"Individual Item QC Decision"}
    
    G -->|"✓ Pass (Green)"| H["Automated Route: Storage Racks (Blast A1 / Ambient C)"]
    G -->|"⏸ Hold (Amber)"| I["Automated Route: QC Hold Zone (Bin H-01)"]
    G -->|"⚠ Fail (Red)"| J["Automated Route: Quarantine Zone (Bin QZ-01-A)"]
    
    H --> K["Forklift Putaway Task (Module 04)"]
    K --> L["Available Inventory Stock (Module 07)"]
    
    I --> M["Raise P1 Quality Alert & Route to Module 26"]
    J --> M
    
    M --> N["🛡️ QC Hold & Quarantine Disposition (Module 26)"]
```

---

## 2. QC Hold & Quarantine Disposition Workflow (Module 26)

```mermaid
flowchart LR
    subgraph Isolation ["Zone Isolation & Alerting"]
        A1["Quarantined Defect Items (Zone QZ-01-A)"]
        A2["QC Hold Items (Zone H-01)"]
    end

    subgraph Module26 ["Module 26: QC Hold & Quarantine Disposition Management"]
        B1["Safety Officer Dashboard"]
    end

    Isolation --> Module26

    subgraph Actions ["Disposition Action Directives"]
        C1["🗑 Scrape / Condemn"]
        C2["🚚 Return to Vendor (RTV)"]
        C3["✓ Release to Stock"]
    end

    B1 --> C1
    B1 --> C2
    B1 --> C3

    subgraph Execution ["Inventory Update & Audit Trail"]
        D1["Enter Bio-Disposal Cert # & Scrap Notes\nStatus: SCRAPPED"]
        D2["Enter RMA #, Transporter & Credit Note #\nStatus: RETURNED TO VENDOR"]
        D3["Enter Re-Inspection Approval Remarks\nStatus: AVAILABLE (Blast A1)"]
    end

    C1 --> D1
    C2 --> D2
    C3 --> D3
```

---

## 3. Inventory Storage Unit (FUA) Status Lifecycle

```mermaid
stateDiagram-v2
    [*] --> PendingQC: Inbound GRN Intake

    state PendingQC {
        [*] --> InspectionActive
    }

    InspectionActive --> Available: QC Passed
    InspectionActive --> QCHold: QC Hold Decision
    InspectionActive --> Quarantined: QC Failed Decision

    QCHold --> Available: Safety Re-Inspection Release
    QCHold --> Scrapped: Scrap & Condemn Directive
    QCHold --> ReturnedToVendor: RTV Supplier RMA Directive

    Quarantined --> Scrapped: Scrap & Condemn Directive
    Quarantined --> ReturnedToVendor: RTV Supplier RMA Directive

    Available --> Reserved: Order Wave Allocation
    Reserved --> Dispatched: Truck Loading & Gate Exit
    Dispatched --> [*]
```

---

## 📋 Summary of Key Module Responsibilities

| Module ID | Module Name | Primary Responsibilities |
| :--- | :--- | :--- |
| **Module 25** | Purchase Order Creation | Create & manage supplier POs, product master selection, manual free-text intake. |
| **Module 03** | Inbound GRN & Receiving | Dock receiving, PO linking, individual item quantity steppers, QC modal inspection. |
| **Module 04** | Receiving & Putaway | Executing forklift tasks, directed putaway to Blast/Ambient racks or Quarantine/Hold bins. |
| **Module 26** | QC Hold & Disposition | **Scrap/Condemn** disposal with Bio-Cert #, **Return to Vendor (RTV)** with RMA/Credit Note, **Release to Stock**. |
| **Module 07** | Inventory & Bin Lookup | Real-time pallet & storage unit balance tracking across cold storage rooms. |
