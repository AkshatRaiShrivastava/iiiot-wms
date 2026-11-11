using Microsoft.EntityFrameworkCore;
using System.Text.Json;
using WmsBackend.Api.Models;

namespace WmsBackend.Api.Data;

public class WmsDbContext : DbContext
{
    private readonly IHttpContextAccessor? _httpContextAccessor;

    public WmsDbContext(DbContextOptions<WmsDbContext> options, IHttpContextAccessor? httpContextAccessor = null) : base(options)
    {
        _httpContextAccessor = httpContextAccessor;
    }

    public DbSet<User> Users => Set<User>();
    public DbSet<UserGroup> UserGroups => Set<UserGroup>();
    public DbSet<UserProfile> UserProfiles => Set<UserProfile>();
    public DbSet<RoleMaster> Roles => Set<RoleMaster>();
    public DbSet<SkillMaster> Skills => Set<SkillMaster>();
    public DbSet<UserSkillMapping> UserSkills => Set<UserSkillMapping>();
    public DbSet<EmployeeSkillItem> EmployeeSkills => Set<EmployeeSkillItem>();
    public DbSet<ClientCompany> Clients => Set<ClientCompany>();
    public DbSet<Supplier> Suppliers => Set<Supplier>();
    public DbSet<SkuItem> Skus => Set<SkuItem>();
    public DbSet<FuaItem> Fuas => Set<FuaItem>();
    public DbSet<GrnItem> Grns => Set<GrnItem>();
    public DbSet<GrnLineItem> GrnLineItems => Set<GrnLineItem>();
    public DbSet<GrnPalletLpn> GrnPalletLpns => Set<GrnPalletLpn>();
    public DbSet<PutawayTask> PutawayTasks => Set<PutawayTask>();
    public DbSet<DispatchItem> Dispatches => Set<DispatchItem>();
    public DbSet<CalendarTask> CalendarTasks => Set<CalendarTask>();
    public DbSet<WaveItem> Waves => Set<WaveItem>();
    public DbSet<OrderItem> Orders => Set<OrderItem>();
    public DbSet<PickTask> PickTasks => Set<PickTask>();
    public DbSet<CartonItem> Cartons => Set<CartonItem>();
    public DbSet<WmsWaveTemplate> WaveTemplates => Set<WmsWaveTemplate>();
    public DbSet<WmsDelivery> Deliveries => Set<WmsDelivery>();
    public DbSet<WmsPickSlip> PickSlips => Set<WmsPickSlip>();
    public DbSet<CycleCountVariance> CycleVariances => Set<CycleCountVariance>();
    public DbSet<SensorItem> Sensors => Set<SensorItem>();
    public DbSet<RfidEvent> RfidEvents => Set<RfidEvent>();
    public DbSet<CameraItem> Cameras => Set<CameraItem>();
    public DbSet<AnprEvent> AnprEvents => Set<AnprEvent>();
    public DbSet<AlertItem> Alerts => Set<AlertItem>();
    public DbSet<PredictiveInsight> PredictiveInsights => Set<PredictiveInsight>();
    public DbSet<EquipmentItem> Equipments => Set<EquipmentItem>();
    public DbSet<LocationNode> Locations => Set<LocationNode>();
    public DbSet<TransportCompany> Transporters => Set<TransportCompany>();
    public DbSet<DriverItem> Drivers => Set<DriverItem>();
    public DbSet<RegionConfig> Regions => Set<RegionConfig>();
    public DbSet<ReceptionDocumentConfig> DocConfigs => Set<ReceptionDocumentConfig>();
    public DbSet<CargoTransportTypeConfig> CargoTypes => Set<CargoTransportTypeConfig>();
    public DbSet<IntegrationConnection> Integrations => Set<IntegrationConnection>();
    public DbSet<PurchaseOrder> PurchaseOrders => Set<PurchaseOrder>();
    public DbSet<PoLineItem> PoLineItems => Set<PoLineItem>();
    public DbSet<AsnNotice> AsnNotices => Set<AsnNotice>();
    public DbSet<AsnLineItem> AsnLineItems => Set<AsnLineItem>();
    public DbSet<QcDispositionRecord> QcDispositions => Set<QcDispositionRecord>();
    public DbSet<WarehouseGate> WarehouseGates => Set<WarehouseGate>();

    // Location Hierarchy & Master Setup DbSets
    public DbSet<WarehouseOrganization> WarehouseOrganizations => Set<WarehouseOrganization>();
    public DbSet<Subinventory> Subinventories => Set<Subinventory>();
    public DbSet<ZoneStorageLine> ZoneStorageLines => Set<ZoneStorageLine>();
    public DbSet<AisleRack> AisleRacks => Set<AisleRack>();
    public DbSet<RackLayer> RackLayers => Set<RackLayer>();
    public DbSet<StockLocator> StockLocators => Set<StockLocator>();
    public DbSet<LocationHierarchyRecord> LocationHierarchies => Set<LocationHierarchyRecord>();
    public DbSet<SetupMasterRecord> SetupMasterRecords => Set<SetupMasterRecord>();
    public DbSet<ParentCompany> ParentCompanies => Set<ParentCompany>();
    public DbSet<AdminScopeAssignment> AdminScopeAssignments => Set<AdminScopeAssignment>();
    public DbSet<RootSuperuser> RootSuperusers => Set<RootSuperuser>();
    public DbSet<PoApprovalRule> PoApprovalRules => Set<PoApprovalRule>();
    public DbSet<LpnSequenceTracker> LpnSequenceTrackers => Set<LpnSequenceTracker>();
    public DbSet<EmailNotificationLog> EmailNotificationLogs => Set<EmailNotificationLog>();
    public DbSet<InAppNotification> InAppNotifications => Set<InAppNotification>();
    public DbSet<SupplierDebitNote> DebitNotes => Set<SupplierDebitNote>();
    public DbSet<SupplierDebitNoteItem> DebitNoteItems => Set<SupplierDebitNoteItem>();
    public DbSet<NavigationMenuItem> NavigationMenuItems => Set<NavigationMenuItem>();

    // New Modular Additions (Option A)
    public DbSet<WmsQaRejectionDetail> QaRejectionDetails => Set<WmsQaRejectionDetail>();
    public DbSet<WmsRmaHeader> RmaHeaders => Set<WmsRmaHeader>();
    public DbSet<WmsRmaLine> RmaLines => Set<WmsRmaLine>();
    public DbSet<WmsInventoryTransactionHistory> InventoryTransactionHistories => Set<WmsInventoryTransactionHistory>();

    // Security & Diagnostic Logs
    public DbSet<UserAccessLog> UserAccessLogs => Set<UserAccessLog>();
    public DbSet<SystemErrorLog> SystemErrorLogs => Set<SystemErrorLog>();
    public DbSet<SecurityAuditLog> SecurityAuditLogs => Set<SecurityAuditLog>();

    // Advanced Intralogistics & Genealogy
    public DbSet<WmsLpnNestingHistory> LpnNestingHistories => Set<WmsLpnNestingHistory>();
    public DbSet<WmsLotGenealogy> LotGenealogies => Set<WmsLotGenealogy>();

    // Reverse Logistics (Return to Vendor)
    public DbSet<WmsRtvOrder> RtvOrders => Set<WmsRtvOrder>();
    public DbSet<WmsRtvLine> RtvLines => Set<WmsRtvLine>();
    public DbSet<WmsRtvPickTask> RtvPickTasks => Set<WmsRtvPickTask>();

    // Hardware & Device Topology (Oracle WMS Contextual Architecture)
    public DbSet<WmsDeviceSpatialMapping> DeviceSpatialMappings => Set<WmsDeviceSpatialMapping>();
    public DbSet<WmsUserDeviceSession> UserDeviceSessions => Set<WmsUserDeviceSession>();
    public DbSet<WmsBusinessFlowLabelAssignment> BusinessFlowLabelAssignments => Set<WmsBusinessFlowLabelAssignment>();

    // Outbound Core Framework (Oracle WMS Standard)
    public DbSet<OrderLine> OrderLines => Set<OrderLine>();
    public DbSet<WmsSoftAllocation> SoftAllocations => Set<WmsSoftAllocation>();
    public DbSet<WmsCartonBoxMaster> CartonBoxMasters => Set<WmsCartonBoxMaster>();
    public DbSet<CartonLineItem> CartonLineItems => Set<CartonLineItem>();
    public DbSet<WmsDockStagingMapping> DockStagingMappings => Set<WmsDockStagingMapping>();
    public DbSet<WmsPickingRule> PickingRules => Set<WmsPickingRule>();
    public DbSet<WmsTaskTypeRule> TaskTypeRules => Set<WmsTaskTypeRule>();
    public DbSet<WmsOrderCartonAllocation> OrderCartonAllocations => Set<WmsOrderCartonAllocation>();
    public DbSet<WmsCrossdockRule> CrossdockRules => Set<WmsCrossdockRule>();
    public DbSet<WmsPickingStrategy> PickingStrategies => Set<WmsPickingStrategy>();
    public DbSet<WmsStrategyAssignment> StrategyAssignments => Set<WmsStrategyAssignment>();
    public DbSet<WmsTrip> Trips => Set<WmsTrip>();
    public DbSet<WmsTripStop> TripStops => Set<WmsTripStop>();
    public DbSet<WmsComplianceLabelRule> ComplianceLabelRules => Set<WmsComplianceLabelRule>();
    public DbSet<WmsOutboundCallbackLog> OutboundCallbackLogs => Set<WmsOutboundCallbackLog>();

    // Oracle WMS Cartonization & Container Configuration
    public DbSet<WmsContainerLoadRelationship> ContainerLoadRelationships => Set<WmsContainerLoadRelationship>();
    public DbSet<WmsCartonGroup> CartonGroups => Set<WmsCartonGroup>();
    public DbSet<WmsCartonizationRule> CartonizationRules => Set<WmsCartonizationRule>();

    // Oracle WMS Shipping Exceptions, Reason Codes & AR AutoInvoice Interface
    public DbSet<WmsTransactionReason> TransactionReasons => Set<WmsTransactionReason>();
    public DbSet<WmsRaInterfaceLine> RaInterfaceLines => Set<WmsRaInterfaceLine>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<EmployeeSkillItem>(e =>
        {
            e.ToTable("EmployeeSkills");
            e.HasKey(x => x.Id);
        });

        modelBuilder.Entity<EquipmentItem>(e =>
        {
            e.ToTable("Equipments");
            e.HasKey(x => x.Id);
        });

        modelBuilder.Entity<PickTask>(e =>
        {
            e.ToTable("PickTasks");
            e.HasKey(x => x.Id);
        });

        modelBuilder.Entity<DispatchItem>(e =>
        {
            e.ToTable("Dispatches");
            e.HasKey(x => x.Id);
        });

        modelBuilder.Entity<WmsTrip>(e =>
        {
            e.HasMany(t => t.Stops)
             .WithOne()
             .HasForeignKey(s => s.TripId);
        });

        modelBuilder.Entity<OrderItem>(e =>
        {
            e.HasMany(o => o.Lines)
             .WithOne()
             .HasForeignKey(l => l.OrderId);
        });

        modelBuilder.Entity<CartonItem>(e =>
        {
            e.HasMany(c => c.Items)
             .WithOne()
             .HasForeignKey(i => i.CartonId);
        });

        modelBuilder.Entity<OrderLine>(e =>
        {
            e.ToTable("OrderLines");
            e.HasKey(l => l.Id);
        });

        modelBuilder.Entity<WmsSoftAllocation>(e =>
        {
            e.ToTable("WmsSoftAllocations");
            e.HasKey(s => s.AllocationId);
        });

        modelBuilder.Entity<WmsCartonBoxMaster>(e =>
        {
            e.ToTable("WmsCartonBoxMaster");
            e.HasKey(b => b.BoxTypeCode);
            e.Property(b => b.MaxVolumeM3).ValueGeneratedOnAddOrUpdate();
        });

        modelBuilder.Entity<CartonLineItem>(e =>
        {
            e.ToTable("CartonLineItems");
            e.HasKey(c => c.Id);
        });

        modelBuilder.Entity<WmsDockStagingMapping>(e =>
        {
            e.ToTable("WmsDockStagingMappings");
            e.HasKey(m => m.Id);
        });

        modelBuilder.Entity<WmsContainerLoadRelationship>(e =>
        {
            e.ToTable("WmsContainerLoadRelationships");
            e.HasKey(r => r.Id);
        });

        modelBuilder.Entity<WmsCartonGroup>(e =>
        {
            e.ToTable("WmsCartonGroups");
            e.HasKey(g => g.Id);
        });

        modelBuilder.Entity<WmsCartonizationRule>(e =>
        {
            e.ToTable("WmsCartonizationRules");
            e.HasKey(r => r.Id);
        });

        modelBuilder.Entity<WmsPickingRule>(e =>
        {
            e.ToTable("WmsPickingRules");
            e.HasKey(r => r.RuleId);
        });

        modelBuilder.Entity<WmsDeviceSpatialMapping>(e =>
        {
            e.ToTable("Wms_Device_Spatial_Mappings");
            e.HasKey(m => m.Id);
        });

        modelBuilder.Entity<WmsUserDeviceSession>(e =>
        {
            e.ToTable("Wms_User_Device_Sessions");
            e.HasKey(s => s.Id);
        });

        modelBuilder.Entity<WmsBusinessFlowLabelAssignment>(e =>
        {
            e.ToTable("Wms_Business_Flow_Label_Assignments");
            e.HasKey(b => b.Id);
        });

        modelBuilder.Entity<SetupMasterRecord>()
            .HasKey(s => new { s.Id, s.ScreenId });

        modelBuilder.Entity<WmsRtvOrder>()
            .HasMany(o => o.Lines)
            .WithOne()
            .HasForeignKey(l => l.RtvOrderId);

        modelBuilder.Entity<NavigationMenuItem>()
            .Property(n => n.AllowedRoles)
            .HasConversion(
                v => JsonSerializer.Serialize(v, (JsonSerializerOptions?)null),
                v => JsonSerializer.Deserialize<List<string>>(v, (JsonSerializerOptions?)null) ?? new List<string>()
            );

        // Permissions conversion for RoleMaster
        modelBuilder.Entity<RoleMaster>()
            .Property(r => r.Permissions)
            .HasConversion(
                v => JsonSerializer.Serialize(v, (JsonSerializerOptions?)null),
                v => JsonSerializer.Deserialize<List<ModulePermissionRule>>(v, (JsonSerializerOptions?)null) ?? new List<ModulePermissionRule>()
            );

        // RequiredDocs conversion for GrnItem
        modelBuilder.Entity<GrnItem>()
            .Property(g => g.RequiredDocs)
            .HasConversion(
                v => JsonSerializer.Serialize(v, (JsonSerializerOptions?)null),
                v => JsonSerializer.Deserialize<List<GrnDoc>>(v, (JsonSerializerOptions?)null) ?? new List<GrnDoc>()
            );

        // Zones conversion for WaveItem
        modelBuilder.Entity<WaveItem>()
            .Property(w => w.Zones)
            .HasConversion(
                v => JsonSerializer.Serialize(v, (JsonSerializerOptions?)null),
                v => JsonSerializer.Deserialize<List<string>>(v, (JsonSerializerOptions?)null) ?? new List<string>()
            );

        // AssignedRoles and MemberUserIds conversion for UserGroup
        modelBuilder.Entity<UserGroup>()
            .Property(u => u.AssignedRoles)
            .HasConversion(
                v => JsonSerializer.Serialize(v, (JsonSerializerOptions?)null),
                v => JsonSerializer.Deserialize<List<string>>(v, (JsonSerializerOptions?)null) ?? new List<string>()
            );

        modelBuilder.Entity<UserGroup>()
            .Property(u => u.MemberUserIds)
            .HasConversion(
                v => JsonSerializer.Serialize(v, (JsonSerializerOptions?)null),
                v => JsonSerializer.Deserialize<List<string>>(v, (JsonSerializerOptions?)null) ?? new List<string>()
            );

        // DamageProofUrls conversion for GrnLineItem
        modelBuilder.Entity<GrnLineItem>()
            .Property(g => g.DamageProofUrls)
            .HasConversion(
                v => JsonSerializer.Serialize(v, (JsonSerializerOptions?)null),
                v => JsonSerializer.Deserialize<List<string>>(v, (JsonSerializerOptions?)null)
            );

        // RevisionHistory conversion for PurchaseOrder
        modelBuilder.Entity<PurchaseOrder>()
            .Property(p => p.RevisionHistory)
            .HasConversion(
                v => JsonSerializer.Serialize(v, (JsonSerializerOptions?)null),
                v => JsonSerializer.Deserialize<List<PoRevisionLog>>(v, (JsonSerializerOptions?)null)
            );

        // SupplierDebitNote items relationship
        modelBuilder.Entity<SupplierDebitNote>()
            .HasMany(d => d.Items)
            .WithOne()
            .HasForeignKey(i => i.DebitNoteId);

        // WmsRmaHeader lines relationship
        modelBuilder.Entity<WmsRmaHeader>()
            .HasMany(r => r.Lines)
            .WithOne()
            .HasForeignKey(l => l.RmaHeaderId)
            .OnDelete(DeleteBehavior.Cascade);

        // RevisionHistory conversion for AsnNotice
        modelBuilder.Entity<AsnNotice>()
            .Property(a => a.RevisionHistory)
            .HasConversion(
                v => JsonSerializer.Serialize(v, (JsonSerializerOptions?)null),
                v => JsonSerializer.Deserialize<List<AsnRevisionLog>>(v, (JsonSerializerOptions?)null)
            );

        modelBuilder.Entity<GrnItem>()
            .HasMany(g => g.LineItems)
            .WithOne()
            .HasForeignKey(l => l.GrnItemId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<GrnItem>()
            .HasMany(g => g.Pallets)
            .WithOne()
            .HasForeignKey(p => p.GrnItemId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<PurchaseOrder>()
            .HasMany(p => p.LineItems)
            .WithOne()
            .HasForeignKey(l => l.PurchaseOrderId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<AsnNotice>()
            .HasMany(a => a.Items)
            .WithOne()
            .HasForeignKey(l => l.AsnNoticeId)
            .OnDelete(DeleteBehavior.Cascade);

        // Location Master Decimal Configurations
        modelBuilder.Entity<ZoneStorageLine>(e => {
            e.Property(p => p.LengthM).HasColumnType("decimal(18,4)");
            e.Property(p => p.WidthM).HasColumnType("decimal(18,4)");
            e.Property(p => p.HeightM).HasColumnType("decimal(18,4)");
            e.Property(p => p.VolumeM3).HasColumnType("decimal(18,4)");
            e.Property(p => p.MaxWeightCapacityKg).HasColumnType("decimal(18,2)");
        });

        modelBuilder.Entity<AisleRack>(e => {
            e.Property(p => p.LengthM).HasColumnType("decimal(18,4)");
            e.Property(p => p.WidthM).HasColumnType("decimal(18,4)");
            e.Property(p => p.HeightM).HasColumnType("decimal(18,4)");
            e.Property(p => p.VolumeM3).HasColumnType("decimal(18,4)");
            e.Property(p => p.MaxWeightCapacityKg).HasColumnType("decimal(18,2)");
        });

        modelBuilder.Entity<RackLayer>(e => {
            e.Property(p => p.LengthM).HasColumnType("decimal(18,4)");
            e.Property(p => p.WidthM).HasColumnType("decimal(18,4)");
            e.Property(p => p.HeightM).HasColumnType("decimal(18,4)");
            e.Property(p => p.VolumeM3).HasColumnType("decimal(18,4)");
            e.Property(p => p.MaxWeightCapacityKg).HasColumnType("decimal(18,2)");
        });

        modelBuilder.Entity<StockLocator>(e => {
            e.Property(p => p.LengthM).HasColumnType("decimal(18,4)");
            e.Property(p => p.WidthM).HasColumnType("decimal(18,4)");
            e.Property(p => p.HeightM).HasColumnType("decimal(18,4)");
            e.Property(p => p.VolumeM3).HasColumnType("decimal(18,4)");
            e.Property(p => p.MaxWeightKgVal).HasColumnType("decimal(18,2)");
        });

        modelBuilder.Entity<WmsWaveTemplate>().ToTable("WmsWaveTemplates");
        modelBuilder.Entity<WmsDelivery>().ToTable("WmsDeliveries");
        modelBuilder.Entity<WmsPickSlip>().ToTable("WmsPickSlips");
    }

    private string GetCurrentUserId()
    {
        var httpContext = _httpContextAccessor?.HttpContext;
        if (httpContext != null)
        {
            // 1. Try JWT ClaimTypes.NameIdentifier or "id" / "userId"
            var claimId = httpContext.User?.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value
                       ?? httpContext.User?.FindFirst("id")?.Value
                       ?? httpContext.User?.FindFirst("userId")?.Value;

            if (!string.IsNullOrEmpty(claimId) && Users.Any(u => u.Id == claimId)) return claimId;

            // 2. Try HTTP Request Headers (X-User-Id or Current-User-Id)
            if (httpContext.Request.Headers.TryGetValue("X-User-Id", out var headerUserId) && !string.IsNullOrEmpty(headerUserId))
            {
                var candidate = headerUserId.ToString();
                if (Users.Any(u => u.Id == candidate)) return candidate;
            }
            if (httpContext.Request.Headers.TryGetValue("Current-User-Id", out var currentHeaderId) && !string.IsNullOrEmpty(currentHeaderId))
            {
                var candidate = currentHeaderId.ToString();
                if (Users.Any(u => u.Id == candidate)) return candidate;
            }
        }

        // 3. Fallback to first existing user in Users table
        var firstValidUserId = Users.Select(u => u.Id).FirstOrDefault();
        return firstValidUserId ?? "usr-00";
    }

    public override int SaveChanges()
    {
        UpdateAuditFields();
        return base.SaveChanges();
    }

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        UpdateAuditFields();
        return base.SaveChangesAsync(cancellationToken);
    }

    private void UpdateAuditFields()
    {
        var activeUserId = GetCurrentUserId();
        var now = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");

        foreach (var entry in ChangeTracker.Entries<AuditableEntity>())
        {
            if (entry.State == EntityState.Added)
            {
                if (string.IsNullOrEmpty(entry.Entity.CreatedAt))
                    entry.Entity.CreatedAt = now;
                if (string.IsNullOrEmpty(entry.Entity.CreatedBy) || !Users.Any(u => u.Id == entry.Entity.CreatedBy))
                    entry.Entity.CreatedBy = activeUserId;
                if (string.IsNullOrEmpty(entry.Entity.UpdatedAt))
                    entry.Entity.UpdatedAt = now;
                if (string.IsNullOrEmpty(entry.Entity.UpdatedBy) || !Users.Any(u => u.Id == entry.Entity.UpdatedBy))
                    entry.Entity.UpdatedBy = activeUserId;
            }
            else if (entry.State == EntityState.Modified)
            {
                entry.Entity.UpdatedAt = now;
                entry.Entity.UpdatedBy = activeUserId;

                // Preserve original CreatedAt and CreatedBy on UPDATE so they are never wiped to NULL
                var originalCreatedAt = entry.OriginalValues.GetValue<string?>(nameof(AuditableEntity.CreatedAt));
                var originalCreatedBy = entry.OriginalValues.GetValue<string?>(nameof(AuditableEntity.CreatedBy));

                if (!string.IsNullOrEmpty(originalCreatedAt))
                {
                    entry.Entity.CreatedAt = originalCreatedAt;
                    entry.Property(e => e.CreatedAt).IsModified = false;
                }
                else if (string.IsNullOrEmpty(entry.Entity.CreatedAt))
                {
                    entry.Entity.CreatedAt = now;
                }

                if (!string.IsNullOrEmpty(originalCreatedBy) && Users.Any(u => u.Id == originalCreatedBy))
                {
                    entry.Entity.CreatedBy = originalCreatedBy;
                    entry.Property(e => e.CreatedBy).IsModified = false;
                }
                else if (string.IsNullOrEmpty(entry.Entity.CreatedBy) || !Users.Any(u => u.Id == entry.Entity.CreatedBy))
                {
                    entry.Entity.CreatedBy = activeUserId;
                }
            }
        }
    }
}
