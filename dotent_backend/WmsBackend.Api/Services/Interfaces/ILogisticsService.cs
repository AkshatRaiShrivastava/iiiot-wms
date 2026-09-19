using WmsBackend.Api.Models;

namespace WmsBackend.Api.Services.Interfaces;

public interface ILogisticsService
{
    Task<IEnumerable<TransportCompany>> GetAllTransportersAsync();
    Task<IEnumerable<DriverItem>> GetAllDriversAsync();
    Task<IEnumerable<WarehouseGate>> GetAllWarehouseGatesAsync();
}
