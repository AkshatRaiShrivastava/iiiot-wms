# Cold Storage WMS — Role-Wise Workflow Diagram & Matrix

This document outlines the complete **Role-Wise Operational Workflow** across all 9 user roles in the Cold Storage Warehouse Management System (WMS), detailing responsibilities, decision gates, document handoffs, and status transitions.

---

## 1. End-to-End Role-Wise Workflow Swimlane (Mermaid)

```mermaid
flowchart TD
    %% Role 1: Procurement Manager
    subgraph Role1 ["👨‍💼 Role 1: Procurement Manager"]
        A1["Create Purchase Order (PO)"] -->|Submit PO| A2["Review PO Revisions"]
        A2 -->|Approve PO| A3["Auto-Email PO to Supplier"]
    end

    %% Role 2: Supplier / Carrier
    subgraph Role2 ["🚚 Role 2: Supplier / Transporter"]
        B1["Receive Issued PO"] --> B2["Register Advance Shipping Notice (ASN)"]
        B2 -->|Input Vehicle, Driver & Reefer Temp| B3["Submit ASN for Approval"]
        B4["Receive Revision Request"] -->|Resubmit Date/Truck| B3
    end

    %% Role 3: Inbound Logistics Manager
    subgraph Role3 ["🏢 Role 3: Inbound Logistics Manager"]
        C1{"Review Pending ASN"} -->|"✓ Approve"| C2["ASN Status: In Transit"]
        C1 -->|"⚠️ Request Revision"| B4
    end

    %% Role 4: Gate Security Operator
    subgraph Role4 ["🚪 Role 4: Gate Security Operator"]
        D1["Truck Arrives at Gate"] --> D2["Verify ANPR & Seal ID"]
        D2 --> D3["Assign Physical Unloading Dock (Dock 01-04)"]
        D3 --> D4["Status: Arrived at Gate"]
    end

    %% Role 5: Inbound Receiving Officer (GRN Clerk)
    subgraph Role5 ["📦 Role 5: Inbound Receiving Officer (GRN Clerk)"]
        E1["Select Gate-Arrived ASN / PO"] --> E2["Physical Tally & Line Item Intake"]
        E2 -->|If Defects Found| E3["📸 Damage Reporting (Damaged Qty, Type & Photo/Video Proof)"]
        E3 --> E4["Submit Inbound GRN"]
        E2 -->|If Clean Intake| E4
        E4 --> E5["📄 Print GRN Report & 📧 Email Supplier Copy"]
    end

    %% Role 6: Shift Manager
    subgraph Role6 ["👨‍💼 Role 6: Shift / Warehouse Manager"]
        F1{"Check Intake Variance"} -->|If Shortage / Overage| F2["Manager Variance Authorization"]
        F2 -->|Approve Variance| F3["Release to QC Queue"]
        F1 -->|No Variance| F3
    end

    %% Role 7: Quality Control (QC) Inspector
    subgraph Role7 ["🔬 Role 7: Quality Control (QC) Inspector"]
        G1["Open QC Inspection Queue"] --> G2["Review Reported Damage & View Attachments"]
        G2 --> G3{"Line Item QC Decision"}
        G3 -->|"✓ Pass (Green)"| G4["Route: Standard Storage Racks (Blast A1 / Ambient C)"]
        G3 -->|"⏸ Hold (Amber)"| G5["Route: QC Hold Zone (Bin H-01)"]
        G3 -->|"⚠ Fail (Red)"| G6["Route: Quarantine Zone (Bin QZ-01-A)"]
    end

    %% Role 8: Forklift Putaway Operator
    subgraph Role8 ["🚜 Role 8: Forklift Putaway Driver"]
        H1["Receive Directed Putaway Task"] --> H2["Pick Pallet at Dock & Move to Assigned Bin"]
        H2 --> H3["Scan Destination Bin Barcode"]
        H3 --> H4["Stock Activated in Inventory (Module 07)"]
    end

    %% Role 9: Safety & Quality Officer
    subgraph Role9 ["🛡️ Role 9: Safety & Quality Officer (Module 26)"]
        I1["Review Isolated Items in QC Hold & Quarantine"] --> I2{"Disposition Directive"}
        I2 -->|"🗑 Scrap"| I3["Bio-Disposal Certificate Logged (Status: SCRAPPED)"]
        I2 -->|"🚚 Return to Vendor"| I4["RMA # & Credit Note Logged (Status: RTV)"]
        I2 -->|"✓ Re-Inspect Release"| H4
    end

    %% Workflow Connections Between Roles
    A3 --> B1
    B3 --> C1
    C2 --> D1
    D4 --> E1
    E4 --> F1
    F3 --> G1
    G4 --> H1
    G5 --> H1
    G6 --> H1
    G5 --> I1
    G6 --> I1
```

---

## 2. Detailed Role Responsibility & Action Matrix

| Role Title | Module ID | Primary Responsibilities | System Inputs & Outputs |
| :--- | :--- | :--- | :--- |
| **1. Procurement Manager** | **Module 25** (PO Creation) | • Create & manage Purchase Orders<br>• Review & approve PO revisions<br>• Dispatch automated supplier PO emails | **Input**: Supplier, SKUs, Qty, Unit Price<br>**Output**: Issued PO (`Pending Approval` $\rightarrow$ `Approved`) |
| **2. Supplier / Carrier** | **Module 08** (ASN Management) | • Register Advance Shipping Notices<br>• Enter vehicle plate, driver phone, reefer target temp<br>• Reschedule arrival if revision requested | **Input**: PO Link, Truck Plate, Driver Info, Shipped Qty<br>**Output**: Registered ASN (`Pending Approval`) |
| **3. Inbound Logistics Manager** | **Module 08** (ASN Management) | • Review incoming ASNs for gate capacity<br>• Approve shipment transit or request reschedule | **Input**: Dock schedule, arrival date<br>**Output**: ASN `In Transit` or `Revision Requested` |
| **4. Gate Security Operator** | **Module 08** (Yard / Gate Ops) | • Scan arriving reefer trucks at gate<br>• Verify container & security seal IDs<br>• Assign physical unloading dock | **Input**: Truck arrival, Dock selection (Dock 01-04)<br>**Output**: Gate Status `Occupied`, ASN `Arrived at Gate` |
| **5. Inbound Receiving Officer (GRN Clerk)** | **Module 03** (Inbound GRN) | • Perform dock intake & physical tally<br>• Log damaged units with photo/video proof<br>• Submit GRN, print report & email supplier copy | **Input**: Received Qty, Damage Type, Proof Uploads<br>**Output**: GRN Document (`Pending QC`), Printed/Emailed Report |
| **6. Shift / Warehouse Manager** | **Module 03** (Variance Verification) | • Authorize quantity discrepancies (Shortage/Excess)<br>• Validate supplier invoice against physical receipt | **Input**: Tally variance, Manager Remarks<br>**Output**: Approved Variance $\rightarrow$ Released to QC Queue |
| **7. Quality Control (QC) Inspector** | **Module 03** (QC Inspection) | • Perform line-item quality checks<br>• Inspect uploaded damage proof attachments<br>• Assign disposition (*Pass*, *Hold*, *Fail*) | **Input**: QC Status per line item, Inspection remarks<br>**Output**: Target Location Routing (*Storage*, *Hold*, *Quarantine*) |
| **8. Forklift Putaway Operator** | **Module 04** (Putaway Task Execution) | • Execute directed forklift putaway tasks<br>• Pick up pallets from receiving dock<br>• Scan destination bin barcodes to confirm stock | **Input**: Barcode scans, RF terminal confirmations<br>**Output**: Active Available/Hold Stock in **Module 07** |
| **9. Safety & Quality Officer** | **Module 26** (QC Hold & Disposition) | • Audit isolated defective/hold inventory<br>• Execute final disposition directives (*Scrap*, *RTV*, *Release*) | **Input**: Bio-Disposal Cert #, RMA #, Credit Note #<br>**Output**: Final Status (`SCRAPPED`, `RTV`, `AVAILABLE`) |

---

## 3. Document & Status Transition Lifecycle

```mermaid
stateDiagram-v2
    [*] --> PO_Draft: 1. Procurement Manager Creates PO
    PO_Draft --> PO_PendingApproval: Submit PO
    PO_PendingApproval --> PO_Approved: Procurement Manager Approval
    PO_PendingApproval --> PO_RevisionRequested: Revision Requested

    PO_Approved --> ASN_PendingApproval: 2. Transporter Registers ASN
    ASN_PendingApproval --> ASN_InTransit: 3. Inbound Manager Approves ASN
    ASN_InTransit --> ASN_ArrivedAtGate: 4. Security Assigns Dock 03

    ASN_ArrivedAtGate --> GRN_PendingQC: 5. GRN Clerk Submits Receipt & Prints Report
    GRN_PendingQC --> QC_Passed: 6. QC Inspector Passes Item
    GRN_PendingQC --> QC_Hold: 6. QC Inspector Places Item on Hold
    GRN_PendingQC --> QC_Failed: 6. QC Inspector Fails Item (Quarantine)

    QC_Passed --> Available_Stock: 7. Forklift Putaway to Blast A1
    QC_Hold --> Scrapped: 8. Safety Officer Scrap Directive
    QC_Hold --> RTV: 8. Safety Officer RTV Directive
    QC_Failed --> Scrapped: 8. Safety Officer Scrap Directive
    QC_Failed --> RTV: 8. Safety Officer RTV Directive

    Available_Stock --> [*]
    Scrapped --> [*]
    RTV --> [*]
```
