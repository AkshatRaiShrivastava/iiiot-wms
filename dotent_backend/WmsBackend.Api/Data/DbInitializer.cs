using Microsoft.EntityFrameworkCore;
using WmsBackend.Api.Models;

namespace WmsBackend.Api.Data;

public static class DbInitializer
{
    public static void Initialize(WmsDbContext context)
    {
        context.Database.EnsureCreated();

        if (context.Database.IsSqlServer())
        {
            try
            {
                context.Database.ExecuteSqlRaw(@"
                    IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'SetupMasterRecords')
                    BEGIN
                        CREATE TABLE [SetupMasterRecords] (
                            [Id] nvarchar(450) NOT NULL PRIMARY KEY,
                            [ScreenId] nvarchar(max) NULL,
                            [DataJson] nvarchar(max) NULL,
                            [CreatedAt] nvarchar(max) NULL,
                            [CreatedBy] nvarchar(max) NULL,
                            [UpdatedAt] nvarchar(max) NULL,
                            [UpdatedBy] nvarchar(max) NULL,
                            [Status] nvarchar(max) NULL
                        );
                    END

                    IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'WarehouseOrganizations')
                    BEGIN
                        CREATE TABLE [WarehouseOrganizations] (
                            [Id] nvarchar(450) NOT NULL PRIMARY KEY,
                            [Code] nvarchar(max) NULL,
                            [Name] nvarchar(max) NULL,
                            [Address] nvarchar(max) NULL,
                            [Timezone] nvarchar(max) NULL,
                            [DefaultCostGroup] nvarchar(max) NULL,
                            [LpnPrefix] nvarchar(max) NULL,
                            [LocatorControl] nvarchar(max) NULL,
                            [WmsEnabled] nvarchar(max) NULL,
                            [Status] nvarchar(max) NULL,
                            [CreatedAt] nvarchar(max) NULL,
                            [CreatedBy] nvarchar(max) NULL,
                            [UpdatedAt] nvarchar(max) NULL,
                            [UpdatedBy] nvarchar(max) NULL
                        );
                    END
                    ELSE
                    BEGIN
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('WarehouseOrganizations') AND name = 'ShortName') ALTER TABLE [WarehouseOrganizations] ADD [ShortName] nvarchar(max) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('WarehouseOrganizations') AND name = 'Type') ALTER TABLE [WarehouseOrganizations] ADD [Type] nvarchar(max) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('WarehouseOrganizations') AND name = 'Description') ALTER TABLE [WarehouseOrganizations] ADD [Description] nvarchar(max) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('WarehouseOrganizations') AND name = 'Address') ALTER TABLE [WarehouseOrganizations] ADD [Address] nvarchar(max) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('WarehouseOrganizations') AND name = 'DefaultCostGroup') ALTER TABLE [WarehouseOrganizations] ADD [DefaultCostGroup] nvarchar(max) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('WarehouseOrganizations') AND name = 'LocatorControl') ALTER TABLE [WarehouseOrganizations] ADD [LocatorControl] nvarchar(max) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('WarehouseOrganizations') AND name = 'LpnPrefix') ALTER TABLE [WarehouseOrganizations] ADD [LpnPrefix] nvarchar(max) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('WarehouseOrganizations') AND name = 'WmsEnabled') ALTER TABLE [WarehouseOrganizations] ADD [WmsEnabled] nvarchar(max) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('WarehouseOrganizations') AND name = 'CompanyId') ALTER TABLE [WarehouseOrganizations] ADD [CompanyId] nvarchar(max) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('WarehouseOrganizations') AND name = 'BusinessUnitId') ALTER TABLE [WarehouseOrganizations] ADD [BusinessUnitId] nvarchar(max) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('WarehouseOrganizations') AND name = 'ParentWarehouseId') ALTER TABLE [WarehouseOrganizations] ADD [ParentWarehouseId] nvarchar(max) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('WarehouseOrganizations') AND name = 'WarehouseGroupId') ALTER TABLE [WarehouseOrganizations] ADD [WarehouseGroupId] nvarchar(max) NULL;
                    END

                    IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'ParentCompanies')
                    BEGIN
                        CREATE TABLE [ParentCompanies] (
                            [Id] nvarchar(450) NOT NULL PRIMARY KEY,
                            [Code] nvarchar(max) NULL,
                            [Name] nvarchar(max) NULL,
                            [LegalName] nvarchar(max) NULL,
                            [TaxId] nvarchar(max) NULL,
                            [Industry] nvarchar(max) NULL,
                            [Country] nvarchar(max) NULL,
                            [Headquarters] nvarchar(max) NULL,
                            [ContactEmail] nvarchar(max) NULL,
                            [ContactPhone] nvarchar(max) NULL,
                            [Status] nvarchar(max) NULL,
                            [CreatedAt] nvarchar(max) NULL,
                            [CreatedBy] nvarchar(max) NULL,
                            [UpdatedAt] nvarchar(max) NULL,
                            [UpdatedBy] nvarchar(max) NULL
                        );
                    END

                    IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'AdminScopeAssignments')
                    BEGIN
                        CREATE TABLE [AdminScopeAssignments] (
                            [Id] nvarchar(450) NOT NULL PRIMARY KEY,
                            [UserId] nvarchar(max) NULL,
                            [UserName] nvarchar(max) NULL,
                            [UserEmail] nvarchar(max) NULL,
                            [Role] nvarchar(max) NULL,
                            [ParentCompanyId] nvarchar(max) NULL,
                            [ParentCompanyName] nvarchar(max) NULL,
                            [ScopeType] nvarchar(max) NULL,
                            [AssignedWarehouseId] nvarchar(max) NULL,
                            [AssignedWarehouseName] nvarchar(max) NULL,
                            [Status] nvarchar(max) NULL,
                            [CreatedAt] nvarchar(max) NULL,
                            [CreatedBy] nvarchar(max) NULL,
                            [UpdatedAt] nvarchar(max) NULL,
                            [UpdatedBy] nvarchar(max) NULL
                        );
                    END

                    IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'RootSuperusers')
                    BEGIN
                        CREATE TABLE [RootSuperusers] (
                            [Id] nvarchar(450) NOT NULL PRIMARY KEY,
                            [Username] nvarchar(max) NULL,
                            [FullName] nvarchar(max) NULL,
                            [Email] nvarchar(max) NULL,
                            [Phone] nvarchar(max) NULL,
                            [Role] nvarchar(max) NULL,
                            [IsConfigured] bit NOT NULL DEFAULT 1,
                            [ConfiguredAt] nvarchar(max) NULL,
                            [LastLoginAt] nvarchar(max) NULL,
                            [SecurityTokenId] nvarchar(max) NULL,
                            [Status] nvarchar(max) NULL,
                            [CreatedAt] nvarchar(max) NULL,
                            [CreatedBy] nvarchar(max) NULL,
                            [UpdatedAt] nvarchar(max) NULL,
                            [UpdatedBy] nvarchar(max) NULL
                        );
                    END

                    IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Subinventories')
                    BEGIN
                        CREATE TABLE [Subinventories] (
                            [Id] nvarchar(450) NOT NULL PRIMARY KEY,
                            [OrganizationId] nvarchar(max) NULL,
                            [Code] nvarchar(max) NULL,
                            [Description] nvarchar(max) NULL,
                            [Type] nvarchar(max) NULL,
                            [DefaultCostGroup] nvarchar(max) NULL,
                            [LocatorControlled] nvarchar(max) NULL,
                            [Status] nvarchar(max) NULL,
                            [CreatedAt] nvarchar(max) NULL,
                            [CreatedBy] nvarchar(max) NULL,
                            [UpdatedAt] nvarchar(max) NULL,
                            [UpdatedBy] nvarchar(max) NULL
                        );
                    END
                    ELSE
                    BEGIN
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Subinventories') AND name = 'Status') ALTER TABLE [Subinventories] ADD [Status] nvarchar(max) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Subinventories') AND name = 'DefaultCostGroup') ALTER TABLE [Subinventories] ADD [DefaultCostGroup] nvarchar(max) NULL;
                    END

                    IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'ZoneStorageLines')
                    BEGIN
                        CREATE TABLE [ZoneStorageLines] (
                            [Id] nvarchar(450) NOT NULL PRIMARY KEY,
                            [SubinventoryId] nvarchar(max) NULL,
                            [ZoneCode] nvarchar(max) NULL,
                            [StorageLine] nvarchar(max) NULL,
                            [Description] nvarchar(max) NULL,
                            [Status] nvarchar(max) NULL,
                            [CreatedAt] nvarchar(max) NULL,
                            [CreatedBy] nvarchar(max) NULL,
                            [UpdatedAt] nvarchar(max) NULL,
                            [UpdatedBy] nvarchar(max) NULL
                        );
                    END
                    ELSE
                    IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'ZoneStorageLines')
                    BEGIN
                        CREATE TABLE [ZoneStorageLines] (
                            [Id] nvarchar(450) NOT NULL PRIMARY KEY,
                            [SubinventoryId] nvarchar(max) NULL,
                            [ZoneCode] nvarchar(max) NULL,
                            [StorageLine] nvarchar(max) NULL,
                            [Description] nvarchar(max) NULL,
                            [Status] nvarchar(max) NULL,
                            [LengthM] decimal(18,4) NULL,
                            [WidthM] decimal(18,4) NULL,
                            [HeightM] decimal(18,4) NULL,
                            [VolumeM3] decimal(18,4) NULL,
                            [MaxWeightCapacityKg] decimal(18,2) NULL,
                            [TotalCapacityUnits] int NULL,
                            [CreatedAt] nvarchar(max) NULL,
                            [CreatedBy] nvarchar(max) NULL,
                            [UpdatedAt] nvarchar(max) NULL,
                            [UpdatedBy] nvarchar(max) NULL
                        );
                    END
                    ELSE
                    BEGIN
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('ZoneStorageLines') AND name = 'Description') ALTER TABLE [ZoneStorageLines] ADD [Description] nvarchar(max) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('ZoneStorageLines') AND name = 'LengthM') ALTER TABLE [ZoneStorageLines] ADD [LengthM] decimal(18,4) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('ZoneStorageLines') AND name = 'WidthM') ALTER TABLE [ZoneStorageLines] ADD [WidthM] decimal(18,4) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('ZoneStorageLines') AND name = 'HeightM') ALTER TABLE [ZoneStorageLines] ADD [HeightM] decimal(18,4) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('ZoneStorageLines') AND name = 'VolumeM3') ALTER TABLE [ZoneStorageLines] ADD [VolumeM3] decimal(18,4) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('ZoneStorageLines') AND name = 'MaxWeightCapacityKg') ALTER TABLE [ZoneStorageLines] ADD [MaxWeightCapacityKg] decimal(18,2) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('ZoneStorageLines') AND name = 'TotalCapacityUnits') ALTER TABLE [ZoneStorageLines] ADD [TotalCapacityUnits] int NULL;
                    END

                    IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'AisleRacks')
                    BEGIN
                        CREATE TABLE [AisleRacks] (
                            [Id] nvarchar(450) NOT NULL PRIMARY KEY,
                            [ZoneStorageLineId] nvarchar(max) NULL,
                            [AisleCode] nvarchar(max) NULL,
                            [RackCode] nvarchar(max) NULL,
                            [MaxWeightKg] nvarchar(max) NULL,
                            [Status] nvarchar(max) NULL,
                            [LengthM] decimal(18,4) NULL,
                            [WidthM] decimal(18,4) NULL,
                            [HeightM] decimal(18,4) NULL,
                            [VolumeM3] decimal(18,4) NULL,
                            [MaxWeightCapacityKg] decimal(18,2) NULL,
                            [TotalCapacityUnits] int NULL,
                            [CreatedAt] nvarchar(max) NULL,
                            [CreatedBy] nvarchar(max) NULL,
                            [UpdatedAt] nvarchar(max) NULL,
                            [UpdatedBy] nvarchar(max) NULL
                        );
                    END
                    ELSE
                    BEGIN
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('AisleRacks') AND name = 'MaxWeightKg') ALTER TABLE [AisleRacks] ADD [MaxWeightKg] nvarchar(max) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('AisleRacks') AND name = 'LengthM') ALTER TABLE [AisleRacks] ADD [LengthM] decimal(18,4) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('AisleRacks') AND name = 'WidthM') ALTER TABLE [AisleRacks] ADD [WidthM] decimal(18,4) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('AisleRacks') AND name = 'HeightM') ALTER TABLE [AisleRacks] ADD [HeightM] decimal(18,4) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('AisleRacks') AND name = 'VolumeM3') ALTER TABLE [AisleRacks] ADD [VolumeM3] decimal(18,4) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('AisleRacks') AND name = 'MaxWeightCapacityKg') ALTER TABLE [AisleRacks] ADD [MaxWeightCapacityKg] decimal(18,2) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('AisleRacks') AND name = 'TotalCapacityUnits') ALTER TABLE [AisleRacks] ADD [TotalCapacityUnits] int NULL;
                    END

                    IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'RackLayers')
                    BEGIN
                        CREATE TABLE [RackLayers] (
                            [Id] nvarchar(450) NOT NULL PRIMARY KEY,
                            [AisleRackId] nvarchar(max) NULL,
                            [LayerCode] nvarchar(max) NULL,
                            [Type] nvarchar(max) NULL,
                            [HeightMeters] nvarchar(max) NULL,
                            [Status] nvarchar(max) NULL,
                            [LengthM] decimal(18,4) NULL,
                            [WidthM] decimal(18,4) NULL,
                            [HeightM] decimal(18,4) NULL,
                            [VolumeM3] decimal(18,4) NULL,
                            [MaxWeightCapacityKg] decimal(18,2) NULL,
                            [TotalCapacityUnits] int NULL,
                            [CreatedAt] nvarchar(max) NULL,
                            [CreatedBy] nvarchar(max) NULL,
                            [UpdatedAt] nvarchar(max) NULL,
                            [UpdatedBy] nvarchar(max) NULL
                        );
                    END
                    ELSE
                    BEGIN
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('RackLayers') AND name = 'LengthM') ALTER TABLE [RackLayers] ADD [LengthM] decimal(18,4) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('RackLayers') AND name = 'WidthM') ALTER TABLE [RackLayers] ADD [WidthM] decimal(18,4) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('RackLayers') AND name = 'HeightM') ALTER TABLE [RackLayers] ADD [HeightM] decimal(18,4) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('RackLayers') AND name = 'VolumeM3') ALTER TABLE [RackLayers] ADD [VolumeM3] decimal(18,4) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('RackLayers') AND name = 'MaxWeightCapacityKg') ALTER TABLE [RackLayers] ADD [MaxWeightCapacityKg] decimal(18,2) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('RackLayers') AND name = 'TotalCapacityUnits') ALTER TABLE [RackLayers] ADD [TotalCapacityUnits] int NULL;
                    END

                    IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'StockLocators')
                    BEGIN
                        CREATE TABLE [StockLocators] (
                            [Id] nvarchar(450) NOT NULL PRIMARY KEY,
                            [RackLayerId] nvarchar(max) NULL,
                            [Code] nvarchar(max) NULL,
                            [Subinventory] nvarchar(max) NULL,
                            [CapacityUnits] int NOT NULL DEFAULT 0,
                            [Status] nvarchar(max) NULL,
                            [LengthM] decimal(18,4) NULL,
                            [WidthM] decimal(18,4) NULL,
                            [HeightM] decimal(18,4) NULL,
                            [VolumeM3] decimal(18,4) NULL,
                            [MaxWeightKgVal] decimal(18,2) NULL,
                            [CreatedAt] nvarchar(max) NULL,
                            [CreatedBy] nvarchar(max) NULL,
                            [UpdatedAt] nvarchar(max) NULL,
                            [UpdatedBy] nvarchar(max) NULL
                        );
                    END
                    ELSE
                    BEGIN
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('StockLocators') AND name = 'LengthM') ALTER TABLE [StockLocators] ADD [LengthM] decimal(18,4) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('StockLocators') AND name = 'WidthM') ALTER TABLE [StockLocators] ADD [WidthM] decimal(18,4) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('StockLocators') AND name = 'HeightM') ALTER TABLE [StockLocators] ADD [HeightM] decimal(18,4) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('StockLocators') AND name = 'VolumeM3') ALTER TABLE [StockLocators] ADD [VolumeM3] decimal(18,4) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('StockLocators') AND name = 'MaxWeightKgVal') ALTER TABLE [StockLocators] ADD [MaxWeightKgVal] decimal(18,2) NULL;
                    END

                    IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'LocationHierarchies')
                    BEGIN
                        CREATE TABLE [LocationHierarchies] (
                            [Id] nvarchar(450) NOT NULL PRIMARY KEY,
                            [Organization] nvarchar(max) NULL,
                            [Subinventory] nvarchar(max) NULL,
                            [ZoneStorageLine] nvarchar(max) NULL,
                            [AisleRack] nvarchar(max) NULL,
                            [RackLevelLayer] nvarchar(max) NULL,
                            [LocatorCode] nvarchar(max) NULL,
                            [CoordXYZ] nvarchar(max) NULL,
                            [OuterLpn] nvarchar(max) NULL,
                            [InnerLpn] nvarchar(max) NULL,
                            [ItemSku] nvarchar(max) NULL,
                            [SerialNumber] nvarchar(max) NULL,
                            [Status] nvarchar(max) NULL,
                            [CreatedAt] nvarchar(max) NULL,
                            [CreatedBy] nvarchar(max) NULL,
                            [UpdatedAt] nvarchar(max) NULL,
                            [UpdatedBy] nvarchar(max) NULL
                        );
                    END

                    IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'GrnPalletLpns')
                    BEGIN
                        CREATE TABLE [GrnPalletLpns] (
                            [Id] nvarchar(450) NOT NULL PRIMARY KEY,
                            [GrnItemId] nvarchar(450) NULL,
                            [GrnNumber] nvarchar(max) NULL,
                            [PalletNumber] int NOT NULL,
                            [PalletLpn] nvarchar(max) NULL,
                            [SkuCode] nvarchar(max) NULL,
                            [SkuDescription] nvarchar(max) NULL,
                            [Qty] float NOT NULL,
                            [Uom] nvarchar(max) NULL,
                            [LotNumber] nvarchar(max) NULL,
                            [ExpiryDate] nvarchar(max) NULL,
                            [TargetBin] nvarchar(max) NULL,
                            [TargetZone] nvarchar(max) NULL,
                            [PalletType] nvarchar(max) NULL,
                            [Stackability] nvarchar(max) NULL,
                            [Status] nvarchar(max) NULL,
                            [CreatedAt] nvarchar(max) NULL,
                            [CreatedBy] nvarchar(max) NULL,
                            [UpdatedAt] nvarchar(max) NULL,
                            [UpdatedBy] nvarchar(max) NULL
                        );
                    END

                    IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'LpnSequenceTrackers')
                    BEGIN
                        CREATE TABLE [LpnSequenceTrackers] (
                            [Id] nvarchar(450) NOT NULL PRIMARY KEY,
                            [FacilityCode] nvarchar(max) NULL,
                            [Year] int NOT NULL DEFAULT 2026,
                            [LastSequence] int NOT NULL DEFAULT 100,
                            [Status] nvarchar(max) NULL,
                            [CreatedAt] nvarchar(max) NULL,
                            [CreatedBy] nvarchar(max) NULL,
                            [UpdatedAt] nvarchar(max) NULL,
                            [UpdatedBy] nvarchar(max) NULL
                        );
                    END

                    IF EXISTS (SELECT * FROM sys.tables WHERE name = 'Users')
                    BEGIN
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Users') AND name = 'CompanyId') ALTER TABLE [Users] ADD [CompanyId] nvarchar(max) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Users') AND name = 'WarehouseId') ALTER TABLE [Users] ADD [WarehouseId] nvarchar(max) NULL;
                    END

                    IF EXISTS (SELECT * FROM sys.tables WHERE name = 'UserProfiles')
                    BEGIN
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('UserProfiles') AND name = 'CompanyId') ALTER TABLE [UserProfiles] ADD [CompanyId] nvarchar(max) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('UserProfiles') AND name = 'CompanyName') ALTER TABLE [UserProfiles] ADD [CompanyName] nvarchar(max) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('UserProfiles') AND name = 'WarehouseId') ALTER TABLE [UserProfiles] ADD [WarehouseId] nvarchar(max) NULL;
                    END

                    IF EXISTS (SELECT * FROM sys.tables WHERE name = 'Skus')
                    BEGIN
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Skus') AND name = 'CompanyId') ALTER TABLE [Skus] ADD [CompanyId] nvarchar(max) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Skus') AND name = 'WarehouseId') ALTER TABLE [Skus] ADD [WarehouseId] nvarchar(max) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Skus') AND name = 'UnitCost') ALTER TABLE [Skus] ADD [UnitCost] float NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Skus') AND name = 'UnitLength') ALTER TABLE [Skus] ADD [UnitLength] float NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Skus') AND name = 'UnitWidth') ALTER TABLE [Skus] ADD [UnitWidth] float NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Skus') AND name = 'UnitHeight') ALTER TABLE [Skus] ADD [UnitHeight] float NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Skus') AND name = 'UnitWeight') ALTER TABLE [Skus] ADD [UnitWeight] float NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Skus') AND name = 'UnitVolume') ALTER TABLE [Skus] ADD [UnitVolume] float NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Skus') AND name = 'ConversionFactor') ALTER TABLE [Skus] ADD [ConversionFactor] float NULL DEFAULT 25.0;
                    END

                    IF EXISTS (SELECT * FROM sys.tables WHERE name = 'GrnLineItems')
                    BEGIN
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('GrnLineItems') AND name = 'ConversionFactor') ALTER TABLE [GrnLineItems] ADD [ConversionFactor] float NULL DEFAULT 25.0;
                    END

                    IF EXISTS (SELECT * FROM sys.tables WHERE name = 'GrnPalletLpns')
                    BEGIN
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('GrnPalletLpns') AND name = 'UnitCost') ALTER TABLE [GrnPalletLpns] ADD [UnitCost] float NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('GrnPalletLpns') AND name = 'UnitLength') ALTER TABLE [GrnPalletLpns] ADD [UnitLength] float NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('GrnPalletLpns') AND name = 'UnitWidth') ALTER TABLE [GrnPalletLpns] ADD [UnitWidth] float NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('GrnPalletLpns') AND name = 'UnitHeight') ALTER TABLE [GrnPalletLpns] ADD [UnitHeight] float NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('GrnPalletLpns') AND name = 'UnitWeight') ALTER TABLE [GrnPalletLpns] ADD [UnitWeight] float NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('GrnPalletLpns') AND name = 'UnitVolume') ALTER TABLE [GrnPalletLpns] ADD [UnitVolume] float NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('GrnPalletLpns') AND name = 'TotalCost') ALTER TABLE [GrnPalletLpns] ADD [TotalCost] float NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('GrnPalletLpns') AND name = 'TotalWeightKg') ALTER TABLE [GrnPalletLpns] ADD [TotalWeightKg] float NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('GrnPalletLpns') AND name = 'TotalVolume') ALTER TABLE [GrnPalletLpns] ADD [TotalVolume] float NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('GrnPalletLpns') AND name = 'ConversionFactor') ALTER TABLE [GrnPalletLpns] ADD [ConversionFactor] float NULL DEFAULT 25.0;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('GrnPalletLpns') AND name = 'IsFullPallet') ALTER TABLE [GrnPalletLpns] ADD [IsFullPallet] bit NULL DEFAULT 1;
                    END

                    IF EXISTS (SELECT * FROM sys.tables WHERE name = 'Fuas')
                    BEGIN
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Fuas') AND name = 'UnitCost') ALTER TABLE [Fuas] ADD [UnitCost] float NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Fuas') AND name = 'UnitLength') ALTER TABLE [Fuas] ADD [UnitLength] float NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Fuas') AND name = 'UnitWidth') ALTER TABLE [Fuas] ADD [UnitWidth] float NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Fuas') AND name = 'UnitHeight') ALTER TABLE [Fuas] ADD [UnitHeight] float NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Fuas') AND name = 'UnitWeight') ALTER TABLE [Fuas] ADD [UnitWeight] float NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Fuas') AND name = 'UnitVolume') ALTER TABLE [Fuas] ADD [UnitVolume] float NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Fuas') AND name = 'TotalCost') ALTER TABLE [Fuas] ADD [TotalCost] float NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Fuas') AND name = 'TotalWeightKg') ALTER TABLE [Fuas] ADD [TotalWeightKg] float NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Fuas') AND name = 'TotalVolume') ALTER TABLE [Fuas] ADD [TotalVolume] float NULL;
                    END

                    IF EXISTS (SELECT * FROM sys.tables WHERE name = 'SetupMasterRecords')
                    BEGIN
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('SetupMasterRecords') AND name = 'CompanyId') ALTER TABLE [SetupMasterRecords] ADD [CompanyId] nvarchar(max) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('SetupMasterRecords') AND name = 'WarehouseId') ALTER TABLE [SetupMasterRecords] ADD [WarehouseId] nvarchar(max) NULL;
                    END

                    IF EXISTS (SELECT * FROM sys.tables WHERE name = 'Grns')
                    BEGIN
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Grns') AND name = 'PalletCount') ALTER TABLE [Grns] ADD [PalletCount] int NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Grns') AND name = 'PalletType') ALTER TABLE [Grns] ADD [PalletType] nvarchar(max) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Grns') AND name = 'PalletHeightM') ALTER TABLE [Grns] ADD [PalletHeightM] float NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Grns') AND name = 'PalletGrossWeightKg') ALTER TABLE [Grns] ADD [PalletGrossWeightKg] float NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Grns') AND name = 'Stackability') ALTER TABLE [Grns] ADD [Stackability] nvarchar(max) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Grns') AND name = 'TargetTemperatureZone') ALTER TABLE [Grns] ADD [TargetTemperatureZone] nvarchar(max) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Grns') AND name = 'PreAssignedZone') ALTER TABLE [Grns] ADD [PreAssignedZone] nvarchar(max) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Grns') AND name = 'PutawayStrategyDirective') ALTER TABLE [Grns] ADD [PutawayStrategyDirective] nvarchar(max) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Grns') AND name = 'SupplierEmail') ALTER TABLE [Grns] ADD [SupplierEmail] nvarchar(max) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Grns') AND name = 'EmailSent') ALTER TABLE [Grns] ADD [EmailSent] bit NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Grns') AND name = 'EmailSentAt') ALTER TABLE [Grns] ADD [EmailSentAt] nvarchar(max) NULL;
                    END

                    IF EXISTS (SELECT * FROM sys.tables WHERE name = 'PurchaseOrders')
                    BEGIN
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('PurchaseOrders') AND name = 'SupplierEmail') ALTER TABLE [PurchaseOrders] ADD [SupplierEmail] nvarchar(max) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('PurchaseOrders') AND name = 'EmailSent') ALTER TABLE [PurchaseOrders] ADD [EmailSent] bit NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('PurchaseOrders') AND name = 'EmailSentAt') ALTER TABLE [PurchaseOrders] ADD [EmailSentAt] nvarchar(max) NULL;
                    END

                    IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'EmailNotificationLogs')
                    BEGIN
                        CREATE TABLE [EmailNotificationLogs] (
                            [Id] nvarchar(450) NOT NULL PRIMARY KEY,
                            [RecipientEmail] nvarchar(max) NOT NULL,
                            [Subject] nvarchar(max) NOT NULL,
                            [NotificationType] nvarchar(max) NOT NULL,
                            [Status] nvarchar(max) NOT NULL,
                            [ErrorMessage] nvarchar(max) NULL,
                            [EntityId] nvarchar(max) NULL,
                            [EntityType] nvarchar(max) NULL,
                            [SentAt] nvarchar(max) NOT NULL,
                            [DurationMs] float NULL,
                            [CreatedAt] nvarchar(max) NULL,
                            [CreatedBy] nvarchar(max) NULL,
                            [UpdatedAt] nvarchar(max) NULL,
                            [UpdatedBy] nvarchar(max) NULL
                        );
                    END

                    IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'InAppNotifications')
                    BEGIN
                        CREATE TABLE [InAppNotifications] (
                            [Id] nvarchar(450) NOT NULL PRIMARY KEY,
                            [Title] nvarchar(max) NOT NULL,
                            [Message] nvarchar(max) NOT NULL,
                            [Category] nvarchar(max) NOT NULL,
                            [NotificationType] nvarchar(max) NOT NULL,
                            [Priority] nvarchar(max) NOT NULL DEFAULT 'Normal',
                            [EntityId] nvarchar(max) NULL,
                            [EntityType] nvarchar(max) NULL,
                            [ActionUrl] nvarchar(max) NULL,
                            [TargetSite] nvarchar(max) NULL,
                            [TargetUserId] nvarchar(max) NULL,
                            [TargetRole] nvarchar(max) NULL,
                            [IsRead] bit NOT NULL DEFAULT 0,
                            [ReadAt] nvarchar(max) NULL,
                            [CreatedAt] nvarchar(max) NULL,
                            [CreatedBy] nvarchar(max) NULL,
                            [UpdatedAt] nvarchar(max) NULL,
                            [UpdatedBy] nvarchar(max) NULL,
                            [IsDeleted] bit NOT NULL DEFAULT 0,
                            [DeletedAt] nvarchar(max) NULL,
                            [DeletedBy] nvarchar(max) NULL
                        );
                    END

                    IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'NavigationMenuItems')
                    BEGIN
                        CREATE TABLE [NavigationMenuItems] (
                            [Id] nvarchar(450) NOT NULL PRIMARY KEY,
                            [Label] nvarchar(max) NOT NULL,
                            [Icon] nvarchar(max) NULL,
                            [RouterLink] nvarchar(max) NULL,
                            [QueryParamsJson] nvarchar(max) NULL,
                            [ParentId] nvarchar(450) NULL,
                            [OrderIndex] int NOT NULL DEFAULT 0,
                            [ModuleId] int NULL,
                            [AllowedRoles] nvarchar(max) NOT NULL DEFAULT '[]',
                            [IsActive] bit NOT NULL DEFAULT 1,
                            [CreatedAt] nvarchar(max) NULL,
                            [CreatedBy] nvarchar(max) NULL,
                            [UpdatedAt] nvarchar(max) NULL,
                            [UpdatedBy] nvarchar(max) NULL,
                            [IsDeleted] bit NOT NULL DEFAULT 0,
                            [DeletedAt] nvarchar(max) NULL,
                            [DeletedBy] nvarchar(max) NULL
                        );
                    END

                    IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Wms_Qa_Rejection_Details')
                    BEGIN
                        CREATE TABLE [dbo].[Wms_Qa_Rejection_Details] (
                            [Id] nvarchar(450) NOT NULL PRIMARY KEY,
                            [GrnId] nvarchar(450) NOT NULL,
                            [GrnLineItemId] nvarchar(450) NOT NULL,
                            [FuaId] nvarchar(450) NULL,
                            [SkuCode] nvarchar(100) NOT NULL,
                            [SkuName] nvarchar(250) NULL,
                            [BatchNumber] nvarchar(100) NULL,
                            [LotNumber] nvarchar(100) NULL,
                            [SampleInspectedQty] float NOT NULL DEFAULT 0,
                            [RejectedQty] float NOT NULL DEFAULT 0,
                            [Uom] nvarchar(50) NOT NULL DEFAULT 'Units',
                            [DefectCode] nvarchar(50) NOT NULL,
                            [DefectCategory] nvarchar(50) NOT NULL,
                            [DefectSeverity] nvarchar(50) NOT NULL DEFAULT 'Major',
                            [InspectionMethod] nvarchar(50) NULL,
                            [PhotoEvidenceUrlsJson] nvarchar(max) NULL,
                            [CorrectiveActionRequired] bit NOT NULL DEFAULT 0,
                            [InspectorUserId] nvarchar(450) NOT NULL,
                            [InspectorName] nvarchar(150) NOT NULL,
                            [InspectionDate] nvarchar(50) NOT NULL,
                            [Status] nvarchar(50) NOT NULL DEFAULT 'LOGGED',
                            [DispositionRecordId] nvarchar(450) NULL,
                            [Remarks] nvarchar(max) NULL,
                            [CreatedBy] varchar(36) NULL,
                            [CreatedAt] varchar(50) NULL,
                            [UpdatedBy] varchar(36) NULL,
                            [UpdatedAt] varchar(50) NULL,
                            [IsDeleted] bit NOT NULL DEFAULT 0,
                            [DeletedAt] nvarchar(50) NULL,
                            [DeletedBy] nvarchar(100) NULL
                        );
                    END

                    IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Wms_Rma_Headers')
                    BEGIN
                        CREATE TABLE [dbo].[Wms_Rma_Headers] (
                            [Id] nvarchar(450) NOT NULL PRIMARY KEY,
                            [RmaNumber] nvarchar(50) NOT NULL,
                            [ClientId] nvarchar(450) NOT NULL,
                            [ClientName] nvarchar(250) NOT NULL,
                            [CustomerName] nvarchar(200) NOT NULL,
                            [CustomerEmail] nvarchar(150) NULL,
                            [CustomerPhone] nvarchar(50) NULL,
                            [OriginalOrderNumber] nvarchar(100) NULL,
                            [OriginalInvoiceNumber] nvarchar(100) NULL,
                            [WarehouseId] nvarchar(450) NOT NULL,
                            [WarehouseName] nvarchar(250) NULL,
                            [ReturnType] nvarchar(50) NOT NULL DEFAULT 'CUSTOMER_RETURN',
                            [ReturnReason] nvarchar(100) NOT NULL,
                            [Status] nvarchar(50) NOT NULL DEFAULT 'REQUESTED',
                            [TotalExpectedQty] float NOT NULL DEFAULT 0,
                            [TotalReceivedQty] float NOT NULL DEFAULT 0,
                            [CarrierName] nvarchar(100) NULL,
                            [TrackingNumber] nvarchar(100) NULL,
                            [AuthorizedBy] nvarchar(150) NULL,
                            [AuthorizedAt] nvarchar(50) NULL,
                            [Notes] nvarchar(max) NULL,
                            [CreatedBy] varchar(36) NULL,
                            [CreatedAt] varchar(50) NULL,
                            [UpdatedBy] varchar(36) NULL,
                            [UpdatedAt] varchar(50) NULL,
                            [IsDeleted] bit NOT NULL DEFAULT 0,
                            [DeletedAt] nvarchar(50) NULL,
                            [DeletedBy] nvarchar(100) NULL
                        );
                    END

                    IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Wms_Rma_Lines')
                    BEGIN
                        CREATE TABLE [dbo].[Wms_Rma_Lines] (
                            [Id] nvarchar(450) NOT NULL PRIMARY KEY,
                            [RmaHeaderId] nvarchar(450) NOT NULL,
                            [LineNumber] int NOT NULL DEFAULT 1,
                            [SkuCode] nvarchar(100) NOT NULL,
                            [SkuName] nvarchar(250) NULL,
                            [ExpectedQty] float NOT NULL DEFAULT 0,
                            [ReceivedQty] float NOT NULL DEFAULT 0,
                            [AcceptedQty] float NOT NULL DEFAULT 0,
                            [RejectedQty] float NOT NULL DEFAULT 0,
                            [Uom] nvarchar(50) NOT NULL DEFAULT 'Units',
                            [BatchNumber] nvarchar(100) NULL,
                            [OriginalUnitPrice] float NOT NULL DEFAULT 0,
                            [RestockFee] float NOT NULL DEFAULT 0,
                            [MaterialStatus] nvarchar(50) NOT NULL DEFAULT 'RETURNS_HOLD',
                            [DispositionAction] nvarchar(50) NULL,
                            [AssignedZone] nvarchar(100) NULL DEFAULT 'RETURN-ZONE',
                            [AssignedBin] nvarchar(100) NULL,
                            [Notes] nvarchar(max) NULL,
                            [CreatedBy] varchar(36) NULL,
                            [CreatedAt] varchar(50) NULL,
                            [UpdatedBy] varchar(36) NULL,
                            [UpdatedAt] varchar(50) NULL,
                            [IsDeleted] bit NOT NULL DEFAULT 0,
                            [DeletedAt] nvarchar(50) NULL,
                            [DeletedBy] nvarchar(100) NULL
                        );
                    END

                    IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Wms_Inventory_Transaction_History')
                    BEGIN
                        CREATE TABLE [dbo].[Wms_Inventory_Transaction_History] (
                            [Id] nvarchar(450) NOT NULL PRIMARY KEY,
                            [TransactionNumber] nvarchar(60) NOT NULL,
                            [TransactionDate] nvarchar(50) NOT NULL,
                            [TransactionType] nvarchar(50) NOT NULL,
                            [WarehouseId] nvarchar(450) NOT NULL,
                            [WarehouseName] nvarchar(250) NULL,
                            [SkuCode] nvarchar(100) NOT NULL,
                            [SkuName] nvarchar(250) NULL,
                            [BatchNumber] nvarchar(100) NULL,
                            [LpnNumber] nvarchar(100) NULL,
                            [FromZone] nvarchar(100) NULL,
                            [FromBin] nvarchar(100) NULL,
                            [ToZone] nvarchar(100) NULL,
                            [ToBin] nvarchar(100) NULL,
                            [FromStatus] nvarchar(50) NULL,
                            [ToStatus] nvarchar(50) NULL,
                            [BeforeQty] float NOT NULL DEFAULT 0,
                            [DeltaQty] float NOT NULL DEFAULT 0,
                            [AfterQty] float NOT NULL DEFAULT 0,
                            [Uom] nvarchar(50) NOT NULL DEFAULT 'Units',
                            [ReferenceDocType] nvarchar(50) NOT NULL,
                            [ReferenceDocNumber] nvarchar(100) NOT NULL,
                            [ReferenceLineId] nvarchar(450) NULL,
                            [ReasonCode] nvarchar(50) NOT NULL,
                            [ReasonRemarks] nvarchar(max) NULL,
                            [TransactedByUserId] varchar(36) NULL,
                            [TransactedByUserName] nvarchar(150) NOT NULL,
                            [TransactedByUserRole] nvarchar(100) NOT NULL,
                            [IsReversal] bit NOT NULL DEFAULT 0,
                            [ReversedTransactionId] nvarchar(450) NULL,
                            [CreatedAt] varchar(50) NOT NULL
                        );
                    END

                    IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'WmsOutboundCallbackLogs')
                    BEGIN
                        CREATE TABLE [dbo].[WmsOutboundCallbackLogs] (
                            [Id] nvarchar(450) NOT NULL PRIMARY KEY,
                            [TransmissionId] nvarchar(100) NOT NULL,
                            [DispatchCode] nvarchar(100) NOT NULL,
                            [OrderId] nvarchar(100) NULL,
                            [TargetHostErp] nvarchar(100) NOT NULL,
                            [DocumentType] nvarchar(100) NOT NULL,
                            [Protocol] nvarchar(50) NOT NULL,
                            [TrackingNumber] nvarchar(100) NULL,
                            [CarrierCode] nvarchar(100) NULL,
                            [EwayBillNumber] nvarchar(100) NULL,
                            [TotalUnitsShipped] int NOT NULL DEFAULT 0,
                            [Status] nvarchar(50) NOT NULL,
                            [ShippedAt] nvarchar(50) NOT NULL,
                            [PayloadPreview] nvarchar(max) NULL,
                            [CreatedAt] nvarchar(50) NOT NULL,
                            [CreatedBy] nvarchar(100) NULL,
                            [UpdatedAt] nvarchar(50) NULL,
                            [UpdatedBy] nvarchar(100) NULL,
                            [IsDeleted] bit NOT NULL DEFAULT 0,
                            [DeletedAt] nvarchar(50) NULL,
                            [DeletedBy] nvarchar(100) NULL
                        );
                    END

                    IF EXISTS (SELECT * FROM sys.tables WHERE name = 'Wms_Device_Spatial_Mappings')
                    BEGIN
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Wms_Device_Spatial_Mappings') AND name = 'PrintMode') ALTER TABLE [Wms_Device_Spatial_Mappings] ADD [PrintMode] nvarchar(50) NOT NULL DEFAULT 'RAW_SOCKET';
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Wms_Device_Spatial_Mappings') AND name = 'SpoolerDirectory') ALTER TABLE [Wms_Device_Spatial_Mappings] ADD [SpoolerDirectory] nvarchar(max) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Wms_Device_Spatial_Mappings') AND name = 'ConnectionTimeoutMs') ALTER TABLE [Wms_Device_Spatial_Mappings] ADD [ConnectionTimeoutMs] int NULL DEFAULT 3000;
                    END

                    IF EXISTS (SELECT * FROM sys.tables WHERE name = 'Wms_Business_Flow_Label_Assignments')
                    BEGIN
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Wms_Business_Flow_Label_Assignments') AND name = 'PreferredPrintMode') ALTER TABLE [Wms_Business_Flow_Label_Assignments] ADD [PreferredPrintMode] nvarchar(50) NULL;
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Wms_Business_Flow_Label_Assignments') AND name = 'XmlRootFormatName') ALTER TABLE [Wms_Business_Flow_Label_Assignments] ADD [XmlRootFormatName] nvarchar(100) NULL;
                    END
                ");
            }
            catch { }
        }

        SeedNavigationMenuItems(context);
        EnsureDeviceTopologySeed(context);

        // Schema & table definitions ensured. Skip automatic demo seeding to keep database completely clean.
        return;

        // 1. User Core Identities & User Profiles FIRST (satisfies CreatedBy/UpdatedBy FKs)
        var users = new List<User>
        {
            new() { Id = "usr-00", Username = "root.superuser", Name = "Vikram Sharma (Super Root)", Email = "superuser@cfslogistics.com", Phone = "+91 98200 88990", IsActive = true, TfaEnabled = true, CompanyId = "ALL", WarehouseId = "ALL", CreatedAt = "2026-08-01" },
            new() { Id = "usr-01", Username = "admin.bhiwandi", Name = "Vikram Sharma", Email = "v.sharma@iiotinfotech.com", Phone = "+91 98200 88990", IsActive = true, TfaEnabled = true, CompanyId = "COMP-1000", WarehouseId = "1", CreatedAt = "2026-08-01" },
            new() { Id = "usr-02", Username = "manager.bhiwandi", Name = "Rajesh Sharma", Email = "r.sharma@iiotinfotech.com", Phone = "+91 98200 77112", IsActive = true, TfaEnabled = true, CompanyId = "COMP-1000", WarehouseId = "1", CreatedAt = "2026-08-01" },
            new() { Id = "usr-03", Username = "super.bhiwandi", Name = "Sunil Kumar", Email = "s.kumar@iiotinfotech.com", Phone = "+91 98200 66334", IsActive = true, TfaEnabled = false, CompanyId = "COMP-1000", WarehouseId = "1", CreatedAt = "2026-08-01" },
            new() { Id = "usr-04", Username = "reception.bhiwandi", Name = "Pooja Verma", Email = "p.verma@iiotinfotech.com", Phone = "+91 98200 55443", IsActive = true, TfaEnabled = false, CompanyId = "COMP-1000", WarehouseId = "1", CreatedAt = "2026-08-01" },
            new() { Id = "usr-05", Username = "picker.bhiwandi", Name = "Ravi Shankar", Email = "r.shankar@iiotinfotech.com", Phone = "+91 98200 44332", IsActive = true, TfaEnabled = false, CompanyId = "COMP-1000", WarehouseId = "1", CreatedAt = "2026-08-01" },
            new() { Id = "usr-07", Username = "admin.noida", Name = "Priya Mehta", Email = "priya.noida@cfslogistics.com", Phone = "+91 98200 11223", IsActive = true, TfaEnabled = true, CompanyId = "COMP-1000", WarehouseId = "2", CreatedAt = "2026-08-01" },
            new() { Id = "usr-08", Username = "admin.amul", Name = "Harish Patel", Email = "wms-admin@amul.coop", Phone = "+91 2692 258501", IsActive = true, TfaEnabled = true, CompanyId = "COMP-2000", WarehouseId = "3", CreatedAt = "2026-08-01" }
        };
        context.Users.AddRange(users);
        context.SaveChanges();

        var userProfiles = new List<UserProfile>
        {
            new() { Id = "prof-00", UserId = "usr-00", Designation = "Root Global Enterprise Superuser", Username = "root.superuser", Name = "Vikram Sharma (Super Root)", Role = "Administrator", CompanyId = "ALL", CompanyName = "All Holding Companies (Global Apex)", WarehouseId = "ALL", GroupId = "grp-01", GroupName = "System Administration & Corporate Group", Site = "CFS Bhiwandi", Email = "superuser@cfslogistics.com", Phone = "+91 98200 88990", Avatar = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80", TfaEnabled = true },
            new() { Id = "prof-01", UserId = "usr-01", Designation = "Chief Systems & Governance Officer", Username = "admin.bhiwandi", Name = "Vikram Sharma", Role = "Administrator", CompanyId = "COMP-1000", CompanyName = "CFS Global Cold Logistics Corp", WarehouseId = "1", GroupId = "grp-01", GroupName = "System Administration & Corporate Group", Site = "CFS Bhiwandi", Email = "v.sharma@iiotinfotech.com", Phone = "+91 98200 88990", Avatar = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80", TfaEnabled = true },
            new() { Id = "prof-02", UserId = "usr-02", Designation = "Cold Storage Operations Manager", Username = "manager.bhiwandi", Name = "Rajesh Sharma", Role = "Warehouse Manager", CompanyId = "COMP-1000", CompanyName = "CFS Global Cold Logistics Corp", WarehouseId = "1", GroupId = "grp-02", GroupName = "Warehouse Operations Management Group", Site = "CFS Bhiwandi", Email = "r.sharma@iiotinfotech.com", Phone = "+91 98200 77112", Avatar = "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80", TfaEnabled = true },
            new() { Id = "prof-03", UserId = "usr-03", Designation = "Shift & Wave Supervisor", Username = "super.bhiwandi", Name = "Sunil Kumar", Role = "Warehouse Supervisor", CompanyId = "COMP-1000", CompanyName = "CFS Global Cold Logistics Corp", WarehouseId = "1", GroupId = "grp-02", GroupName = "Warehouse Operations Management Group", Site = "CFS Bhiwandi", Email = "s.kumar@iiotinfotech.com", Phone = "+91 98200 66334", Avatar = "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80", TfaEnabled = false },
            new() { Id = "prof-04", UserId = "usr-04", Designation = "Dock Gate Receptionist", Username = "reception.bhiwandi", Name = "Pooja Verma", Role = "Receptionist", CompanyId = "COMP-1000", CompanyName = "CFS Global Cold Logistics Corp", WarehouseId = "1", GroupId = "grp-04", GroupName = "Dock Gate & Receptionist Group", Site = "CFS Bhiwandi", Email = "p.verma@iiotinfotech.com", Phone = "+91 98200 55443", Avatar = "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80", TfaEnabled = false },
            new() { Id = "prof-05", UserId = "usr-05", Designation = "Senior RF Pick Operator", Username = "picker.bhiwandi", Name = "Ravi Shankar", Role = "Pick Operator", CompanyId = "COMP-1000", CompanyName = "CFS Global Cold Logistics Corp", WarehouseId = "1", GroupId = "grp-03", GroupName = "Warehouse Floor & Picking Operators Group", Site = "CFS Bhiwandi", Email = "r.shankar@iiotinfotech.com", Phone = "+91 98200 44332", Avatar = "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&auto=format&fit=crop&q=80", TfaEnabled = false },
            new() { Id = "prof-07", UserId = "usr-07", Designation = "Noida Hub Facility Administrator", Username = "admin.noida", Name = "Priya Mehta", Role = "Administrator", CompanyId = "COMP-1000", CompanyName = "CFS Global Cold Logistics Corp", WarehouseId = "2", GroupId = "grp-01", GroupName = "System Administration & Corporate Group", Site = "Noida Sec-15", Email = "priya.noida@cfslogistics.com", Phone = "+91 98200 11223", Avatar = "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=100&auto=format&fit=crop&q=80", TfaEnabled = true },
            new() { Id = "prof-08", UserId = "usr-08", Designation = "Amul Dairy Holding Admin", Username = "admin.amul", Name = "Harish Patel", Role = "Administrator", CompanyId = "COMP-2000", CompanyName = "Amul Federation Dairy Group", WarehouseId = "3", GroupId = "grp-01", GroupName = "System Administration & Corporate Group", Site = "CFS Bhiwandi", Email = "wms-admin@amul.coop", Phone = "+91 2692 258501", Avatar = "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=100&auto=format&fit=crop&q=80", TfaEnabled = true }
        };
        context.UserProfiles.AddRange(userProfiles);
        context.SaveChanges();

        // 2. User Groups
        var userGroups = new List<UserGroup>
        {
            new()
            {
                Id = "grp-01",
                Code = "GRP-SYS-ADMIN",
                Name = "System Administration & Corporate Group",
                Description = "Executive group governing system-wide settings, user security, integrations, and global reporting.",
                AssignedRoles = new List<string> { "Administrator", "Corporate" },
                Site = "CFS Bhiwandi",
                Status = "Active",
                MemberUserIds = new List<string> { "usr-01" },
                CreatedAt = "2026-08-01"
            },
            new()
            {
                Id = "grp-02",
                Code = "GRP-WH-MGMT",
                Name = "Warehouse Operations Management Group",
                Description = "Operational management group controlling Purchase Orders, ASNs, Inbound GRN, Outbound Waves, and Inventory.",
                AssignedRoles = new List<string> { "Warehouse Manager", "Warehouse Supervisor" },
                Site = "CFS Bhiwandi",
                Status = "Active",
                MemberUserIds = new List<string> { "usr-02", "usr-03" },
                CreatedAt = "2026-08-01"
            },
            new()
            {
                Id = "grp-03",
                Code = "GRP-FLOOR-PICK",
                Name = "Warehouse Floor & Picking Operators Group",
                Description = "Execution group responsible for RF gun picking, putaway execution, and packaging verification.",
                AssignedRoles = new List<string> { "Pick Operator" },
                Site = "CFS Bhiwandi",
                Status = "Active",
                MemberUserIds = new List<string> { "usr-05" },
                CreatedAt = "2026-08-01"
            },
            new()
            {
                Id = "grp-04",
                Code = "GRP-RECEPTION-DOCK",
                Name = "Dock Gate & Receptionist Group",
                Description = "Front-desk and gate operations group managing vehicle appointments, gate entry, and visitor logs.",
                AssignedRoles = new List<string> { "Receptionist" },
                Site = "CFS Bhiwandi",
                Status = "Active",
                MemberUserIds = new List<string> { "usr-04" },
                CreatedAt = "2026-08-01"
            },
            new()
            {
                Id = "grp-05",
                Code = "GRP-SAFETY-COMPLIANCE",
                Name = "Safety & Hazmat Compliance Group",
                Description = "Quality and environmental safety group overseeing cold-chain breaches, safety audits, and QC disposition.",
                AssignedRoles = new List<string> { "Safety Officer" },
                Site = "CFS Bhiwandi",
                Status = "Active",
                MemberUserIds = new List<string> { "usr-06" },
                CreatedAt = "2026-08-01"
            }
        };
        context.UserGroups.AddRange(userGroups);

        // 2b. Skills Master & Operator Skill Mappings
        var skills = new List<SkillMaster>
        {
            new() { Id = "skl-01", Code = "SKL-MHE-REACH", Name = "Reach Truck MHE Operator", Category = "Equipment Operation", Description = "Certified to operate 12-meter reach trucks in sub-zero freezer aisles.", MinExperienceMonths = 12, ValidityDays = 365, Status = "Active", CreatedAt = "2026-08-01" },
            new() { Id = "skl-02", Code = "SKL-COLD-FREEZER", Name = "Sub-Zero Freezer PPE (-25°C) Clearance", Category = "Cold Chain Safety", Description = "Health and thermal suit certified for continuous 45-min entry into blast freezers.", MinExperienceMonths = 3, ValidityDays = 180, Status = "Active", CreatedAt = "2026-08-01" },
            new() { Id = "skl-03", Code = "SKL-PICK-EXPERT", Name = "High-Speed RF Pick Operator (Level A)", Category = "Picking Speed", Description = "Qualified for 180+ case picks/hr using Honeywell RF barcode handheld guns.", MinExperienceMonths = 6, ValidityDays = 365, Status = "Active", CreatedAt = "2026-08-01" },
            new() { Id = "skl-04", Code = "SKL-HAZMAT-AMMONIA", Name = "Hazmat Ammonia Refrigeration Safety Level 2", Category = "Hazmat Safety", Description = "First responder certification for NH3 refrigerant leak management.", MinExperienceMonths = 24, ValidityDays = 365, Status = "Active", CreatedAt = "2026-08-01" },
            new() { Id = "skl-05", Code = "SKL-VNA-TURRET", Name = "VNA Turret Truck Specialist", Category = "Equipment Operation", Description = "Very Narrow Aisle wire-guided turret truck operator certification.", MinExperienceMonths = 18, ValidityDays = 365, Status = "Active", CreatedAt = "2026-08-01" }
        };
        context.Skills.AddRange(skills);

        var userSkills = new List<UserSkillMapping>
        {
            new() { Id = "usk-01", UserId = "usr-05", SkillId = "skl-01", SkillCode = "SKL-MHE-REACH", SkillName = "Reach Truck MHE Operator", CertifiedDate = "2026-01-15", ExpiryDate = "2027-01-15", CertifiedBy = "IIOT Safety Board", CertificationStatus = "Active" },
            new() { Id = "usk-02", UserId = "usr-05", SkillId = "skl-03", SkillCode = "SKL-PICK-EXPERT", SkillName = "High-Speed RF Pick Operator (Level A)", CertifiedDate = "2026-02-10", ExpiryDate = "2027-02-10", CertifiedBy = "Operations Mgmt", CertificationStatus = "Active" },
            new() { Id = "usk-03", UserId = "usr-03", SkillId = "skl-02", SkillCode = "SKL-COLD-FREEZER", SkillName = "Sub-Zero Freezer PPE (-25°C) Clearance", CertifiedDate = "2026-03-01", ExpiryDate = "2026-08-28", CertifiedBy = "Safety Compliance Officer", CertificationStatus = "Active" },
            new() { Id = "usk-04", UserId = "usr-02", SkillId = "skl-04", SkillCode = "SKL-HAZMAT-AMMONIA", SkillName = "Hazmat Ammonia Refrigeration Safety Level 2", CertifiedDate = "2025-11-20", ExpiryDate = "2026-11-20", CertifiedBy = "National Safety Council", CertificationStatus = "Active" }
        };
        context.UserSkills.AddRange(userSkills);

        // 3. Client Companies
        var clients = new List<ClientCompany>
        {
            new() { Id = "cli-01", ClientCode = "CLI-ANNAPURNA", Name = "Annapurna Frozen Foods", Gstin = "27AAAAA0000A1Z5", Pan = "AAAAA1111A", IsClient = true, IsProvider = false, BusinessType = "Dairy & FMCG", ContactPerson = "Ramesh Patel", Email = "orders@annapurna-foods.com", Phone = "+91 98765 43210", Address = "Plot 42, Cold Chain Logistics Zone, Mankoli Bypass", Pincode = "421302", District = "Thane", State = "Maharashtra", Country = "India", BillingModel = "Per Pallet / Day", Status = "Active" },
            new() { Id = "cli-02", ClientCode = "CLI-CARGO", Name = "Cargo Industries Ltd", Gstin = "27BBBBB1111B1Z2", Pan = "BBBBB2222B", IsClient = true, IsProvider = true, BusinessType = "Industrial Logistics", ContactPerson = "Neha Sharma", Email = "procurement@cargo-ind.com", Phone = "+91 98234 56789", Address = "Sector 62, Phase II Industrial Area", Pincode = "201301", District = "Gautam Buddha Nagar", State = "Uttar Pradesh", Country = "India", BillingModel = "Per Unit Picked", Status = "Active" },
            new() { Id = "cli-03", ClientCode = "CLI-APEX", Name = "Apex Cold Logistics", Gstin = "07CCCCC2222C1Z9", Pan = "CCCCC3333C", IsClient = false, IsProvider = true, BusinessType = "Cold Chain 3PL", ContactPerson = "Vikram Malhotra", Email = "dispatch@apexcoldlogistics.com", Phone = "+91 98111 22334", Address = "Plot 18, Tughlakabad ICD Freight Complex", Pincode = "110044", District = "South East Delhi", State = "Delhi", Country = "India", BillingModel = "CBM / Monthly", Status = "Active" },
            new() { Id = "cli-04", ClientCode = "CLI-FRESHFARM", Name = "FreshFarm Organics", Gstin = "27DDDDD3333D1Z1", Pan = "DDDDD4444D", IsClient = true, IsProvider = false, BusinessType = "Organic Produce Retail", ContactPerson = "Ananya Desai", Email = "sales@freshfarm.org", Phone = "+91 97654 32109", Address = "Gat No. 124, Pune-Nashik Highway, Chakan", Pincode = "410501", District = "Pune", State = "Maharashtra", Country = "India", BillingModel = "Per Pallet / Day", Status = "Active" }
        };
        context.Clients.AddRange(clients);

        // 3b. Suppliers (Vendors)
        var suppliers = new List<Supplier>
        {
            new() { Id = "sup-01", SupplierCode = "SUPP-AMUL", Name = "Amul Dairy India Pvt Ltd", ContactEmail = "orders@amul.coop" },
            new() { Id = "sup-02", SupplierCode = "SUPP-MOTHERDAIRY", Name = "Mother Dairy Fruit & Vegetable", ContactEmail = "sales@motherdairy.com" }
        };
        context.Suppliers.AddRange(suppliers);

        // 4. SKU Items
        var skus = new List<SkuItem>
        {
            new() { Id = "sku-01", Code = "SKU-FZ-MEAT-01", Description = "Frozen Meat Cut A1 (20kg Box)", ClientId = "cli-01", ClientName = "Annapurna Frozen Foods", CompanyId = "COMP-1000", WarehouseId = "1", Presentation = "Box of 20kg", Uom = "CS (Case)", FefoEnabled = true, TempRequirement = "Freezer (-18°C)", Status = "Active", WeightKg = 20.0, GrossWeightKg = 21.2, TareWeightKg = 1.2, WeightTolerancePct = 2.5, UnitPrice = 450.0 },
            new() { Id = "sku-02", Code = "SKU-IC-VAN-5L", Description = "Vanilla Ice Cream Tub 5L", ClientId = "cli-01", ClientName = "Annapurna Frozen Foods", CompanyId = "COMP-1000", WarehouseId = "1", Presentation = "Carton of 4 Tubs", Uom = "CTN (Carton)", FefoEnabled = true, TempRequirement = "Freezer (-18°C)", Status = "Active", WeightKg = 10.5, GrossWeightKg = 11.1, TareWeightKg = 0.6, WeightTolerancePct = 1.5, UnitPrice = 320.0 },
            new() { Id = "sku-03", Code = "SKU-DY-MILK-200M", Description = "Pastuerized Milk Pack 200ml", ClientId = "cli-04", ClientName = "FreshFarm Organics", CompanyId = "COMP-2000", WarehouseId = "3", Presentation = "Crate of 50 Packs", Uom = "CRATE (Plastic Crate)", FefoEnabled = true, TempRequirement = "Cold Room (2-8°C)", Status = "Active", WeightKg = 10.0, GrossWeightKg = 11.5, TareWeightKg = 1.5, WeightTolerancePct = 2.0, UnitPrice = 25.0 },
            new() { Id = "sku-04", Code = "SKU-AM-BEANS-1K", Description = "Canned Beans 1kg Preserved", ClientId = "cli-02", ClientName = "Cargo Industries Ltd", CompanyId = "COMP-1000", WarehouseId = "1", Presentation = "Case of 24 Cans", Uom = "Cases", FefoEnabled = false, TempRequirement = "Ambient (15-25°C)", Status = "Active", UnitPrice = 90.0 },
            new() { Id = "sku-05", Code = "SKU-FZ-BERRY-500G", Description = "Frozen Wild Berries 500g", ClientId = "cli-01", ClientName = "Annapurna Frozen Foods", CompanyId = "COMP-1000", WarehouseId = "1", Presentation = "Box of 12 Packs", Uom = "Boxes", FefoEnabled = true, TempRequirement = "Freezer (-18°C)", Status = "Active", UnitPrice = 180.0 }
        };
        context.Skus.AddRange(skus);

        // 5. FUA Items (Lots)
        var fuas = new List<FuaItem>
        {
            new() { Id = "fua-01", Code = "FUA-00000003-0012", ClientId = "cli-01", ClientName = "Annapurna Frozen Foods", SkuId = "sku-01", SkuCode = "SKU-FZ-MEAT-01", SkuDescription = "Frozen Meat Cut A1 (20kg Box)", Lot = "LOT-20260715-A", Expiry = "2026-11-30", Qty = 120, Uom = "Boxes", BinLocation = "Blast A1 - Bin 04", Zone = "Blast A1", Site = "CFS Bhiwandi", TempReading = -21.4, Status = "Available", CreatedAt = "2026-08-01 10:15" },
            new() { Id = "fua-02", Code = "FUA-00000003-0013", ClientId = "cli-01", ClientName = "Annapurna Frozen Foods", SkuId = "sku-02", SkuCode = "SKU-IC-VAN-5L", SkuDescription = "Vanilla Ice Cream Tub 5L", Lot = "LOT-20260720-B", Expiry = "2026-09-15", Qty = 85, Uom = "Cartons", BinLocation = "Blast A1 - Bin 08", Zone = "Blast A1", Site = "CFS Bhiwandi", TempReading = -20.8, Status = "Reserved", CreatedAt = "2026-08-01 11:30" },
            new() { Id = "fua-03", Code = "FUA-00000004-0023", ClientId = "cli-04", ClientName = "FreshFarm Organics", SkuId = "sku-03", SkuCode = "SKU-DY-MILK-200M", SkuDescription = "Pastuerized Milk Pack 200ml", Lot = "LOT-20260802-C", Expiry = "2026-08-14", Qty = 200, Uom = "Crates", BinLocation = "Cold A2 - Bin 14", Zone = "Cold A2", Site = "CFS Bhiwandi", TempReading = 4.2, Status = "Available", CreatedAt = "2026-08-02 08:45" },
            new() { Id = "fua-04", Code = "FUA-00000005-0018", ClientId = "cli-02", ClientName = "Cargo Industries Ltd", SkuId = "sku-04", SkuCode = "SKU-AM-BEANS-1K", SkuDescription = "Canned Beans 1kg Preserved", Lot = "LOT-20260501-X", Expiry = "2027-05-01", Qty = 450, Uom = "Cases", BinLocation = "Ambient C - Bin 02", Zone = "Ambient C", Site = "CFS Bhiwandi", TempReading = 22.1, Status = "Available", CreatedAt = "2026-07-28 14:00" },
            new() { Id = "fua-05", Code = "FUA-00000006-0099", ClientId = "cli-01", ClientName = "Annapurna Frozen Foods", SkuId = "sku-05", SkuCode = "SKU-FZ-BERRY-500G", SkuDescription = "Frozen Wild Berries 500g", Lot = "LOT-20260701-BAD", Expiry = "2026-10-10", Qty = 60, Uom = "Boxes", BinLocation = "Quarantine QZ-01-A", Zone = "Quarantine Zone", Site = "CFS Bhiwandi", TempReading = -18.5, Status = "QC Hold", CreatedAt = "2026-08-02 16:20" },
            new() { Id = "fua-06", Code = "FUA-00000007-0044", ClientId = "cli-01", ClientName = "Annapurna Frozen Foods", SkuId = "sku-01", SkuCode = "SKU-FZ-MEAT-01", SkuDescription = "Frozen Meat Cut A1 (20kg Box)", Lot = "LOT-20260718-N", Expiry = "2026-12-10", Qty = 150, Uom = "Boxes", BinLocation = "Freezer F1 - Bin 02", Zone = "Freezer F1", Site = "Noida Sec-15", TempReading = -19.5, Status = "Available", CreatedAt = "2026-08-01 09:00" },
            new() { Id = "fua-07", Code = "FUA-00000008-0112", ClientId = "cli-04", ClientName = "FreshFarm Organics", SkuId = "sku-03", SkuCode = "SKU-DY-MILK-200M", SkuDescription = "Pastuerized Milk Pack 200ml", Lot = "LOT-20260802-DEFECT", Expiry = "2026-09-01", Qty = 120, Uom = "Crates", BinLocation = "Quarantine QZ-01-A", Zone = "Quarantine Zone", Site = "CFS Bhiwandi", TempReading = 4.2, Status = "Quarantined", CreatedAt = "2026-08-03 11:10" }
        };
        context.Fuas.AddRange(fuas);

        // 6. GRNs
        var grns = new List<GrnItem>
        {
            new()
            {
                Id = "grn-01",
                GrnNumber = "GRN-2026-0801",
                Date = "2026-08-03 09:30",
                SupplierClientId = "cli-01",
                SupplierName = "Annapurna Frozen Foods",
                TransportCompany = "Apex Cold Logistics",
                TruckPlate = "MH-04-JK-9921",
                CargoType = "Third-Party Carrier",
                SkuCount = 2,
                ExpectedQty = 250,
                ReceivedQty = 250,
                QcStatus = "Passed",
                DocStatus = "Complete",
                OverallStatus = "Putaway Done",
                Site = "CFS Bhiwandi",
                Dock = "Dock 01 (Frozen)",
                AssignedGateNumber = "Gate 03 (East Cargo Gate)",
                LineItems = new List<GrnLineItem>
                {
                    new() { Id = "gl-01", SkuCode = "SKU-FZ-MEAT-01", Description = "Frozen Meat Cut A1", ExpectedQty = 150, ReceivedQty = 150, Lot = "LOT-20260715-A", Expiry = "2026-11-30", VisionStatus = "Matched" },
                    new() { Id = "gl-02", SkuCode = "SKU-IC-VAN-5L", Description = "Vanilla Ice Cream Tub 5L", ExpectedQty = 100, ReceivedQty = 100, Lot = "LOT-20260720-B", Expiry = "2026-09-15", VisionStatus = "Matched" }
                },
                RequiredDocs = new List<GrnDoc>
                {
                    new() { Name = "Delivery Guide / Tax Invoice", Received = true, Mandatory = true },
                    new() { Name = "Temperature Datalogger Certificate", Received = true, Mandatory = true }
                }
            },
            new()
            {
                Id = "grn-02",
                GrnNumber = "GRN-2026-0802",
                Date = "2026-08-03 11:15",
                SupplierClientId = "cli-04",
                SupplierName = "FreshFarm Organics",
                TransportCompany = "Cargo Industries Transport",
                TruckPlate = "MH-12-PQ-4412",
                CargoType = "Own Fleet",
                SkuCount = 1,
                ExpectedQty = 200,
                ReceivedQty = 180,
                QcStatus = "Pending QC",
                DocStatus = "Partial",
                OverallStatus = "Mismatch",
                Site = "CFS Bhiwandi",
                Dock = "Dock 02 (Chill)",
                LineItems = new List<GrnLineItem>
                {
                    new() { Id = "gl-03", SkuCode = "SKU-DY-MILK-200M", Description = "Pastuerized Milk Pack 200ml", ExpectedQty = 200, ReceivedQty = 180, Lot = "LOT-20260802-C", Expiry = "2026-08-14", VisionStatus = "Shortage" }
                },
                RequiredDocs = new List<GrnDoc>
                {
                    new() { Name = "Delivery Guide / Tax Invoice", Received = true, Mandatory = true },
                    new() { Name = "Temperature Datalogger Certificate", Received = false, Mandatory = true }
                }
            }
        };
        context.Grns.AddRange(grns);

        // 7. Putaway Tasks
        var putawayTasks = new List<PutawayTask>
        {
            new() { Id = "put-01", FuaCode = "FUA-00000003-0012", SkuCode = "SKU-FZ-MEAT-01", SkuDescription = "Frozen Meat Cut A1 (20kg Box)", Qty = 120, Uom = "Boxes", DirectedBin = "Blast A1 - Bin 04", Zone = "Blast A1", AllocationRule = "FEFO", Status = "Confirmed", Site = "CFS Bhiwandi", TempCompatible = true },
            new() { Id = "put-02", FuaCode = "FUA-00000004-0023", SkuCode = "SKU-DY-MILK-200M", SkuDescription = "Pastuerized Milk Pack 200ml", Qty = 180, Uom = "Crates", DirectedBin = "Cold A2 - Bin 14", Zone = "Cold A2", AllocationRule = "FEFO", Status = "Assigned", Site = "CFS Bhiwandi", TempCompatible = true }
        };
        context.PutawayTasks.AddRange(putawayTasks);

        // 8. Dispatches
        var dispatches = new List<DispatchItem>
        {
            new() { Id = "dsp-01", DispatchCode = "DISP-2026-8801", Date = "2026-08-03 14:00", ClientId = "cli-01", ClientName = "Annapurna Frozen Foods", TransportCompany = "Apex Cold Logistics", TruckPlate = "MH-04-JK-9921", DriverName = "Ramesh Kumar", DriverLicense = "DL-04201100223", OrderCount = 3, TotalQty = 240, Dock = "Dock 03 (Export)", Status = "Open", Site = "CFS Bhiwandi", VideoVerified = true, SealConfirmed = true }
        };
        context.Dispatches.AddRange(dispatches);

        // 9. Calendar Tasks
        var calendarTasks = new List<CalendarTask>
        {
            new() { Id = "cal-01", Code = "APT-2026-001", TaskType = "Inbound Receipt", Date = "2026-08-03", StartTime = "09:00", EndTime = "11:00", Dock = "Dock 01 (Frozen)", ReceptionistName = "Pooja Verma", PersonInCharge = "Sunil Kumar", ClientId = "cli-01", ClientName = "Annapurna Frozen Foods", Branch = "Main Hub", Notes = "Expected 2 reefer trucks", Status = "Completed", Site = "CFS Bhiwandi" },
            new() { Id = "cal-02", Code = "APT-2026-002", TaskType = "Dispatch", Date = "2026-08-03", StartTime = "14:00", EndTime = "16:00", Dock = "Dock 03 (Export)", ReceptionistName = "Pooja Verma", PersonInCharge = "Ramesh Kumar", ClientId = "cli-02", ClientName = "Cargo Industries Ltd", Branch = "Bhiwandi Branch", Notes = "Outbound dispatch to retail centers", Status = "In Progress", Site = "CFS Bhiwandi" }
        };
        context.CalendarTasks.AddRange(calendarTasks);

        // 10. Waves
        var waves = new List<WaveItem>
        {
            new() { Id = "wave-01", WaveCode = "WAVE-2026-01", Site = "CFS Bhiwandi", Carrier = "Apex Cold Logistics", CutoffTime = "15:00", Priority = "High", Zones = new List<string> { "Blast A1", "Cold A2" }, OperatorCount = 4, PicksDone = 45, TotalPicks = 60, ShortPickCount = 0, Eta = "16:30", Status = "In Progress", AutoReleaseTime = "14:00" }
        };
        context.Waves.AddRange(waves);

        // 11. Orders
        var orders = new List<OrderItem>
        {
            new() { Id = "ord-01", OrderId = "ORD-2026-9901", ClientId = "cli-01", ClientName = "Annapurna Frozen Foods", LineCount = 3, Priority = "High", CutoffTime = "15:00", WaveId = "wave-01", Status = "In Progress", Site = "CFS Bhiwandi" },
            new() { Id = "ord-02", OrderId = "ORD-2026-9902", ClientId = "cli-02", ClientName = "Cargo Industries Ltd", LineCount = 5, Priority = "Standard", CutoffTime = "17:00", WaveId = "wave-01", Status = "Allocated", Site = "CFS Bhiwandi" }
        };
        context.Orders.AddRange(orders);

        // 12. Pick Tasks
        var pickTasks = new List<PickTask>
        {
            new() { Id = "pick-01", TaskId = "PT-001", WaveId = "wave-01", SkuCode = "SKU-FZ-MEAT-01", SkuDescription = "Frozen Meat Cut A1", Qty = 20, FromLocation = "Blast A1 - Bin 04", OperatorName = "Ravi Shankar", EquipmentCode = "RT-01", CoordX = 12.5, CoordY = 4.0, CoordZ = 1.8, VisionStatus = "Matched", Status = "In Progress", Site = "CFS Bhiwandi" }
        };
        context.PickTasks.AddRange(pickTasks);

        // 13. Cartons
        var cartons = new List<CartonItem>
        {
            new() { Id = "cart-01", CartonId = "CTN-2026-001", OrderId = "ORD-2026-9901", ClientName = "Annapurna Frozen Foods", CartonType = "Heavy Insulated Box", ExpectedWeightKg = 21.2, ActualWeightKg = 21.1, WeightVariancePct = 0.47, PackedBy = "Ravi Shankar", VisionStatus = "Verified", SealedAt = "2026-08-03 14:15" }
        };
        context.Cartons.AddRange(cartons);

        // 14. Cycle Variances
        var cycleVariances = new List<CycleCountVariance>
        {
            new() { Id = "cyc-01", Bin = "Blast A1 - Bin 08", SkuCode = "SKU-IC-VAN-5L", SystemQty = 90, SensorQty = 85, Variance = -5, Trigger = "IoT Weight Variance", AssignedTo = "Sunil Kumar", Status = "Investigation", Site = "CFS Bhiwandi" }
        };
        context.CycleVariances.AddRange(cycleVariances);

        // 15. Sensors
        var sensors = new List<SensorItem>
        {
            new() { Id = "sens-01", Name = "Blast A1 Temp Probe 1", Type = "Temperature", Site = "CFS Bhiwandi", Zone = "Blast A1", CurrentReading = -21.4, MinThreshold = -25.0, MaxThreshold = -18.0, Unit = "°C", Status = "Normal", BatteryPct = 95, LastUpdated = "Just now" },
            new() { Id = "sens-02", Name = "Cold A2 Humidity Sensor", Type = "Humidity", Site = "CFS Bhiwandi", Zone = "Cold A2", CurrentReading = 85.0, MinThreshold = 70.0, MaxThreshold = 90.0, Unit = "% RH", Status = "Normal", BatteryPct = 88, LastUpdated = "2 mins ago" }
        };
        context.Sensors.AddRange(sensors);

        // 16. RFID Events
        var rfidEvents = new List<RfidEvent>
        {
            new() { Id = "rfid-01", Timestamp = "2026-08-03 09:15:22", EventType = "Pallet Scan", FuaOrTag = "TAG-882190-FUA", FromLocation = "Receiving Dock 01", ToLocation = "Blast A1 - Bin 04", ReaderId = "RFID-GATE-NORTH", Direction = "Inbound" }
        };
        context.RfidEvents.AddRange(rfidEvents);

        // 17. Cameras
        var cameras = new List<CameraItem>
        {
            new() { Id = "cam-01", Name = "Gate 01 Entry ANPR Cam", Location = "Gate 01 North", Site = "CFS Bhiwandi", Status = "Online", ActiveAnalytics = "ANPR", ViolationsToday = 0 },
            new() { Id = "cam-02", Name = "Dock 02 Loading Watch", Location = "Dock 02", Site = "CFS Bhiwandi", Status = "Online", ActiveAnalytics = "Loading Watch", ViolationsToday = 1 }
        };
        context.Cameras.AddRange(cameras);

        // 18. ANPR Events
        var anprLogs = new List<AnprEvent>
        {
            new() { Id = "anpr-01", Timestamp = "2026-08-03 09:20:10", Plate = "MH-04-JK-9921", Direction = "Entry", DriverName = "Ramesh Kumar", MatchStatus = "Matched ASN", Site = "CFS Bhiwandi" }
        };
        context.AnprEvents.AddRange(anprLogs);

        // 19. Alerts
        var alerts = new List<AlertItem>
        {
            new() { Id = "alt-01", Priority = "P1", Type = "Temperature", Description = "Cold A2 Temp breach (+6.8°C vs setpoint +4°C)", Location = "Cold A2", RaisedAt = "2026-08-03 10:15", AssignedRole = "Safety Officer", SlaMinutes = 15, Status = "In Progress", Site = "CFS Bhiwandi" }
        };
        context.Alerts.AddRange(alerts);

        // 20. Predictive Insights
        var insights = new List<PredictiveInsight>
        {
            new() { Id = "ins-01", Category = "Stock-out prediction", Title = "Vanilla Ice Cream SKU-IC-VAN-5L Stockout Risk", Description = "Demand surge predicted for weekend dispatch. Replenishment PO recommended.", ConfidencePct = 92.5, CreatedAt = "2026-08-03 08:00" }
        };
        context.PredictiveInsights.AddRange(insights);

        // 21. Locations
        var locations = new List<LocationNode>
        {
            new() { Id = "loc-01", Complex = "CFS Bhiwandi", Building = "Main Cold Hub", Zone = "Blast A1", ZoneType = "Freezer", TempSetpoint = -22.0, LiveUtilizationPct = 78.5, BinCount = 120, BinLengthM = 1.2, BinWidthM = 1.0, BinHeightM = 1.8, MaxWeightKg = 1200 },
            new() { Id = "loc-02", Complex = "CFS Bhiwandi", Building = "Main Cold Hub", Zone = "Cold A2", ZoneType = "Cold Room", TempSetpoint = 4.0, LiveUtilizationPct = 62.0, BinCount = 95, BinLengthM = 1.2, BinWidthM = 1.0, BinHeightM = 1.8, MaxWeightKg = 1000 },
            new() { Id = "loc-03", Complex = "CFS Bhiwandi", Building = "Dry Warehouse B", Zone = "Ambient C", ZoneType = "Ambient", TempSetpoint = 22.0, LiveUtilizationPct = 45.0, BinCount = 300, BinLengthM = 1.5, BinWidthM = 1.2, BinHeightM = 2.0, MaxWeightKg = 1500 }
        };
        context.Locations.AddRange(locations);

        // 22. Equipments
        var equipments = new List<EquipmentItem>
        {
            new() { Id = "eq-01", Code = "RT-01", Name = "Jungheinrich Reach Truck 1.6T", Type = "Reach Truck", CapacityKg = 1600, Status = "Active", AssignedOperator = "Ravi Shankar", Site = "CFS Bhiwandi" },
            new() { Id = "eq-02", Code = "FK-02", Name = "Toyota Heavy Electric Forklift", Type = "Forklift", CapacityKg = 2500, Status = "Active", AssignedOperator = "Sunil Kumar", Site = "CFS Bhiwandi" }
        };
        context.Equipments.AddRange(equipments);

        // 23. Transporters
        var transporters = new List<TransportCompany>
        {
            new() { Id = "tr-01", Name = "Apex Cold Logistics", Gstin = "27AAAAA1111A1Z1", Phone = "+91 98200 12345", Status = "Active" },
            new() { Id = "tr-02", Name = "Cargo Industries Transport", Gstin = "27BBBBB2222B2Z2", Phone = "+91 98330 67890", Status = "Active" }
        };
        context.Transporters.AddRange(transporters);

        // 24. Drivers
        var drivers = new List<DriverItem>
        {
            new() { Id = "drv-01", Name = "Ramesh Kumar", License = "DL-MH04-2019-0918", TransportCompanyId = "tr-01", TransportCompanyName = "Apex Cold Logistics", Status = "Active" },
            new() { Id = "drv-02", Name = "Suresh Patil", License = "DL-MH12-2021-4410", TransportCompanyId = "tr-02", TransportCompanyName = "Cargo Industries Transport", Status = "Active" }
        };
        context.Drivers.AddRange(drivers);

        // 25. Regions
        var regions = new List<RegionConfig>
        {
            new() { Id = "reg-01", RegionName = "Maharashtra", GstStateCode = "27", Country = "India", Status = "Active" },
            new() { Id = "reg-02", RegionName = "Delhi / NCR", GstStateCode = "07", Country = "India", Status = "Active" },
            new() { Id = "reg-03", RegionName = "Uttar Pradesh", GstStateCode = "09", Country = "India", Status = "Active" }
        };
        context.Regions.AddRange(regions);

        // 26. Reception Docs
        var docConfigs = new List<ReceptionDocumentConfig>
        {
            new() { Id = "rd-01", DocType = "Delivery Guide / Tax Invoice", Mandatory = "Yes", Status = "Active" },
            new() { Id = "rd-02", DocType = "Temperature Datalogger Certificate", Mandatory = "Cold-Chain-conditional", Status = "Active" },
            new() { Id = "rd-03", DocType = "FSSAI Hygiene Certificate", Mandatory = "Cold-Chain-conditional", Status = "Active" },
            new() { Id = "rd-04", DocType = "E-Way Bill Copy", Mandatory = "Yes", Status = "Active" }
        };
        context.DocConfigs.AddRange(docConfigs);

        // 27. Cargo Types
        var cargoTypes = new List<CargoTransportTypeConfig>
        {
            new() { Id = "ct-01", Name = "Own Fleet", Status = "Active" },
            new() { Id = "ct-02", Name = "Third-Party Carrier", Status = "Active" },
            new() { Id = "ct-03", Name = "Rail Freight", Status = "Active" }
        };
        context.CargoTypes.AddRange(cargoTypes);

        // 28. Integrations
        var integrations = new List<IntegrationConnection>
        {
            new() { Id = "int-01", SystemName = "Industrial IoT Platform", Category = "IIOT Product Suite", Direction = "Inbound", Protocol = "MQTT / Kafka", Status = "Connected", Description = "Real-time temperature telemetry & smart shelf ingestion" },
            new() { Id = "int-02", SystemName = "Video Analytics Engine", Category = "IIOT Product Suite", Direction = "Inbound", Protocol = "REST / Kafka", Status = "Connected", Description = "ANPR vehicle camera streams & PPE violation notifications" }
        };
        context.Integrations.AddRange(integrations);

        // 29. Purchase Orders
        var purchaseOrders = new List<PurchaseOrder>
        {
            new()
            {
                Id = "po-01",
                PoNumber = "PO-2026-0801",
                SupplierClientId = "cli-01",
                SupplierName = "Annapurna Frozen Foods",
                OrderDate = "2026-08-01",
                ExpectedDeliveryDate = "2026-08-08",
                Site = "CFS Bhiwandi",
                PaymentTerms = "Net 30 Days",
                Notes = "Temperature-controlled reefer delivery mandatory (-18°C)",
                Status = "Issued",
                ApprovedBy = "Rohit Sharma (Manager)",
                ApprovedAt = "2026-08-01 14:20",
                ApprovalRemarks = "Verified against Q3 procurement budget. Approved for issuance.",
                RevisionCount = 1,
                TotalItems = 2,
                TotalQty = 250,
                TotalAmount = 185000,
                LineItems = new List<PoLineItem>
                {
                    new() { Id = "poli-01", SkuCode = "SKU-FZ-MEAT-01", SkuDescription = "Frozen Meat Cut A1 (20kg Box)", Uom = "Boxes", OrderedQty = 100, UnitPrice = 1250, ExpectedDeliveryDate = "2026-08-08", TotalAmount = 125000 },
                    new() { Id = "poli-02", SkuCode = "SKU-FZ-BERRY-500G", SkuDescription = "Frozen Wild Berries 500g", Uom = "Packs", OrderedQty = 150, UnitPrice = 400, ExpectedDeliveryDate = "2026-08-08", TotalAmount = 60000 }
                }
            }
        };
        context.PurchaseOrders.AddRange(purchaseOrders);

        // 30. ASN Notices
        var asnNotices = new List<AsnNotice>
        {
            new()
            {
                Id = "asn-01",
                AsnNumber = "ASN-2026-0901",
                PoNumber = "PO-2026-0801",
                SupplierClientId = "cli-01",
                SupplierName = "Annapurna Frozen Foods",
                CarrierName = "ColdTrans India Fleet",
                TruckPlateNumber = "MH-04-JK-8899",
                ContainerNumber = "CONT-REEFER-9021",
                SealNumber = "SEAL-SEC-88210",
                ShippedDate = "2026-08-26",
                ExpectedArrivalDate = "2026-08-27",
                ExpectedArrivalTime = "14:30",
                OriginCity = "Pune Cold Estate",
                DestinationSite = "CFS Bhiwandi",
                DriverName = "Suresh Patil",
                DriverPhone = "+91 98211 44556",
                ReeferTempTargetC = -18.0,
                Status = "In Transit",
                RevisionCount = 1,
                TotalPackagesCount = 250,
                TotalWeightKg = 5000,
                Notes = "Reefer data logger ACTIVE. GPS telemetry live.",
                Items = new List<AsnLineItem>
                {
                    new() { Id = "asni-01", SkuCode = "SKU-FZ-MEAT-01", SkuDescription = "Frozen Meat Cut A1 (20kg Box)", Uom = "Boxes", ShippedQty = 100, LotNumber = "LOT-20260825-M1", ExpiryDate = "2026-11-30", UnitPrice = 1250, TotalAmount = 125000 }
                }
            }
        };
        context.AsnNotices.AddRange(asnNotices);

        // 31. Warehouse Gates
        var gates = new List<WarehouseGate>
        {
            new() { Id = "gate-01", Name = "Gate 01 (North Entry)", Status = "Occupied", CurrentTruckPlate = "MH-04-JK-9921", CurrentAsnNumber = "ASN-2026-001" },
            new() { Id = "gate-02", Name = "Gate 02 (South Unloading)", Status = "Free" },
            new() { Id = "gate-03", Name = "Gate 03 (East Cargo Gate)", Status = "Free" }
        };
        context.WarehouseGates.AddRange(gates);

        // 32. Roles Master (RBAC)
        var roles = GetInitialRoles();
        context.Roles.AddRange(roles);

        // Location Hierarchy & Master Setup Seed Data
        if (!context.RootSuperusers.Any())
        {
            context.RootSuperusers.Add(new RootSuperuser
            {
                Id = "ROOT-SUPERUSER",
                Username = "root.superuser",
                FullName = "Vikram Sharma (Root Superuser)",
                Email = "superuser@cfslogistics.com",
                Phone = "+91 98200 88990",
                Role = "Root Global Superuser (Singleton)",
                IsConfigured = true,
                ConfiguredAt = "2026-09-18 00:00:00",
                LastLoginAt = "2026-09-18 10:00:00",
                SecurityTokenId = "SEC-ROOT-001",
                Status = "Active"
            });
            context.SaveChanges();
        }

        if (!context.ParentCompanies.Any())
        {
            var pCompanies = new List<ParentCompany>
            {
                new() { Id = "COMP-1000", Code = "CFS-GLOBAL-CORP", Name = "CFS Global Cold Logistics Corp", LegalName = "CFS International Logistics Pvt Ltd", TaxId = "27AAACC1234H1Z5", Industry = "Cold Chain Logistics", Country = "India", Headquarters = "BKC Financial Hub, Mumbai", ContactEmail = "corporate@cfslogistics.com", ContactPhone = "+91 22 6789 0000", Status = "Active" },
                new() { Id = "COMP-2000", Code = "AMUL-DAIRY-CORP", Name = "Amul Federation Dairy Group", LegalName = "Gujarat Cooperative Milk Marketing Federation", TaxId = "24AAAAG1122K1Z9", Industry = "FMCG Dairy & Frozen", Country = "India", Headquarters = "Anand, Gujarat", ContactEmail = "wms-admin@amul.coop", ContactPhone = "+91 2692 258501", Status = "Active" }
            };
            context.ParentCompanies.AddRange(pCompanies);
        }

        if (!context.AdminScopeAssignments.Any())
        {
            var adminScopes = new List<AdminScopeAssignment>
            {
                new() { Id = "adm-scope-01", UserId = "usr-01", UserName = "Rajesh Sharma", UserEmail = "rajesh.admin@cfslogistics.com", Role = "Global Super Admin (All Warehouses)", ParentCompanyId = "COMP-1000", ParentCompanyName = "CFS Global Cold Logistics Corp", ScopeType = "ALL_WAREHOUSES", AssignedWarehouseId = "ALL", AssignedWarehouseName = "All Warehouses Network", Status = "Active" },
                new() { Id = "adm-scope-02", UserId = "usr-02", UserName = "Priya Mehta", UserEmail = "priya.noida@cfslogistics.com", Role = "Facility Warehouse Admin", ParentCompanyId = "COMP-1000", ParentCompanyName = "CFS Global Cold Logistics Corp", ScopeType = "SPECIFIC_WAREHOUSE", AssignedWarehouseId = "2", AssignedWarehouseName = "CFS Noida Sec-15 Cold Facility (CFS-NOIDA)", Status = "Active" },
                new() { Id = "adm-scope-03", UserId = "usr-03", UserName = "Amit Patel", UserEmail = "amit.bhiwandi@cfslogistics.com", Role = "Facility Warehouse Admin", ParentCompanyId = "COMP-1000", ParentCompanyName = "CFS Global Cold Logistics Corp", ScopeType = "SPECIFIC_WAREHOUSE", AssignedWarehouseId = "1", AssignedWarehouseName = "CFS Bhiwandi Cold Hub (CFS-BHIWANDI)", Status = "Active" }
            };
            context.AdminScopeAssignments.AddRange(adminScopes);
        }

        if (!context.WarehouseOrganizations.Any())
        {
            var orgs = new List<WarehouseOrganization>
            {
                new() { Id = "1", Code = "CFS-BHIWANDI", Name = "CFS Bhiwandi Cold Hub", ShortName = "BHIWANDI", Type = "Cold Storage", Description = "Primary distribution warehouse", Address = "Bhiwandi-Kalyan Expressway, MH", Timezone = "IST (UTC+5:30)", DefaultCostGroup = "COLD-STD", LpnPrefix = "LPN-BHW", LocatorControl = "Prespecified", WmsEnabled = "Yes", CompanyId = "COMP-1000", BusinessUnitId = "BU-100", ParentWarehouseId = "WH-MAIN-01", WarehouseGroupId = "GRP-WEST-01", Status = "Active" },
                new() { Id = "2", Code = "CFS-NOIDA", Name = "Noida Sec-15 Cold Facility", ShortName = "NOIDA", Type = "Cold Storage", Description = "Secondary cold chain center", Address = "Sector 15, Noida, UP", Timezone = "IST (UTC+5:30)", DefaultCostGroup = "COLD-NOIDA", LpnPrefix = "LPN-NOD", LocatorControl = "Prespecified", WmsEnabled = "Yes", CompanyId = "COMP-1000", BusinessUnitId = "BU-100", ParentWarehouseId = "WH-MAIN-01", WarehouseGroupId = "GRP-NORTH-01", Status = "Active" }
            };
            context.WarehouseOrganizations.AddRange(orgs);
        }

        if (!context.Subinventories.Any())
        {
            var subs = new List<Subinventory>
            {
                new() { Id = "1", OrganizationId = "1", Code = "MICRO_PICK", Description = "Micro Picking Zone", Type = "Storage", DefaultCostGroup = "COLD-STD", LocatorControlled = "Yes" },
                new() { Id = "2", OrganizationId = "1", Code = "HIGH_BAY", Description = "High-Bay Racking Zone", Type = "Storage", DefaultCostGroup = "COLD-STD", LocatorControlled = "Yes" },
                new() { Id = "3", OrganizationId = "1", Code = "COLD_ZONE", Description = "Chilled Storage (+2 to +8°C)", Type = "Storage", DefaultCostGroup = "COLD-STD", LocatorControlled = "Yes" },
                new() { Id = "4", OrganizationId = "1", Code = "FRZ-01", Description = "Freezer Zone (-18°C)", Type = "Storage", DefaultCostGroup = "COLD-STD", LocatorControlled = "Yes" },
                new() { Id = "5", OrganizationId = "1", Code = "RCV-DOCK", Description = "Receiving Dock", Type = "Receiving", DefaultCostGroup = "", LocatorControlled = "No" }
            };
            context.Subinventories.AddRange(subs);
        }

        if (!context.ZoneStorageLines.Any())
        {
            var zones = new List<ZoneStorageLine>
            {
                new() { Id = "1", SubinventoryId = "1", ZoneCode = "ZONE-A", StorageLine = "LINE-01", Description = "Fast Pick Conveyor Line A", Status = "Active" },
                new() { Id = "2", SubinventoryId = "2", ZoneCode = "ZONE-B", StorageLine = "LINE-02", Description = "Bulk Storage Line B", Status = "Active" },
                new() { Id = "3", SubinventoryId = "3", ZoneCode = "COLD-ZONE", StorageLine = "LINE-03", Description = "Cold Chain Refrigerated Line 3", Status = "Active" },
                new() { Id = "4", SubinventoryId = "1", ZoneCode = "MICRO_ZONE", StorageLine = "SL1", Description = "Micro-Item Carousel Line 1", Status = "Active" }
            };
            context.ZoneStorageLines.AddRange(zones);
        }

        if (!context.AisleRacks.Any())
        {
            var aisleRacks = new List<AisleRack>
            {
                new() { Id = "1", ZoneStorageLineId = "1", AisleCode = "AISLE-01", RackCode = "RACK-02", MaxWeightKg = "5000 kg", Status = "Active" },
                new() { Id = "2", ZoneStorageLineId = "1", AisleCode = "AISLE-02", RackCode = "RACK-01", MaxWeightKg = "4000 kg", Status = "Active" },
                new() { Id = "3", ZoneStorageLineId = "2", AisleCode = "AISLE-03", RackCode = "RACK-05", MaxWeightKg = "8000 kg", Status = "Active" },
                new() { Id = "4", ZoneStorageLineId = "2", AisleCode = "AISLE-04", RackCode = "RACK-08", MaxWeightKg = "6000 kg", Status = "Active" }
            };
            context.AisleRacks.AddRange(aisleRacks);
        }

        if (!context.RackLayers.Any())
        {
            var layers = new List<RackLayer>
            {
                new() { Id = "1", AisleRackId = "1", LayerCode = "LAYER-01", Type = "Ground Pallet Tier", HeightMeters = "1.2m", Status = "Active" },
                new() { Id = "2", AisleRackId = "1", LayerCode = "LAYER-02", Type = "Chill Shelf Tier", HeightMeters = "2.1m", Status = "Active" },
                new() { Id = "3", AisleRackId = "1", LayerCode = "LAYER-03", Type = "Multi-Level Bin Tier", HeightMeters = "1.8m", Status = "Active" },
                new() { Id = "4", AisleRackId = "3", LayerCode = "LAYER-05", Type = "High-Rack Tier", HeightMeters = "6.5m", Status = "Active" }
            };
            context.RackLayers.AddRange(layers);
        }

        if (!context.StockLocators.Any())
        {
            var locs = new List<StockLocator>
            {
                new() { Id = "1", RackLayerId = "3", Code = "01.02.SL1.R02.L03.b", Subinventory = "MICRO_PICK", CapacityUnits = 2, Status = "Active" },
                new() { Id = "2", RackLayerId = "4", Code = "03.04.SL2.R05.L05.a", Subinventory = "HIGH_BAY", CapacityUnits = 1, Status = "Active" },
                new() { Id = "3", RackLayerId = "2", Code = "02.01.SL1.R01.L02.c", Subinventory = "COLD_ZONE", CapacityUnits = 2, Status = "Active" }
            };
            context.StockLocators.AddRange(locs);
        }

        if (!context.LocationHierarchies.Any())
        {
            var hiers = new List<LocationHierarchyRecord>
            {
                new()
                {
                    Id = "1",
                    Organization = "CFS-BHIWANDI",
                    Subinventory = "MICRO_PICK",
                    ZoneStorageLine = "LINE-01 (ZONE-A)",
                    AisleRack = "AISLE-01 / RACK-02",
                    RackLevelLayer = "LAYER-03 (MULTI-LEVEL)",
                    LocatorCode = "01.02.SL1.R02.L03.b",
                    CoordXYZ = "X: 10.5m, Y: 4.2m, Z: 1.8m",
                    OuterLpn = "TOTE-9901",
                    InnerLpn = "BAG-0042",
                    ItemSku = "VIAL-101 (Vaccine 5ml)",
                    SerialNumber = "SN-88219",
                    Status = "Active"
                },
                new()
                {
                    Id = "2",
                    Organization = "CFS-BHIWANDI",
                    Subinventory = "HIGH_BAY",
                    ZoneStorageLine = "LINE-02 (ZONE-B)",
                    AisleRack = "AISLE-03 / RACK-05",
                    RackLevelLayer = "LAYER-05 (HIGH-RACK)",
                    LocatorCode = "03.04.SL2.R05.L05.a",
                    CoordXYZ = "X: 22.0m, Y: 14.5m, Z: 6.5m",
                    OuterLpn = "TOTE-8812",
                    InnerLpn = "BAG-0099",
                    ItemSku = "AMP-502 (Ampoule 2ml)",
                    SerialNumber = "SN-99012",
                    Status = "Active"
                },
                new()
                {
                    Id = "3",
                    Organization = "CFS-NOIDA",
                    Subinventory = "COLD_ZONE",
                    ZoneStorageLine = "LINE-01 (COLD-LINE)",
                    AisleRack = "AISLE-02 / RACK-01",
                    RackLevelLayer = "LAYER-02 (CHILL-SHELF)",
                    LocatorCode = "02.01.SL1.R01.L02.c",
                    CoordXYZ = "X: 8.4m, Y: 6.0m, Z: 2.1m",
                    OuterLpn = "TOTE-7704",
                    InnerLpn = "BAG-0210",
                    ItemSku = "REAG-108 (Diagnostic Kit)",
                    SerialNumber = "SN-77401",
                    Status = "Active"
                }
            };
            context.LocationHierarchies.AddRange(hiers);
        }

        SeedSetupMasterRecords(context);

        if (!context.PoApprovalRules.Any())
        {
            var rules = new List<PoApprovalRule>
            {
                new() { Id = "appr-rule-01", RuleCode = "PO-APPR-T1", Level = 1, MinAmount = 0, MaxAmount = 50000, ApproverRole = "Warehouse Supervisor", Site = "All Sites", AutoApprovalAllowed = false, SlaHours = 12, Description = "Tier 1: Low-value operational consumable and routine raw material orders", Status = "Active" },
                new() { Id = "appr-rule-02", RuleCode = "PO-APPR-T2", Level = 2, MinAmount = 50001, MaxAmount = 500000, ApproverRole = "Warehouse Manager", Site = "All Sites", AutoApprovalAllowed = false, SlaHours = 24, Description = "Tier 2: Standard facility-level procurement and inventory replenishments", Status = "Active" },
                new() { Id = "appr-rule-03", RuleCode = "PO-APPR-T3", Level = 3, MinAmount = 500001, MaxAmount = 2500000, ApproverRole = "Corporate", Site = "All Sites", AutoApprovalAllowed = false, SlaHours = 48, Description = "Tier 3: High-value bulk replenishment requiring regional corporate sign-off", Status = "Active" },
                new() { Id = "appr-rule-04", RuleCode = "PO-APPR-T4", Level = 4, MinAmount = 2500001, MaxAmount = 100000000, ApproverRole = "Administrator", Site = "All Sites", AutoApprovalAllowed = false, SlaHours = 48, Description = "Tier 4: Enterprise strategic procurement requiring root administrator approval", Status = "Active" }
            };
            context.PoApprovalRules.AddRange(rules);
        }

        if (!context.LpnSequenceTrackers.Any())
        {
            var trackers = new List<LpnSequenceTracker>
            {
                new() { Id = "SEQ-BHW-2026", FacilityCode = "BHW", Year = 2026, LastSequence = 100, Status = "Active" },
                new() { Id = "SEQ-NOD-2026", FacilityCode = "NOD", Year = 2026, LastSequence = 100, Status = "Active" },
                new() { Id = "SEQ-1-2026", FacilityCode = "1", Year = 2026, LastSequence = 100, Status = "Active" },
                new() { Id = "SEQ-2-2026", FacilityCode = "2", Year = 2026, LastSequence = 100, Status = "Active" }
            };
            context.LpnSequenceTrackers.AddRange(trackers);
        }

        context.SaveChanges();
    }

    private static void SeedSetupMasterRecords(WmsDbContext context)
    {
        if (!context.SetupMasterRecords.Any())
        {
            var setupRecords = new List<SetupMasterRecord>
            {
                new() { Id = "dockstaging-1", ScreenId = "dockstaging", DataJson = "{\"id\":\"1\",\"dockDoor\":\"Dock 01 (Inbound)\",\"stagingLane\":\"STG-IN-A\",\"direction\":\"Inbound\"}", Status = "Active" },
                new() { Id = "dockstaging-2", ScreenId = "dockstaging", DataJson = "{\"id\":\"2\",\"dockDoor\":\"Dock 03 (Outbound)\",\"stagingLane\":\"STG-OUT-B\",\"direction\":\"Outbound\"}", Status = "Active" },
                new() { Id = "masteritems-1", ScreenId = "masteritems", DataJson = "{\"id\":\"1\",\"sku\":\"SKU-FZN-PEAS-10K\",\"description\":\"Frozen Green Peas 10kg\",\"uom\":\"BOX (Box)\",\"netWeightKg\":\"10.0 kg\",\"grossWeightKg\":\"10.8 kg\",\"scaleTolerance\":\"±2.0%\",\"tempZone\":\"Freezer (-18°C to -25°C)\",\"lotControlled\":\"Yes\"}", Status = "Active" },
                new() { Id = "masteritems-2", ScreenId = "masteritems", DataJson = "{\"id\":\"2\",\"sku\":\"SKU-BUTTER-500G\",\"description\":\"Amul Butter 500g\",\"uom\":\"CTN (Carton)\",\"netWeightKg\":\"0.5 kg\",\"grossWeightKg\":\"0.55 kg\",\"scaleTolerance\":\"±1.5%\",\"tempZone\":\"Chilled (+2°C to +8°C)\",\"lotControlled\":\"Yes\"}", Status = "Active" },
                new() { Id = "materialstatus-1", ScreenId = "materialstatus", DataJson = "{\"id\":\"1\",\"code\":\"AVAILABLE\",\"description\":\"Available for pick & ship\",\"allowPick\":\"Yes\",\"allowShip\":\"Yes\"}", Status = "Active" },
                new() { Id = "materialstatus-2", ScreenId = "materialstatus", DataJson = "{\"id\":\"2\",\"code\":\"QC-HOLD\",\"description\":\"Quality hold — cold chain breach\",\"allowPick\":\"No\",\"allowShip\":\"No\"}", Status = "Active" },
                new() { Id = "valuesets-1", ScreenId = "valuesets", DataJson = "{\"id\":\"1\",\"code\":\"TEMP_EXCURSION_REASON\",\"format\":\"Char\",\"values\":\"Door left open, Reefer failure, Loading delay\"}", Status = "Active" },
                new() { Id = "flexsegments-1", ScreenId = "flexsegments", DataJson = "{\"id\":\"1\",\"segmentName\":\"Excursion Reason\",\"valueSet\":\"TEMP_EXCURSION_REASON\",\"enabled\":\"Yes\"}", Status = "Active" },
                new() { Id = "categories-1", ScreenId = "categories", DataJson = "{\"id\":\"1\",\"code\":\"DAIRY\",\"description\":\"Dairy products\",\"categorySet\":\"Storage Class\"}", Status = "Active" },
                new() { Id = "labelformats-1", ScreenId = "labelformats", DataJson = "{\"id\":\"1\",\"name\":\"COLD-LPN-01\",\"labelType\":\"LPN Content\",\"fields\":\"SKU, Lot, Expiry, Temp Zone, Qty\"}", Status = "Active" },
                new() { Id = "wmsstrategies-1", ScreenId = "wmsstrategies", DataJson = "{\"id\":\"1\",\"name\":\"COLD-PUTAWAY-STD\",\"businessObject\":\"Put Away\",\"rules\":\"Match Temp Zone, Nearest Empty Locator\"}", Status = "Active" },
                new() { Id = "receivingoptions-1", ScreenId = "receivingoptions", DataJson = "{\"id\":\"1\",\"org\":\"CFS-BHIWANDI\",\"receiptNumbering\":\"Automatic\",\"overReceiptTolerancePct\":5,\"inspectionRequired\":\"Yes\"}", Status = "Active" },
                new() { Id = "shippingparameters-1", ScreenId = "shippingparameters", DataJson = "{\"id\":\"1\",\"org\":\"CFS-BHIWANDI\",\"defaultCarrier\":\"Apex Cold Logistics\",\"docSetPrinting\":\"Yes\",\"coldChainSealRequired\":\"Yes\"}", Status = "Active" }
            };
            context.SetupMasterRecords.AddRange(setupRecords);
            context.SaveChanges();
        }
    }


    private static List<RoleMaster> GetInitialRoles()
    {
        var modules = new List<(int Id, string Name)>
        {
            (1, "Control Tower Dashboard"), (2, "Dock Appointments & Calendar"), (3, "Inbound GRN & Receiving"),
            (4, "Receiving & Putaway"), (5, "Storage Units (FUA)"), (6, "Dispatch Gate & Yard Ops"),
            (7, "Inventory & Bin Lookup"), (8, "Order Pipeline & Waves"), (9, "Picking & Pack Verify"),
            (10, "Cycle Counting & Audits"), (11, "IoT Telemetry Network"), (12, "Video Analytics & ANPR"),
            (13, "AI Predictive Insights"), (14, "Alerts & Escalations"), (15, "Client Companies"),
            (16, "Products / SKU Master"), (17, "Locations Hierarchy"), (18, "Carriers & Drivers"),
            (19, "System Reports & Export"), (20, "Users & RBAC Controls"), (21, "System Configuration"),
            (22, "Integration Hub & APIs"), (23, "Master Setup Engine"), (24, "Warehouse Control Board"),
            (25, "Purchase Orders (PO)"), (26, "QC Hold & Quarantine Disposition"), (27, "Advance Shipping Notice (ASN)"),
            (32, "Sales Order Creation & Demand")
        };

        RoleMaster CreateRole(string name, string description, Func<int, (string access, bool create, bool approve)> permFunc)
        {
            return new RoleMaster
            {
                Id = name.ToLower().Replace(" ", "-"),
                Name = name,
                Description = description,
                Permissions = modules.Select(m => {
                    var (acc, c, a) = permFunc(m.Id);
                    return new ModulePermissionRule
                    {
                        ModuleId = m.Id,
                        ModuleName = m.Name,
                        Access = acc,
                        CanCreate = c,
                        CanApprove = a
                    };
                }).ToList()
            };
        }

        return new List<RoleMaster>
        {
            CreateRole("Administrator", "Full system superuser access across all modules", _ => ("full", true, true)),
            CreateRole("Corporate", "Executive corporate reporting, analytics & master setup view", id => id switch {
                1 or 13 or 15 or 16 or 19 or 24 or 25 or 27 => ("full", true, true),
                _ => ("read", false, false)
            }),
            CreateRole("Warehouse Manager", "Full operational authority over warehouse intake, inventory & dispatches", id => id switch {
                11 or 12 or 21 or 22 or 23 => ("read", false, false),
                _ => ("full", true, true)
            }),
            CreateRole("Warehouse Supervisor", "Floor supervisor for daily receiving, picking & gate management", id => id switch {
                >= 1 and <= 10 or 14 or 18 or 24 or 27 => ("full", true, true),
                15 or 16 or 17 or 19 or 25 or 26 => ("read", false, false),
                _ => ("none", false, false)
            }),
            CreateRole("Receptionist", "Front-desk, dock appointments & gate intake officer", id => id switch {
                2 or 6 or 18 => ("full", true, true),
                1 or 3 or 7 or 12 or 14 or 15 or 16 or 27 => ("read", false, false),
                _ => ("none", false, false)
            }),
            CreateRole("Pick Operator", "Warehouse floor operator executing picking, putaway & audit tasks", id => id switch {
                4 or 5 or 9 or 10 => ("execute", false, false),
                1 or 7 or 8 or 14 or 16 => ("read", false, false),
                _ => ("none", false, false)
            }),
            CreateRole("Safety Officer", "EHS & Quality Manager overseeing IoT sensors, video ANPR & QC dispositions", id => id switch {
                11 or 12 or 14 or 26 => ("full", true, true),
                1 or 3 or 5 or 7 or 10 or 13 or 16 or 17 or 19 or 24 => ("read", false, false),
                _ => ("none", false, false)
            }),
            CreateRole("Driver", "Logistics driver with execution permissions for transport tasks", id => id switch {
                4 or 5 or 9 or 10 => ("execute", false, false),
                1 or 7 or 8 or 14 or 16 => ("read", false, false),
                _ => ("none", false, false)
            })
        };
    }

    public static void SeedNavigationMenuItems(WmsDbContext context)
    {
        try
        {
            if (context.NavigationMenuItems.Any())
            {
                var superRoles = new List<string> { "Administrator", "Warehouse Manager", "Warehouse Supervisor", "Corporate" };
                var qcRoles = new List<string> { "Administrator", "Warehouse Manager", "Safety Officer", "Warehouse Supervisor", "Pick Operator", "Corporate" };
                bool changed = false;

                if (!context.NavigationMenuItems.Any(m => m.Id == "menu-32"))
                {
                    context.NavigationMenuItems.Add(new() {
                        Id = "menu-32",
                        Label = "Sales Order Creation & Demand",
                        Icon = "pi pi-fw pi-shopping-bag",
                        RouterLink = "/order-creation",
                        ParentId = "cat-ful",
                        OrderIndex = 1,
                        ModuleId = 32,
                        AllowedRoles = superRoles,
                        IsActive = true
                    });
                    changed = true;
                }

                if (!context.NavigationMenuItems.Any(m => m.Id == "menu-outbound-qc" || m.RouterLink == "/outbound-qc"))
                {
                    context.NavigationMenuItems.Add(new() {
                        Id = "menu-outbound-qc",
                        Label = "Outbound Pre-Ship QC Audit",
                        Icon = "pi pi-fw pi-shield",
                        RouterLink = "/outbound-qc",
                        ParentId = "cat-qc",
                        OrderIndex = 2,
                        ModuleId = 26,
                        AllowedRoles = qcRoles,
                        IsActive = true
                    });

                    context.NavigationMenuItems.Add(new() {
                        Id = "sub-outqc-1",
                        Label = "Pre-Pack QC Inspection Queue",
                        Icon = "pi pi-fw pi-check-square",
                        RouterLink = "/outbound-qc",
                        QueryParamsJson = "{\"tab\":\"queue\"}",
                        ParentId = "menu-outbound-qc",
                        OrderIndex = 1,
                        ModuleId = 26,
                        AllowedRoles = qcRoles,
                        IsActive = true
                    });

                    context.NavigationMenuItems.Add(new() {
                        Id = "sub-outqc-2",
                        Label = "Damaged & Quarantined Holds",
                        Icon = "pi pi-fw pi-exclamation-triangle",
                        RouterLink = "/outbound-qc",
                        QueryParamsJson = "{\"tab\":\"damage\"}",
                        ParentId = "menu-outbound-qc",
                        OrderIndex = 2,
                        ModuleId = 26,
                        AllowedRoles = qcRoles,
                        IsActive = true
                    });

                    context.NavigationMenuItems.Add(new() {
                        Id = "sub-outqc-3",
                        Label = "Outbound Audit History & COA",
                        Icon = "pi pi-fw pi-file-edit",
                        RouterLink = "/outbound-qc",
                        QueryParamsJson = "{\"tab\":\"history\"}",
                        ParentId = "menu-outbound-qc",
                        OrderIndex = 3,
                        ModuleId = 26,
                        AllowedRoles = qcRoles,
                        IsActive = true
                    });

                    changed = true;
                }

                if (!context.NavigationMenuItems.Any(m => m.Id == "cat-outbound"))
                {
                    context.NavigationMenuItems.Add(new() { Id = "cat-outbound", Label = "Outbound Fulfillment Pipeline", OrderIndex = 2, AllowedRoles = allRoles });

                    // Stage 1
                    context.NavigationMenuItems.Add(new() { Id = "menu-out-s1", Label = "Stage 1: Order Ingestion & Demand", Icon = "pi pi-fw pi-shopping-cart", ParentId = "cat-outbound", OrderIndex = 1, ModuleId = 32, AllowedRoles = allRoles, IsActive = true });
                    context.NavigationMenuItems.Add(new() { Id = "sub-out-s1-1", Label = "Sales Order Creation & Entry", Icon = "pi pi-fw pi-plus-circle", RouterLink = "/order-creation", ParentId = "menu-out-s1", OrderIndex = 1, ModuleId = 32, AllowedRoles = allRoles, IsActive = true });
                    context.NavigationMenuItems.Add(new() { Id = "sub-out-s1-2", Label = "Order Demand Pool & Backlog", Icon = "pi pi-fw pi-inbox", RouterLink = "/order-wave", QueryParamsJson = "{"tab":"demand"}", ParentId = "menu-out-s1", OrderIndex = 2, ModuleId = 8, AllowedRoles = allRoles, IsActive = true });

                    // Stage 2
                    context.NavigationMenuItems.Add(new() { Id = "menu-out-s2", Label = "Stage 2: Wave Planning & Allocation", Icon = "pi pi-fw pi-sliders-h", ParentId = "cat-outbound", OrderIndex = 2, ModuleId = 8, AllowedRoles = allRoles, IsActive = true });
                    context.NavigationMenuItems.Add(new() { Id = "sub-out-s2-1", Label = "Wave Release Workbench", Icon = "pi pi-fw pi-play-circle", RouterLink = "/order-wave", QueryParamsJson = "{"tab":"waves"}", ParentId = "menu-out-s2", OrderIndex = 1, ModuleId = 8, AllowedRoles = allRoles, IsActive = true });
                    context.NavigationMenuItems.Add(new() { Id = "sub-out-s2-2", Label = "Detailing & Allocation Rules", Icon = "pi pi-fw pi-calculator", RouterLink = "/order-wave", QueryParamsJson = "{"tab":"strategies"}", ParentId = "menu-out-s2", OrderIndex = 2, ModuleId = 8, AllowedRoles = allRoles, IsActive = true });
                    context.NavigationMenuItems.Add(new() { Id = "sub-out-s2-3", Label = "Wave Templates Master", Icon = "pi pi-fw pi-file", RouterLink = "/order-wave", QueryParamsJson = "{"tab":"templates"}", ParentId = "menu-out-s2", OrderIndex = 3, ModuleId = 8, AllowedRoles = allRoles, IsActive = true });
                    context.NavigationMenuItems.Add(new() { Id = "sub-out-s2-4", Label = "Pick Slips & Packaging Routing", Icon = "pi pi-fw pi-sitemap", RouterLink = "/order-wave", QueryParamsJson = "{"tab":"pickslips"}", ParentId = "menu-out-s2", OrderIndex = 4, ModuleId = 8, AllowedRoles = allRoles, IsActive = true });

                    // Stage 3
                    context.NavigationMenuItems.Add(new() { Id = "menu-out-s3", Label = "Stage 3: Directed Floor Picking", Icon = "pi pi-fw pi-compass", ParentId = "cat-outbound", OrderIndex = 3, ModuleId = 9, AllowedRoles = allRoles, IsActive = true });
                    context.NavigationMenuItems.Add(new() { Id = "sub-out-s3-1", Label = "Pick Task Register & Dispatch", Icon = "pi pi-fw pi-list", RouterLink = "/picking-packing", QueryParamsJson = "{"tab":"PickTasks"}", ParentId = "menu-out-s3", OrderIndex = 1, ModuleId = 9, AllowedRoles = allRoles, IsActive = true });
                    context.NavigationMenuItems.Add(new() { Id = "sub-out-s3-2", Label = "Handheld Mobile RF Terminal", Icon = "pi pi-fw pi-qrcode", RouterLink = "/picking-packing", QueryParamsJson = "{"tab":"MobilePick"}", ParentId = "menu-out-s3", OrderIndex = 2, ModuleId = 9, AllowedRoles = allRoles, IsActive = true });

                    // Stage 4
                    context.NavigationMenuItems.Add(new() { Id = "menu-out-s4", Label = "Stage 4: Outbound Pre-Pack QC Audit", Icon = "pi pi-fw pi-shield", ParentId = "cat-outbound", OrderIndex = 4, ModuleId = 26, AllowedRoles = allRoles, IsActive = true });
                    context.NavigationMenuItems.Add(new() { Id = "sub-out-s4-1", Label = "Staging Pre-Pack QC Queue", Icon = "pi pi-fw pi-check-square", RouterLink = "/outbound-qc", QueryParamsJson = "{"tab":"queue"}", ParentId = "menu-out-s4", OrderIndex = 1, ModuleId = 26, AllowedRoles = allRoles, IsActive = true });
                    context.NavigationMenuItems.Add(new() { Id = "sub-out-s4-2", Label = "Damaged & Quarantined Holds", Icon = "pi pi-fw pi-exclamation-triangle", RouterLink = "/outbound-qc", QueryParamsJson = "{"tab":"damage"}", ParentId = "menu-out-s4", OrderIndex = 2, ModuleId = 26, AllowedRoles = allRoles, IsActive = true });
                    context.NavigationMenuItems.Add(new() { Id = "sub-out-s4-3", Label = "QC Audit Trail & COA Records", Icon = "pi pi-fw pi-file-edit", RouterLink = "/outbound-qc", QueryParamsJson = "{"tab":"history"}", ParentId = "menu-out-s4", OrderIndex = 3, ModuleId = 26, AllowedRoles = allRoles, IsActive = true });

                    // Stage 5
                    context.NavigationMenuItems.Add(new() { Id = "menu-out-s5", Label = "Stage 5: Cartonization & Pack Station", Icon = "pi pi-fw pi-box", ParentId = "cat-outbound", OrderIndex = 5, ModuleId = 9, AllowedRoles = allRoles, IsActive = true });
                    context.NavigationMenuItems.Add(new() { Id = "sub-out-s5-1", Label = "Pack Station Console & Dual Scale", Icon = "pi pi-fw pi-desktop", RouterLink = "/picking-packing", QueryParamsJson = "{"tab":"PackStation"}", ParentId = "menu-out-s5", OrderIndex = 1, ModuleId = 9, AllowedRoles = allRoles, IsActive = true });
                    context.NavigationMenuItems.Add(new() { Id = "sub-out-s5-2", Label = "Box Master & Packaging Specs", Icon = "pi pi-fw pi-box", RouterLink = "/setup-engine", QueryParamsJson = "{"tab":"outbound"}", ParentId = "menu-out-s5", OrderIndex = 2, ModuleId = 23, AllowedRoles = allRoles, IsActive = true });

                    // Stage 6
                    context.NavigationMenuItems.Add(new() { Id = "menu-out-s6", Label = "Stage 6: Multi-Stop Trips & Dock Scheduling", Icon = "pi pi-fw pi-calendar-plus", ParentId = "cat-outbound", OrderIndex = 6, ModuleId = 8, AllowedRoles = allRoles, IsActive = true });
                    context.NavigationMenuItems.Add(new() { Id = "sub-out-s6-1", Label = "Multi-Stop Trip Consolidation", Icon = "pi pi-fw pi-map", RouterLink = "/order-wave", QueryParamsJson = "{"tab":"trips"}", ParentId = "menu-out-s6", OrderIndex = 1, ModuleId = 8, AllowedRoles = allRoles, IsActive = true });
                    context.NavigationMenuItems.Add(new() { Id = "sub-out-s6-2", Label = "Dock Door Appointment Calendar", Icon = "pi pi-fw pi-calendar", RouterLink = "/dock-calendar", ParentId = "menu-out-s6", OrderIndex = 2, ModuleId = 2, AllowedRoles = allRoles, IsActive = true });

                    // Stage 7
                    context.NavigationMenuItems.Add(new() { Id = "menu-out-s7", Label = "Stage 7: Staging, Trailer Loading & Yard Gate", Icon = "pi pi-fw pi-truck", ParentId = "cat-outbound", OrderIndex = 7, ModuleId = 6, AllowedRoles = allRoles, IsActive = true });
                    context.NavigationMenuItems.Add(new() { Id = "sub-out-s7-1", Label = "Outbound Staging & Trailer Loading", Icon = "pi pi-fw pi-th-large", RouterLink = "/dispatch-yard", ParentId = "menu-out-s7", OrderIndex = 1, ModuleId = 6, AllowedRoles = allRoles, IsActive = true });
                    context.NavigationMenuItems.Add(new() { Id = "sub-out-s7-2", Label = "Security Gate & Yard Check-Out", Icon = "pi pi-fw pi-send", RouterLink = "/dispatch-yard", ParentId = "menu-out-s7", OrderIndex = 2, ModuleId = 6, AllowedRoles = allRoles, IsActive = true });

                    // Stage 8
                    context.NavigationMenuItems.Add(new() { Id = "menu-out-s8", Label = "Stage 8: Ship Confirm & EDI 856 ASN", Icon = "pi pi-fw pi-file-export", ParentId = "cat-outbound", OrderIndex = 8, ModuleId = 6, AllowedRoles = allRoles, IsActive = true });
                    context.NavigationMenuItems.Add(new() { Id = "sub-out-s8-1", Label = "Confirm Shipment & Stock Relief", Icon = "pi pi-fw pi-check-square", RouterLink = "/dispatch-yard", ParentId = "menu-out-s8", OrderIndex = 1, ModuleId = 6, AllowedRoles = allRoles, IsActive = true });
                    context.NavigationMenuItems.Add(new() { Id = "sub-out-s8-2", Label = "EDI 856 Despatch Advice (ASN) Hub", Icon = "pi pi-fw pi-share-alt", RouterLink = "/integration-hub", ParentId = "menu-out-s8", OrderIndex = 2, ModuleId = 22, AllowedRoles = allRoles, IsActive = true });
                    context.NavigationMenuItems.Add(new() { Id = "sub-out-s8-3", Label = "Completed Deliveries & Invoicing", Icon = "pi pi-fw pi-receipt", RouterLink = "/order-wave", QueryParamsJson = "{"tab":"deliveries"}", ParentId = "menu-out-s8", OrderIndex = 3, ModuleId = 8, AllowedRoles = allRoles, IsActive = true });

                    changed = true;
                }

                if (changed)
                {
                    context.SaveChanges();
                }
                return;
            }

            var allRoles = new List<string> { "Administrator", "Corporate", "Warehouse Manager", "Warehouse Supervisor", "Pick Operator", "Safety Officer", "Receptionist", "Driver" };
            var adminOnly = new List<string> { "Administrator" };
            var adminManager = new List<string> { "Administrator", "Warehouse Manager" };
            var adminManagerSuper = new List<string> { "Administrator", "Warehouse Manager", "Warehouse Supervisor" };
            var opsTeam = new List<string> { "Administrator", "Warehouse Manager", "Warehouse Supervisor", "Pick Operator" };

            var items = new List<NavigationMenuItem>
            {
                // Category 1: Operations Command
                new() { Id = "cat-ops", Label = "Operations Command", OrderIndex = 1, AllowedRoles = allRoles },
                new() { Id = "menu-01", Label = "Control Tower Dashboard", Icon = "pi pi-fw pi-chart-bar", RouterLink = "/dashboard", ParentId = "cat-ops", OrderIndex = 1, ModuleId = 1, AllowedRoles = new() { "Administrator", "Warehouse Manager", "Warehouse Supervisor", "Safety Officer", "Pick Operator", "Receptionist", "Corporate" } },
                new() { Id = "menu-31", Label = "Role Operations & RF Simulator", Icon = "pi pi-fw pi-th-large", RouterLink = "/role-dashboard", ParentId = "cat-ops", OrderIndex = 2, ModuleId = 31, AllowedRoles = allRoles },
                new() { Id = "menu-02", Label = "Dock Appointments & Calendar", Icon = "pi pi-fw pi-calendar", RouterLink = "/dock-calendar", ParentId = "cat-ops", OrderIndex = 3, ModuleId = 2, AllowedRoles = new() { "Administrator", "Warehouse Manager", "Warehouse Supervisor", "Receptionist" } },
                new() { Id = "menu-03", Label = "Inbound GRN & Receiving", Icon = "pi pi-fw pi-box", RouterLink = "/inbound-grn", ParentId = "cat-ops", OrderIndex = 4, ModuleId = 3, AllowedRoles = new() { "Administrator", "Warehouse Manager", "Warehouse Supervisor", "Pick Operator", "Receptionist" } },
                new() { Id = "menu-25", Label = "Purchase Orders & PO Creation", Icon = "pi pi-fw pi-file", RouterLink = "/po-creation", ParentId = "cat-ops", OrderIndex = 5, ModuleId = 25, AllowedRoles = new() { "Administrator", "Warehouse Manager", "Warehouse Supervisor", "Corporate" } },
                new() { Id = "menu-27", Label = "Advance Shipping Notice (ASN)", Icon = "pi pi-fw pi-truck", RouterLink = "/asn-management", ParentId = "cat-ops", OrderIndex = 6, ModuleId = 27, AllowedRoles = new() { "Administrator", "Warehouse Manager", "Warehouse Supervisor", "Receptionist", "Corporate" } },
                new() { Id = "menu-04", Label = "Receiving & Putaway", Icon = "pi pi-fw pi-inbox", RouterLink = "/putaway", ParentId = "cat-ops", OrderIndex = 7, ModuleId = 4, AllowedRoles = new() { "Administrator", "Warehouse Manager", "Warehouse Supervisor", "Pick Operator", "Driver" } },
                    new() { Id = "sub-04-1", Label = "Combined View", Icon = "pi pi-fw pi-clone", RouterLink = "/putaway", QueryParamsJson = "{\"tab\":\"dual\"}", ParentId = "menu-04", OrderIndex = 1, ModuleId = 4, AllowedRoles = new() { "Administrator", "Warehouse Manager", "Warehouse Supervisor", "Pick Operator", "Driver" } },
                    new() { Id = "sub-04-2", Label = "RF Scanner Feed", Icon = "pi pi-fw pi-qrcode", RouterLink = "/putaway", QueryParamsJson = "{\"tab\":\"scanner\"}", ParentId = "menu-04", OrderIndex = 2, ModuleId = 4, AllowedRoles = new() { "Administrator", "Warehouse Manager", "Warehouse Supervisor", "Pick Operator", "Driver" } },
                    new() { Id = "sub-04-3", Label = "Task Registry Table", Icon = "pi pi-fw pi-list", RouterLink = "/putaway", QueryParamsJson = "{\"tab\":\"table\"}", ParentId = "menu-04", OrderIndex = 3, ModuleId = 4, AllowedRoles = new() { "Administrator", "Warehouse Manager", "Warehouse Supervisor", "Pick Operator", "Driver" } },
                    new() { Id = "sub-04-4", Label = "Picker Operator Admin", Icon = "pi pi-fw pi-shield", RouterLink = "/putaway", QueryParamsJson = "{\"tab\":\"admin\"}", ParentId = "menu-04", OrderIndex = 4, ModuleId = 4, AllowedRoles = adminManagerSuper },
                new() { Id = "menu-06", Label = "Dispatch Gate & Yard Ops", Icon = "pi pi-fw pi-send", RouterLink = "/dispatch-yard", ParentId = "cat-ops", OrderIndex = 8, ModuleId = 6, AllowedRoles = new() { "Administrator", "Warehouse Manager", "Warehouse Supervisor", "Driver", "Receptionist" } },

                // Category 2: Inventory & Stock Management
                new() { Id = "cat-inv", Label = "Inventory & Stock Management", OrderIndex = 2, AllowedRoles = allRoles },
                new() { Id = "menu-30", Label = "Item-Wise Detailed Inventory", Icon = "pi pi-fw pi-table", RouterLink = "/item-wise-inventory", ParentId = "cat-inv", OrderIndex = 1, ModuleId = 30, AllowedRoles = new() { "Administrator", "Warehouse Manager", "Warehouse Supervisor", "Pick Operator", "Corporate" } },
                new() { Id = "menu-05", Label = "Storage Units & LPNs (FUA)", Icon = "pi pi-fw pi-database", RouterLink = "/fua-storage", ParentId = "cat-inv", OrderIndex = 2, ModuleId = 5, AllowedRoles = opsTeam },
                new() { Id = "menu-07", Label = "Inventory & Bin Lookup", Icon = "pi pi-fw pi-search", RouterLink = "/inventory", ParentId = "cat-inv", OrderIndex = 3, ModuleId = 7, AllowedRoles = new() { "Administrator", "Warehouse Manager", "Warehouse Supervisor", "Pick Operator", "Safety Officer", "Receptionist", "Corporate" } },

                // Category 3: Quality & Compliance (QC)
                new() { Id = "cat-qc", Label = "Quality & Compliance (QC)", OrderIndex = 3, AllowedRoles = new() { "Administrator", "Warehouse Manager", "Safety Officer", "Warehouse Supervisor", "Pick Operator", "Corporate" } },
                new() { Id = "menu-26", Label = "Inbound Quality & Quarantine Hub", Icon = "pi pi-fw pi-box", RouterLink = "/qc-inspection", ParentId = "cat-qc", OrderIndex = 1, ModuleId = 26, AllowedRoles = new() { "Administrator", "Warehouse Manager", "Safety Officer", "Warehouse Supervisor" } },
                    new() { Id = "sub-26-1", Label = "Inbound QC Inspection Queue", Icon = "pi pi-fw pi-box", RouterLink = "/qc-inspection", QueryParamsJson = "{\"tab\":\"inbound-qc\"}", ParentId = "menu-26", OrderIndex = 1, ModuleId = 26, AllowedRoles = new() { "Administrator", "Warehouse Manager", "Safety Officer" } },
                    new() { Id = "sub-26-2", Label = "Quarantine & Isolation Zone", Icon = "pi pi-fw pi-exclamation-triangle", RouterLink = "/qc-inspection", QueryParamsJson = "{\"tab\":\"quarantine\"}", ParentId = "menu-26", OrderIndex = 2, ModuleId = 26, AllowedRoles = new() { "Administrator", "Warehouse Manager", "Safety Officer" } },
                    new() { Id = "sub-26-3", Label = "Scrap & RTV Disposition", Icon = "pi pi-fw pi-trash", RouterLink = "/qc-inspection", QueryParamsJson = "{\"tab\":\"disposition\"}", ParentId = "menu-26", OrderIndex = 3, ModuleId = 26, AllowedRoles = new() { "Administrator", "Warehouse Manager", "Safety Officer" } },
                    new() { Id = "sub-26-4", Label = "QC Audit Logs & COA Records", Icon = "pi pi-fw pi-file-edit", RouterLink = "/qc-inspection", QueryParamsJson = "{\"tab\":\"audit-logs\"}", ParentId = "menu-26", OrderIndex = 4, ModuleId = 26, AllowedRoles = new() { "Administrator", "Warehouse Manager", "Safety Officer" } },
                new() { Id = "menu-outbound-qc", Label = "Outbound Pre-Ship QC Audit", Icon = "pi pi-fw pi-shield", RouterLink = "/outbound-qc", ParentId = "cat-qc", OrderIndex = 2, ModuleId = 26, AllowedRoles = new() { "Administrator", "Warehouse Manager", "Safety Officer", "Warehouse Supervisor", "Pick Operator", "Corporate" } },
                    new() { Id = "sub-outqc-1", Label = "Pre-Pack QC Inspection Queue", Icon = "pi pi-fw pi-check-square", RouterLink = "/outbound-qc", QueryParamsJson = "{\"tab\":\"queue\"}", ParentId = "menu-outbound-qc", OrderIndex = 1, ModuleId = 26, AllowedRoles = new() { "Administrator", "Warehouse Manager", "Safety Officer", "Warehouse Supervisor", "Pick Operator", "Corporate" } },
                    new() { Id = "sub-outqc-2", Label = "Damaged & Quarantined Holds", Icon = "pi pi-fw pi-exclamation-triangle", RouterLink = "/outbound-qc", QueryParamsJson = "{\"tab\":\"damage\"}", ParentId = "menu-outbound-qc", OrderIndex = 2, ModuleId = 26, AllowedRoles = new() { "Administrator", "Warehouse Manager", "Safety Officer", "Warehouse Supervisor", "Corporate" } },
                    new() { Id = "sub-outqc-3", Label = "Outbound Audit History & COA", Icon = "pi pi-fw pi-file-edit", RouterLink = "/outbound-qc", QueryParamsJson = "{\"tab\":\"history\"}", ParentId = "menu-outbound-qc", OrderIndex = 3, ModuleId = 26, AllowedRoles = new() { "Administrator", "Warehouse Manager", "Safety Officer", "Warehouse Supervisor", "Corporate" } },

                // Category 4: Fulfillment & Warehouse Ops
                new() { Id = "cat-ful", Label = "Fulfillment & Warehouse Ops", OrderIndex = 4, AllowedRoles = allRoles },
                new() { Id = "menu-32", Label = "Sales Order Creation & Demand", Icon = "pi pi-fw pi-shopping-bag", RouterLink = "/order-creation", ParentId = "cat-ful", OrderIndex = 1, ModuleId = 32, AllowedRoles = adminManagerSuper },
                new() { Id = "menu-08", Label = "Order Pipeline & Waves", Icon = "pi pi-fw pi-list", RouterLink = "/order-wave", ParentId = "cat-ful", OrderIndex = 2, ModuleId = 8, AllowedRoles = adminManagerSuper },
                new() { Id = "menu-09", Label = "Picking & Pack Verify", Icon = "pi pi-fw pi-check-square", RouterLink = "/picking-packing", ParentId = "cat-ful", OrderIndex = 3, ModuleId = 9, AllowedRoles = new() { "Administrator", "Warehouse Manager", "Warehouse Supervisor", "Pick Operator", "Driver" } },
                new() { Id = "menu-outbound-qc-ful", Label = "Outbound Pre-Ship QC Audit", Icon = "pi pi-fw pi-shield", RouterLink = "/outbound-qc", ParentId = "cat-ful", OrderIndex = 4, ModuleId = 26, AllowedRoles = new() { "Administrator", "Warehouse Manager", "Warehouse Supervisor", "Safety Officer", "Pick Operator", "Corporate" } },
                new() { Id = "menu-10", Label = "Cycle Counting & Audits", Icon = "pi pi-fw pi-sync", RouterLink = "/cycle-count", ParentId = "cat-ful", OrderIndex = 5, ModuleId = 10, AllowedRoles = new() { "Administrator", "Warehouse Manager", "Warehouse Supervisor", "Pick Operator", "Safety Officer" } },
                new() { Id = "menu-11", Label = "IoT Telemetry Network", Icon = "pi pi-fw pi-wifi", RouterLink = "/iot-sensor", ParentId = "cat-ful", OrderIndex = 5, ModuleId = 11, AllowedRoles = new() { "Administrator", "Warehouse Manager", "Warehouse Supervisor", "Safety Officer" } },
                new() { Id = "menu-28", Label = "Warehouse Heatmap Analytics", Icon = "pi pi-fw pi-map", RouterLink = "/heatmap", ParentId = "cat-ful", OrderIndex = 6, ModuleId = 28, AllowedRoles = new() { "Administrator", "Warehouse Manager", "Warehouse Supervisor", "Corporate" } },
                new() { Id = "menu-12", Label = "Video Analytics & ANPR", Icon = "pi pi-fw pi-video", RouterLink = "/video-analytics", ParentId = "cat-ful", OrderIndex = 7, ModuleId = 12, AllowedRoles = new() { "Administrator", "Warehouse Manager", "Safety Officer", "Receptionist" } },
                new() { Id = "menu-13", Label = "AI Predictive Insights", Icon = "pi pi-fw pi-bolt", RouterLink = "/analytics-ai", ParentId = "cat-ful", OrderIndex = 8, ModuleId = 13, AllowedRoles = new() { "Administrator", "Warehouse Manager", "Corporate" } },
                new() { Id = "menu-14", Label = "Alerts & Escalations", Icon = "pi pi-fw pi-bell", RouterLink = "/alerts", ParentId = "cat-ful", OrderIndex = 9, ModuleId = 14, AllowedRoles = new() { "Administrator", "Warehouse Manager", "Safety Officer", "Warehouse Supervisor", "Corporate" } },
                    new() { Id = "sub-14-1", Label = "Alert Center & SLA Matrix", Icon = "pi pi-fw pi-bell", RouterLink = "/alerts", QueryParamsJson = "{\"tab\":\"matrix\"}", ParentId = "menu-14", OrderIndex = 1, ModuleId = 14, AllowedRoles = new() { "Administrator", "Warehouse Manager", "Safety Officer", "Warehouse Supervisor" } },
                    new() { Id = "sub-14-2", Label = "In-App Notification Center", Icon = "pi pi-fw pi-envelope", RouterLink = "/alerts", QueryParamsJson = "{\"tab\":\"in-app-notifications\"}", ParentId = "menu-14", OrderIndex = 2, ModuleId = 14, AllowedRoles = new() { "Administrator", "Warehouse Manager", "Safety Officer", "Warehouse Supervisor" } },

                // Category 5: Master Data & Governance
                new() { Id = "cat-gov", Label = "Master Data & Governance", OrderIndex = 5, AllowedRoles = new() { "Administrator", "Warehouse Manager", "Warehouse Supervisor", "Corporate", "Receptionist" } },
                new() { Id = "menu-15", Label = "Client Companies", Icon = "pi pi-fw pi-building", RouterLink = "/clients", ParentId = "cat-gov", OrderIndex = 1, ModuleId = 15, AllowedRoles = new() { "Administrator", "Warehouse Manager", "Corporate" } },
                new() { Id = "menu-16", Label = "Products / SKU Master", Icon = "pi pi-fw pi-tags", RouterLink = "/sku-master", ParentId = "cat-gov", OrderIndex = 2, ModuleId = 16, AllowedRoles = new() { "Administrator", "Warehouse Manager", "Warehouse Supervisor", "Corporate" } },
                new() { Id = "menu-17", Label = "Locations Hierarchy", Icon = "pi pi-fw pi-map-marker", RouterLink = "/locations", ParentId = "cat-gov", OrderIndex = 3, ModuleId = 17, AllowedRoles = adminManagerSuper },
                new() { Id = "menu-18", Label = "Carriers & Drivers", Icon = "pi pi-fw pi-car", RouterLink = "/carriers-drivers", ParentId = "cat-gov", OrderIndex = 4, ModuleId = 18, AllowedRoles = new() { "Administrator", "Warehouse Manager", "Warehouse Supervisor", "Receptionist" } },
                new() { Id = "menu-19", Label = "System Reports & Export", Icon = "pi pi-fw pi-file-excel", RouterLink = "/reports", ParentId = "cat-gov", OrderIndex = 5, ModuleId = 19, AllowedRoles = new() { "Administrator", "Warehouse Manager", "Warehouse Supervisor", "Corporate" } },
                new() { Id = "menu-20", Label = "Users, Groups & Role Master (RBAC)", Icon = "pi pi-fw pi-users", RouterLink = "/users-rbac", ParentId = "cat-gov", OrderIndex = 6, ModuleId = 20, AllowedRoles = adminOnly },
                    new() { Id = "sub-20-1", Label = "User Management Directory", Icon = "pi pi-fw pi-user", RouterLink = "/users-rbac", QueryParamsJson = "{\"tab\":\"directory\"}", ParentId = "menu-20", OrderIndex = 1, ModuleId = 20, AllowedRoles = adminOnly },
                    new() { Id = "sub-20-2", Label = "User Groups & Group-RBAC", Icon = "pi pi-fw pi-users", RouterLink = "/users-rbac", QueryParamsJson = "{\"tab\":\"groups\"}", ParentId = "menu-20", OrderIndex = 2, ModuleId = 20, AllowedRoles = adminOnly },
                    new() { Id = "sub-20-3", Label = "Role & Module Matrix", Icon = "pi pi-fw pi-lock", RouterLink = "/users-rbac", QueryParamsJson = "{\"tab\":\"matrix\"}", ParentId = "menu-20", OrderIndex = 3, ModuleId = 20, AllowedRoles = adminOnly },
                    new() { Id = "sub-20-4", Label = "Operator Skills & Certifications", Icon = "pi pi-fw pi-id-card", RouterLink = "/users-rbac", QueryParamsJson = "{\"tab\":\"skills\"}", ParentId = "menu-20", OrderIndex = 4, ModuleId = 20, AllowedRoles = adminOnly },
                new() { Id = "menu-21", Label = "System Configuration", Icon = "pi pi-fw pi-cog", RouterLink = "/system-config", ParentId = "cat-gov", OrderIndex = 7, ModuleId = 21, AllowedRoles = adminOnly },
                new() { Id = "menu-22", Label = "Integration Hub & APIs", Icon = "pi pi-fw pi-share-alt", RouterLink = "/integration-hub", ParentId = "cat-gov", OrderIndex = 8, ModuleId = 22, AllowedRoles = adminOnly },
                new() { Id = "menu-23", Label = "Master Setup Engine", Icon = "pi pi-fw pi-sliders-h", RouterLink = "/setup-engine", ParentId = "cat-gov", OrderIndex = 9, ModuleId = 23, AllowedRoles = adminManager },
                new() { Id = "menu-24", Label = "Warehouse Control Board", Icon = "pi pi-fw pi-desktop", RouterLink = "/control-board", ParentId = "cat-gov", OrderIndex = 10, ModuleId = 24, AllowedRoles = new() { "Administrator", "Warehouse Manager", "Corporate" } },
                new() { Id = "menu-29", Label = "Superuser & Governance", Icon = "pi pi-fw pi-lock", RouterLink = "/superuser", ParentId = "cat-gov", OrderIndex = 11, ModuleId = 29, AllowedRoles = adminOnly }
            };

            context.NavigationMenuItems.AddRange(items);
            context.SaveChanges();
        }
        catch { }
    }

    private static void EnsureDeviceTopologySeed(WmsDbContext context)
    {
        try
        {
            // Seed / Update representative printers for all 3 Oracle WMS Print Modes
            if (!context.DeviceSpatialMappings.Any(m => m.DeviceId == "PRN-SHIP-01"))
            {
                context.DeviceSpatialMappings.Add(new WmsDeviceSpatialMapping
                {
                    Id = "map-prn-ship-01",
                    DeviceId = "PRN-SHIP-01",
                    DeviceName = "Outbound Dispatch Loftware / BarTender XML Spooler",
                    DeviceType = "PRINTER",
                    SubinventoryCode = "DISPATCH-DOCK",
                    LocatorCode = null,
                    PrintMode = "XML_FILE_DROP", // Mode B
                    SpoolerDirectory = "C:\\WMS\\Spooler\\Pending",
                    IpAddress = null,
                    Port = null,
                    Protocol = "FILE_DROP",
                    IsDefault = true,
                    Status = "Active",
                    Site = "CFS Bhiwandi",
                    CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss")
                });
            }

            if (!context.DeviceSpatialMappings.Any(m => m.DeviceId == "PRN-AUTO-01"))
            {
                context.DeviceSpatialMappings.Add(new WmsDeviceSpatialMapping
                {
                    Id = "map-prn-auto-01",
                    DeviceId = "PRN-AUTO-01",
                    DeviceName = "Packing Line Zebra ZT410 (Onboard XML Parser)",
                    DeviceType = "PRINTER",
                    SubinventoryCode = "CHILL-01",
                    LocatorCode = "STAGE-PACK-01",
                    PrintMode = "XML_DIRECT_SOCKET", // Mode C
                    IpAddress = "192.168.10.65",
                    Port = 9100,
                    Protocol = "ZPL_XML",
                    IsDefault = false,
                    Status = "Active",
                    Site = "CFS Bhiwandi",
                    CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss")
                });
            }

            // Ensure Mode B and Mode C milestones in BusinessFlowLabelAssignments
            if (!context.BusinessFlowLabelAssignments.Any(b => b.BusinessMilestone == "CARTON_PACK"))
            {
                context.BusinessFlowLabelAssignments.Add(new WmsBusinessFlowLabelAssignment
                {
                    Id = "flow-carton-pack",
                    BusinessMilestone = "CARTON_PACK",
                    FlowName = "Outbound Carton Packing & UCC-128 Compliance",
                    FormatCode = "UCC-128-SHIPPING",
                    XmlRootFormatName = "UCC_128_COMPLIANCE",
                    PreferredPrintMode = "XML_FILE_DROP", // Mode B
                    TargetPrinterType = "PRINTER",
                    RawZplTemplate = "^XA\n^FO50,50^ADN,36,20^FDUCC-128 CARTON COMPLIANCE^FS\n^FO50,100^BY3^BCN,100,Y,N,N^FD>:#TRACKING_NO#^FS\n^FO50,230^ADN,18,10^FDCARRIER: #CARRIER#  DEST: #DESTINATION#^FS\n^FO50,260^ADN,18,10^FDCARTON: #CARTON_ID#  QTY: #QTY#^FS\n^XZ",
                    IsActive = true,
                    Site = "CFS Bhiwandi",
                    CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss")
                });
            }

            if (!context.BusinessFlowLabelAssignments.Any(b => b.BusinessMilestone == "DISPATCH"))
            {
                context.BusinessFlowLabelAssignments.Add(new WmsBusinessFlowLabelAssignment
                {
                    Id = "flow-dispatch",
                    BusinessMilestone = "DISPATCH",
                    FlowName = "Master Outbound BOL Manifest Seal",
                    FormatCode = "MASTER-BOL-01",
                    XmlRootFormatName = "MASTER_BOL_FORMAT",
                    PreferredPrintMode = "XML_DIRECT_SOCKET", // Mode C
                    TargetPrinterType = "PRINTER",
                    RawZplTemplate = "^XA\n^FO50,50^ADN,36,20^FDBILL OF LADING MANIFEST^FS\n^FO50,100^BY3^BCN,100,Y,N,N^FD>:#BOL_NUMBER#^FS\n^FO50,230^ADN,18,10^FDVEHICLE: #VEHICLE_NO#  SEAL: #SEAL_NO#^FS\n^XZ",
                    IsActive = true,
                    Site = "CFS Bhiwandi",
                    CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss")
                });
            }

            context.SaveChanges();
        }
        catch { }
    }
}
