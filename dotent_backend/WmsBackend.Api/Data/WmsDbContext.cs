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
    public DbSet<ClientCompany> Clients => Set<ClientCompany>();
    public DbSet<Supplier> Suppliers => Set<Supplier>();
    public DbSet<SkuItem> Skus => Set<SkuItem>();
    public DbSet<FuaItem> Fuas => Set<FuaItem>();
    public DbSet<GrnItem> Grns => Set<GrnItem>();
    public DbSet<GrnLineItem> GrnLineItems => Set<GrnLineItem>();
    public DbSet<PutawayTask> PutawayTasks => Set<PutawayTask>();
    public DbSet<DispatchItem> Dispatches => Set<DispatchItem>();
    public DbSet<CalendarTask> CalendarTasks => Set<CalendarTask>();
    public DbSet<WaveItem> Waves => Set<WaveItem>();
    public DbSet<OrderItem> Orders => Set<OrderItem>();
    public DbSet<PickTask> PickTasks => Set<PickTask>();
    public DbSet<CartonItem> Cartons => Set<CartonItem>();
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

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<SetupMasterRecord>()
            .HasKey(s => new { s.Id, s.ScreenId });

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

            if (!string.IsNullOrEmpty(claimId)) return claimId;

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

        // 3. Fallback to first active user in database (e.g., usr-01) if unauthenticated
        var defaultUser = Users.Select(u => u.Id).FirstOrDefault();
        return defaultUser ?? "usr-01";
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
                if (string.IsNullOrEmpty(entry.Entity.CreatedBy))
                    entry.Entity.CreatedBy = activeUserId;
                if (string.IsNullOrEmpty(entry.Entity.UpdatedAt))
                    entry.Entity.UpdatedAt = now;
                if (string.IsNullOrEmpty(entry.Entity.UpdatedBy))
                    entry.Entity.UpdatedBy = activeUserId;
            }
            else if (entry.State == EntityState.Modified)
            {
                entry.Entity.UpdatedAt = now;
                entry.Entity.UpdatedBy = activeUserId;
            }
        }
    }
}
