using WmsBackend.Api.Models;

namespace WmsBackend.Api.Services.Interfaces;

public interface IOutboundService
{
    Task<IEnumerable<WaveItem>> GetAllWavesAsync();
    Task<IEnumerable<OrderItem>> GetAllOrdersAsync();
    Task<IEnumerable<PickTask>> GetAllPickTasksAsync();
    Task<IEnumerable<PutawayTask>> GetAllPutawayTasksAsync();
    Task<IEnumerable<DispatchItem>> GetAllDispatchesAsync();
}
